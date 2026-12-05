import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { audit, badRequest, notFound } from "@/lib/bloom/server";
import type { InstrumentDefinition } from "@/lib/screening/definition";
import { cleanAnswers, scoreInstrument, type ScoreResult } from "@/lib/screening/scoring";
import { encKey, hasConsent, keyMissing, localise, localiseResult, openPayload, sealPayload } from "@/lib/screening/store";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

async function own(id: string, parentId: string) {
  return prisma.screeningSession.findFirst({
    where: { id, parentId },
    include: { version: { include: { instrument: { select: { key: true, name: true, area: true, status: true } } } } },
  });
}

/** The questionnaire, saved answers and (once submitted) the result. Hidden while consent is withdrawn. */
export async function GET(_req: Request, { params }: Params) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const key = encKey();
  if (!key) return keyMissing();
  const s = await own(params.id, auth.parentId);
  if (!s) return notFound();
  if (!(await hasConsent(auth.parentId, s.childId))) return NextResponse.json({ error: "Consent for this child has been withdrawn." }, { status: 403 });

  const lang = s.language === "ar" ? "ar" : "en";
  const def = s.version.definition as unknown as InstrumentDefinition;
  const payload = openPayload(s.answersEnc, s.id, key);
  return NextResponse.json({
    session: {
      id: s.id,
      childId: s.childId,
      status: s.status,
      language: lang,
      respondent: s.respondent,
      instrument: { name: s.version.instrument.name, key: s.version.instrument.key, version: s.version.version },
      submittedAt: s.submittedAt,
    },
    questionnaire: s.respondent === "parent" ? localise(def, lang) : null,
    answers: payload.answers,
    context: payload.context,
    result: s.result ? localiseResult(s.result as unknown as ScoreResult, lang) : null,
  });
}

/** PATCH { answers } saves progress; PATCH { submit: true } scores with the official rules and locks the session. */
export async function PATCH(req: Request, { params }: Params) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const key = encKey();
  if (!key) return keyMissing();
  const s = await own(params.id, auth.parentId);
  if (!s) return notFound();
  if (s.status !== "in_progress" || s.respondent !== "parent") return badRequest("This questionnaire is already submitted.");
  if (!(await hasConsent(auth.parentId, s.childId))) return badRequest("Consent for this child has been withdrawn.");
  if (s.version.instrument.status !== "approved") return badRequest("This questionnaire has been paused by Bloom.");

  const def = s.version.definition as unknown as InstrumentDefinition;
  const body = await req.json().catch(() => ({}));
  const payload = openPayload(s.answersEnc, s.id, key);
  if (body.answers !== undefined) payload.answers = cleanAnswers(def, { ...payload.answers, ...(body.answers || {}) }) as Record<string, number>;

  if (body.submit === true) {
    const result = scoreInstrument(def, payload.answers);
    await prisma.screeningSession.update({
      where: { id: s.id },
      data: { answersEnc: sealPayload(payload, s.id, key), result: result as unknown as object, status: "submitted", submittedAt: new Date() },
    });
    await audit(auth.parentId, "screening.session.submit", s.id);
    return NextResponse.json({ ok: true, submitted: true });
  }

  await prisma.screeningSession.update({ where: { id: s.id }, data: { answersEnc: sealPayload(payload, s.id, key) } });
  return NextResponse.json({ ok: true, saved: Object.keys(payload.answers).length });
}

/** DELETE removes one session (parent or teacher) completely. */
export async function DELETE(_req: Request, { params }: Params) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const res = await prisma.screeningSession.deleteMany({ where: { id: params.id, parentId: auth.parentId } });
  if (!res.count) return notFound();
  await audit(auth.parentId, "screening.session.delete", params.id);
  return NextResponse.json({ ok: true });
}
