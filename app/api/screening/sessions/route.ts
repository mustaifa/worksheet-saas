import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { audit, badRequest, cleanText, notFound } from "@/lib/bloom/server";
import { isBirthMonth } from "@/lib/screening/age";
import { encKey, gatedInstrument, hasConsent, keyMissing, sealPayload } from "@/lib/screening/store";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/** GET ?childId= — this child's screening sessions (parent and teacher), newest first. */
export async function GET(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const child = await ownChild(auth.parentId, new URL(req.url).searchParams.get("childId"));
  if (!child) return notFound();
  const sessions = await prisma.screeningSession.findMany({
    where: { parentId: auth.parentId, childId: child.id },
    orderBy: { startedAt: "desc" },
    select: {
      id: true, respondent: true, status: true, language: true, startedAt: true, submittedAt: true,
      version: { select: { version: true, instrument: { select: { key: true, name: true, area: true } } } },
    },
  });
  return NextResponse.json({ sessions });
}

/**
 * POST { childId, instrumentKey, lang, about: { birthMonth, schoolYear, concerns, priorAssessments, background } }
 * Starts a parent questionnaire. Needs consent for this child and an instrument that passes the release gate.
 */
export async function POST(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const key = encKey();
  if (!key) return keyMissing();

  const body = await req.json().catch(() => ({}));
  const child = await ownChild(auth.parentId, body.childId);
  if (!child) return notFound();
  if (!(await hasConsent(auth.parentId, child.id))) return badRequest("Please give consent for this child first.");

  const lang = body.lang === "ar" ? "ar" : "en";
  const about = body.about && typeof body.about === "object" ? body.about : {};
  let birthMonth = child.birthMonth;
  if (isBirthMonth(about.birthMonth) && about.birthMonth !== child.birthMonth) {
    await prisma.childProfile.update({ where: { id: child.id }, data: { birthMonth: about.birthMonth } });
    birthMonth = about.birthMonth;
  }

  const found = await gatedInstrument(body.instrumentKey, { birthMonth }, lang, auth.viewer.role === "admin");
  if ("error" in found) return NextResponse.json({ error: found.error, reasons: found.reasons }, { status: 400 });
  if (found.instrument.respondent !== "parent") return badRequest("This questionnaire is for a different respondent.");

  const session = await prisma.screeningSession.create({
    data: { parentId: auth.parentId, childId: child.id, versionId: found.version.id, respondent: "parent", language: lang },
    select: { id: true },
  });
  const context = {
    schoolYear: cleanText(about.schoolYear, 40),
    concerns: cleanText(about.concerns, 1000),
    priorAssessments: cleanText(about.priorAssessments, 600),
    background: cleanText(about.background, 600),
  };
  await prisma.screeningSession.update({ where: { id: session.id }, data: { answersEnc: sealPayload({ answers: {}, context }, session.id, key) } });
  await audit(auth.parentId, "screening.session.start", session.id);
  return NextResponse.json({ session });
}
