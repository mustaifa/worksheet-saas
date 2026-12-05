import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit } from "@/lib/bloom/server";
import type { InstrumentDefinition } from "@/lib/screening/definition";
import { cleanAnswers, scoreInstrument } from "@/lib/screening/scoring";
import { encKey, keyMissing, localise, sealPayload } from "@/lib/screening/store";
import { loadInvite } from "@/lib/screening/teacher";

export const dynamic = "force-dynamic";

type Params = { params: { token: string } };

const GONE: Record<string, string> = {
  invalid: "This link is not valid.",
  expired: "This link has expired. Please ask the parent for a new one.",
  used: "This form has already been submitted. Thank you.",
  revoked: "This link has been withdrawn by the parent.",
  paused: "This questionnaire is not available at the moment.",
};

/** The teacher form for one child (no account needed). */
export async function GET(req: Request, { params }: Params) {
  const found = await loadInvite(params.token);
  if ("error" in found) return NextResponse.json({ error: GONE[String(found.error)] || GONE.invalid, state: found.error }, { status: 410 });
  const lang = new URL(req.url).searchParams.get("lang") === "ar" ? "ar" : "en";
  const def = found.invite.version.definition as unknown as InstrumentDefinition;
  return NextResponse.json({
    child: found.child,
    instrument: found.invite.version.instrument.name,
    expiresAt: found.invite.expiresAt,
    questionnaire: localise(def, lang),
  });
}

/** POST { answers, lang } — submits once. The link stops working immediately. */
export async function POST(req: Request, { params }: Params) {
  const key = encKey();
  if (!key) return keyMissing();
  const found = await loadInvite(params.token);
  if ("error" in found) return NextResponse.json({ error: GONE[String(found.error)] || GONE.invalid, state: found.error }, { status: 410 });

  const body = await req.json().catch(() => ({}));
  const def = found.invite.version.definition as unknown as InstrumentDefinition;
  const answers = cleanAnswers(def, body.answers) as Record<string, number>;
  if (!Object.keys(answers).length) return NextResponse.json({ error: "Please answer at least one question." }, { status: 400 });

  // Claim the link first, so two submissions at once cannot both succeed.
  const claimed = await prisma.screeningInvite.updateMany({ where: { id: found.invite.id, usedAt: null, revokedAt: null }, data: { usedAt: new Date() } });
  if (!claimed.count) return NextResponse.json({ error: GONE.used, state: "used" }, { status: 410 });

  const lang = body.lang === "ar" ? "ar" : "en";
  const result = scoreInstrument(def, answers);
  const session = await prisma.screeningSession.create({
    data: {
      parentId: found.invite.parentId,
      childId: found.invite.childId,
      versionId: found.invite.versionId,
      inviteId: found.invite.id,
      respondent: "teacher",
      language: lang,
      status: "submitted",
      submittedAt: new Date(),
      result: result as unknown as object,
    },
    select: { id: true },
  });
  await prisma.screeningSession.update({ where: { id: session.id }, data: { answersEnc: sealPayload({ answers, context: {} }, session.id, key) } });
  await audit(found.invite.parentId, "invite.use", found.invite.id);
  return NextResponse.json({ ok: true });
}
