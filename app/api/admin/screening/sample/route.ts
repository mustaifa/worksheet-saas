import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/bloom/server";
import { SAMPLE_INSTRUMENTS } from "@/lib/screening/sample";
import { requireAdmin } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/**
 * Admin: create (or refresh) the two SAMPLE questionnaires used to test the flow.
 * They are invented content, need no licence, and are shown to admins only
 * (the release gate refuses "sample-" keys for everyone else).
 */
export async function POST() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  for (const s of SAMPLE_INSTRUMENTS) {
    const inst = await prisma.screeningInstrument.upsert({
      where: { key: s.key },
      create: {
        key: s.key,
        name: s.name,
        area: "wellbeing",
        respondent: s.respondent,
        minAgeMonths: 36,
        maxAgeMonths: 216,
        licenceStatus: "granted",
        licenceNotes: "Invented test content written by Bloom. No licence needed. Admin preview only.",
        clinicalApprover: "Not applicable: sample for testing only",
        clinicalApprovedAt: new Date(),
        status: "approved",
      },
      update: {},
    });
    const hasVersion = await prisma.screeningInstrumentVersion.findFirst({ where: { instrumentId: inst.id }, select: { id: true } });
    if (!hasVersion) {
      await prisma.screeningInstrumentVersion.create({
        data: { instrumentId: inst.id, version: 1, definition: s.definition(), languagesApproved: ["en", "ar"], publishedAt: new Date() },
      });
    }
  }
  await audit(auth.adminId, "instrument.sample.create", null);
  return NextResponse.json({ ok: true });
}
