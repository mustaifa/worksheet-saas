import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { audit, badRequest, notFound } from "@/lib/bloom/server";
import { createInviteToken, inviteState } from "@/lib/screening/invite";
import { gatedInstrument, hasConsent } from "@/lib/screening/store";
import { isBirthMonth } from "@/lib/screening/age";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/** GET ?childId= — teacher links for this child and their state. The token itself is never shown again. */
export async function GET(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const child = await ownChild(auth.parentId, new URL(req.url).searchParams.get("childId"));
  if (!child) return notFound();
  const rows = await prisma.screeningInvite.findMany({
    where: { parentId: auth.parentId, childId: child.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, createdAt: true, expiresAt: true, usedAt: true, revokedAt: true, version: { select: { instrument: { select: { name: true } } } } },
  });
  return NextResponse.json({ invites: rows.map((r) => ({ id: r.id, createdAt: r.createdAt, expiresAt: r.expiresAt, instrument: r.version.instrument.name, state: inviteState(r) })) });
}

/**
 * POST { childId, instrumentKey, lang } — creates a single-use teacher link (7 days).
 * The link is returned once; only its hash is stored.
 */
export async function POST(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const child = await ownChild(auth.parentId, body.childId);
  if (!child) return notFound();
  if (!(await hasConsent(auth.parentId, child.id))) return badRequest("Please give consent for this child first.");
  const lang = body.lang === "ar" ? "ar" : "en";
  let birthMonth = child.birthMonth;
  if (isBirthMonth(body.birthMonth) && body.birthMonth !== child.birthMonth) {
    await prisma.childProfile.update({ where: { id: child.id }, data: { birthMonth: body.birthMonth } });
    birthMonth = body.birthMonth;
  }

  const found = await gatedInstrument(body.instrumentKey, { birthMonth }, lang, auth.viewer.role === "admin");
  if ("error" in found) return NextResponse.json({ error: found.error, reasons: found.reasons }, { status: 400 });
  if (found.instrument.respondent !== "teacher") return badRequest("This questionnaire is not a teacher form.");

  const active = await prisma.screeningInvite.count({ where: { parentId: auth.parentId, childId: child.id, usedAt: null, revokedAt: null, expiresAt: { gt: new Date() } } });
  if (active >= 3) return badRequest("This child already has 3 open teacher links. Revoke one first.");

  const { token, tokenHash, expiresAt } = createInviteToken();
  const invite = await prisma.screeningInvite.create({
    data: { parentId: auth.parentId, childId: child.id, versionId: found.version.id, tokenHash, expiresAt },
    select: { id: true },
  });
  await audit(auth.parentId, "invite.create", invite.id);
  const base = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  return NextResponse.json({ id: invite.id, link: `${base}/bloom/t/${token}?lang=${lang}`, expiresAt });
}

/** DELETE { id } — revokes a teacher link. */
export async function DELETE(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  if (typeof body.id !== "string") return badRequest("Missing link.");
  const res = await prisma.screeningInvite.updateMany({ where: { id: body.id, parentId: auth.parentId, revokedAt: null, usedAt: null }, data: { revokedAt: new Date() } });
  if (!res.count) return notFound();
  await audit(auth.parentId, "invite.revoke", body.id);
  return NextResponse.json({ ok: true });
}
