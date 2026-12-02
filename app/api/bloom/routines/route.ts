import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { findTemplate } from "@/lib/bloom/templates";
import { audit, badRequest, cleanText, getParentId, MAX_ROUTINES, notFound, routineInclude, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

/** List the signed-in parent's routines (newest first). */
export async function GET() {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const routines = await prisma.bloomRoutine.findMany({
    where: { parentId },
    orderBy: { updatedAt: "desc" },
    include: routineInclude,
  });
  return NextResponse.json({ routines });
}

/**
 * Create a routine: from a template ({ templateKey }), as a copy of one of
 * the parent's own routines ({ duplicateOf }), or blank ({}).
 */
export async function POST(req: Request) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const body = await req.json().catch(() => ({}));
  const count = await prisma.bloomRoutine.count({ where: { parentId } });
  if (count >= MAX_ROUTINES) return badRequest(`You can keep up to ${MAX_ROUTINES} routines.`);

  let childId: string | null = null;
  if (typeof body.childId === "string" && body.childId) {
    const child = await prisma.childProfile.findFirst({ where: { id: body.childId, parentId }, select: { id: true } });
    childId = child?.id ?? null;
  }

  // Copy an existing routine (same photos and voice clips, shared by reference).
  if (typeof body.duplicateOf === "string" && body.duplicateOf) {
    const src = await prisma.bloomRoutine.findFirst({
      where: { id: body.duplicateOf, parentId },
      include: { steps: { orderBy: { position: "asc" } } },
    });
    if (!src) return notFound();
    const copy = await prisma.bloomRoutine.create({
      data: {
        parentId,
        childId: src.childId,
        title: cleanText(`${src.title} (copy)`, 120),
        titleAr: src.titleAr ? cleanText(`${src.titleAr} (نسخة)`, 120) : "",
        templateKey: src.templateKey,
        steps: {
          create: src.steps.map((s, i) => ({
            position: i, text: s.text, textAr: s.textAr, photoId: s.photoId, audioId: s.audioId, picture: s.picture, skipped: s.skipped,
          })),
        },
      },
      include: routineInclude,
    });
    await audit(parentId, "routine.duplicate", copy.id);
    return NextResponse.json({ routine: copy });
  }

  const template = findTemplate(body.templateKey);
  const routine = await prisma.bloomRoutine.create({
    data: {
      parentId,
      childId,
      title: template ? template.title.en : "My routine",
      titleAr: template ? template.title.ar : "روتيني",
      templateKey: template?.key ?? null,
      steps: {
        create: (template?.steps ?? [{ en: "", ar: "", pic: "" }]).map((s, i) => ({ position: i, text: s.en, textAr: s.ar, picture: s.pic || null })),
      },
    },
    include: routineInclude,
  });
  await audit(parentId, "routine.create", routine.id);
  return NextResponse.json({ routine });
}
