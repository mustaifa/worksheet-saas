import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, badRequest, notFound } from "@/lib/bloom/server";
import { SCREENING_LANGS, validateDefinition } from "@/lib/screening/definition";
import { requireAdmin } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

/**
 * Admin: add a new frozen version of an instrument.
 * Body: { definition, languagesApproved: ["en","ar"], publish?: boolean }
 * Published versions are never edited; a correction is a new version.
 * Publishing still does not show anything to parents until the instrument
 * itself passes the release gate (licence, clinician approval, status).
 */
export async function POST(req: Request, { params }: Params) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  const instrument = await prisma.screeningInstrument.findUnique({ where: { id: params.id }, select: { id: true } });
  if (!instrument) return notFound();

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return badRequest("Nothing to save.");
  const langs = Array.isArray(body.languagesApproved)
    ? (body.languagesApproved as unknown[]).filter((l): l is string => (SCREENING_LANGS as readonly string[]).includes(l as string))
    : [];
  if (!langs.length) return badRequest("Approve at least one language.");

  const problems = validateDefinition(body.definition, langs);
  if (problems.length) return NextResponse.json({ error: "The definition has problems.", problems }, { status: 400 });

  const last = await prisma.screeningInstrumentVersion.findFirst({
    where: { instrumentId: instrument.id },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  const version = await prisma.screeningInstrumentVersion.create({
    data: {
      instrumentId: instrument.id,
      version: (last?.version ?? 0) + 1,
      definition: body.definition,
      languagesApproved: Array.from(new Set(langs)),
      publishedAt: body.publish === true ? new Date() : null,
    },
    select: { id: true, version: true, publishedAt: true, languagesApproved: true },
  });
  await audit(auth.adminId, version.publishedAt ? "instrument.version.publish" : "instrument.version.create", version.id);
  return NextResponse.json({ version });
}
