import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { audit, badRequest, notFound } from "@/lib/bloom/server";
import { CONSENT_TEXT_VERSION, ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

async function current(parentId: string, childId: string) {
  return prisma.screeningConsent.findFirst({
    where: { parentId, childId, withdrawnAt: null, textVersion: CONSENT_TEXT_VERSION },
    orderBy: { givenAt: "desc" },
    select: { id: true, givenAt: true },
  });
}

/** GET /api/screening/consent?childId=... — whether screening consent is in place for this child. */
export async function GET(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const parentId = auth.parentId;
  const child = await ownChild(parentId, new URL(req.url).searchParams.get("childId"));
  if (!child) return notFound();
  const row = await current(parentId, child.id);
  return NextResponse.json({ given: !!row, at: row?.givenAt ?? null, textVersion: CONSENT_TEXT_VERSION });
}

/** POST { childId, confirm: true } — the parent/guardian gives screening consent. */
export async function POST(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const parentId = auth.parentId;
  const body = await req.json().catch(() => ({}));
  if (body.confirm !== true) return badRequest("Please confirm the consent statement.");
  const child = await ownChild(parentId, body.childId);
  if (!child) return notFound();
  if (!(await current(parentId, child.id))) {
    const row = await prisma.screeningConsent.create({
      data: { parentId, childId: child.id, textVersion: CONSENT_TEXT_VERSION },
      select: { id: true },
    });
    await audit(parentId, "screening.consent.give", row.id);
  }
  return NextResponse.json({ given: true });
}

/** DELETE { childId } — withdraws consent. Results stop being shown; deletion is offered separately. */
export async function DELETE(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const parentId = auth.parentId;
  const body = await req.json().catch(() => ({}));
  const child = await ownChild(parentId, body.childId);
  if (!child) return notFound();
  const res = await prisma.screeningConsent.updateMany({
    where: { parentId, childId: child.id, withdrawnAt: null },
    data: { withdrawnAt: new Date() },
  });
  if (res.count) await audit(parentId, "screening.consent.withdraw", child.id);
  return NextResponse.json({ given: false });
}
