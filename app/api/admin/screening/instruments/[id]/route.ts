import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, badRequest, cleanText, notFound } from "@/lib/bloom/server";
import { canApprove } from "@/lib/screening/gate";
import { INSTRUMENT_STATUSES, LICENCE_STATUSES, oneOf, requireAdmin } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

/**
 * Admin: update governance fields.
 * Body (all optional): { licenceStatus, licenceNotes, clinicalApprover, status, minAgeMonths, maxAgeMonths }
 * - Setting clinicalApprover records today's date; clearing it removes the approval.
 * - status "approved" is refused unless the licence is granted and a clinician approval is recorded.
 * - If a change means the instrument no longer qualifies, it drops back to "draft".
 */
export async function PATCH(req: Request, { params }: Params) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  const existing = await prisma.screeningInstrument.findUnique({ where: { id: params.id } });
  if (!existing) return notFound();
  const body = await req.json().catch(() => ({}));

  const next = { ...existing };
  if (body.licenceStatus !== undefined) {
    if (!oneOf(LICENCE_STATUSES, body.licenceStatus)) return badRequest("Unknown licence status.");
    next.licenceStatus = body.licenceStatus;
  }
  if (body.licenceNotes !== undefined) next.licenceNotes = cleanText(body.licenceNotes, 1000);
  if (body.clinicalApprover !== undefined) {
    const approver = cleanText(body.clinicalApprover, 200);
    if (approver !== existing.clinicalApprover) {
      next.clinicalApprover = approver;
      next.clinicalApprovedAt = approver ? new Date() : null;
    }
  }
  for (const k of ["minAgeMonths", "maxAgeMonths"] as const) {
    if (body[k] !== undefined) {
      const n = Number(body[k]);
      if (!Number.isInteger(n) || n < 0 || n > 252) return badRequest("Age must be whole months, 0–252.");
      next[k] = n;
    }
  }
  if (next.minAgeMonths > next.maxAgeMonths) return badRequest("Minimum age is above maximum age.");

  if (body.status !== undefined) {
    if (!oneOf(INSTRUMENT_STATUSES, body.status)) return badRequest("Unknown status.");
    if (body.status === "approved" && !canApprove(next)) {
      return badRequest("Record a granted licence and a clinician approval before approving.");
    }
    next.status = body.status;
  }
  if (next.status === "approved" && !canApprove(next)) next.status = "draft";

  const instrument = await prisma.screeningInstrument.update({
    where: { id: existing.id },
    data: {
      licenceStatus: next.licenceStatus,
      licenceNotes: next.licenceNotes,
      clinicalApprover: next.clinicalApprover,
      clinicalApprovedAt: next.clinicalApprovedAt,
      status: next.status,
      minAgeMonths: next.minAgeMonths,
      maxAgeMonths: next.maxAgeMonths,
    },
  });
  if (instrument.status !== existing.status) await audit(auth.adminId, `instrument.status.${instrument.status}`, instrument.id);
  if (instrument.licenceStatus !== existing.licenceStatus) await audit(auth.adminId, `instrument.licence.${instrument.licenceStatus}`, instrument.id);
  if (instrument.clinicalApprover !== existing.clinicalApprover) await audit(auth.adminId, "instrument.clinical_approval", instrument.id);
  return NextResponse.json({ instrument });
}
