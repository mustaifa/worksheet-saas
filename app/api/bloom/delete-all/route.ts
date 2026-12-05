import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, badRequest, getParentId, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

/**
 * Deletes every Bloom routine, step, photo and voice clip of the signed-in
 * parent, all Screening Centre data (consents, sessions, teacher invites), and
 * all Development Passport, tracker, Growth Plan and Guide usage data. The account and the rest of Practice Sheet are untouched.
 * Body must be { confirm: "DELETE" } so it cannot fire by accident.
 */
export async function POST(req: Request) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const body = await req.json().catch(() => ({}));
  if (body.confirm !== "DELETE") return badRequest("Please confirm the deletion.");

  const [routines, media, , sessions] = await prisma.$transaction([
    prisma.bloomRoutine.deleteMany({ where: { parentId } }), // steps cascade
    prisma.bloomMedia.deleteMany({ where: { parentId } }),
    prisma.screeningInvite.deleteMany({ where: { parentId } }),
    prisma.screeningSession.deleteMany({ where: { parentId } }),
    prisma.screeningConsent.deleteMany({ where: { parentId } }),
    prisma.bloomObservation.deleteMany({ where: { parentId } }),
    prisma.bloomGoal.deleteMany({ where: { parentId } }),
    prisma.bloomReport.deleteMany({ where: { parentId } }),
    prisma.bloomTrackerEntry.deleteMany({ where: { parentId } }),
    prisma.bloomGrowthPlan.deleteMany({ where: { parentId } }),
    prisma.bloomGuideLog.deleteMany({ where: { parentId } }),
  ]);
  await audit(parentId, "bloom.delete_all", null);
  return NextResponse.json({ ok: true, routinesDeleted: routines.count, mediaDeleted: media.count, screeningSessionsDeleted: sessions.count });
}
