import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, badRequest, getParentId, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

/**
 * Deletes every Bloom routine, step, photo and voice clip of the signed-in
 * parent. The account and the rest of Practice Sheet are untouched.
 * Body must be { confirm: "DELETE" } so it cannot fire by accident.
 */
export async function POST(req: Request) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const body = await req.json().catch(() => ({}));
  if (body.confirm !== "DELETE") return badRequest("Please confirm the deletion.");

  const [routines, media] = await prisma.$transaction([
    prisma.bloomRoutine.deleteMany({ where: { parentId } }), // steps cascade
    prisma.bloomMedia.deleteMany({ where: { parentId } }),
  ]);
  await audit(parentId, "bloom.delete_all", null);
  return NextResponse.json({ ok: true, routinesDeleted: routines.count, mediaDeleted: media.count });
}
