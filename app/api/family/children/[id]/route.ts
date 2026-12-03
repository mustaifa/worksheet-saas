import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOwnedChild } from "@/lib/family";
import { audit, deleteOrphanMedia } from "@/lib/bloom/server";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "You must be signed in." }, { status: 401 });

  const child = await getOwnedChild((session.user as any).id, params.id);
  if (!child) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const { name, avatar, gradeDefault, pin } = await req.json();
  if (pin && !/^\d{4}$/.test(pin)) {
    return NextResponse.json({ error: "PIN must be exactly 4 digits." }, { status: 400 });
  }

  const updated = await prisma.childProfile.update({
    where: { id: params.id },
    data: {
      ...(name ? { name: name.trim() } : {}),
      ...(avatar ? { avatar } : {}),
      ...(gradeDefault ? { gradeDefault: Math.max(1, Math.min(12, parseInt(gradeDefault, 10))) } : {}),
      ...(pin !== undefined ? { pin: pin || null } : {}),
    },
  });

  return NextResponse.json({ child: updated });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "You must be signed in." }, { status: 401 });

  const child = await getOwnedChild((session.user as any).id, params.id);
  if (!child) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const parentId = (session.user as any).id as string;

  // Deleting a child also deletes their Bloom routines and any photos or voice
  // clips that no other routine uses, so nothing about the child is left behind.
  const routines = await prisma.bloomRoutine.findMany({
    where: { childId: params.id, parentId },
    select: { id: true, steps: { select: { photoId: true, audioId: true } } },
  });
  await prisma.$transaction([
    prisma.bloomRoutine.deleteMany({ where: { childId: params.id, parentId } }), // steps cascade
    prisma.childProfile.delete({ where: { id: params.id } }),
  ]);
  const mediaDeleted = await deleteOrphanMedia(parentId, routines.flatMap((r) => r.steps.flatMap((s) => [s.photoId, s.audioId])));
  if (routines.length) await audit(parentId, "child.delete_with_bloom", params.id);

  return NextResponse.json({ success: true, bloomRoutinesDeleted: routines.length, mediaDeleted });
}
