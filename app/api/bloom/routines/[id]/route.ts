import { NextResponse } from "next/server";
import { isPicture } from "@/lib/bloom/pictures";
import { prisma } from "@/lib/prisma";
import {
  audit, badRequest, cleanText, deleteOrphanMedia, getParentId, MAX_STEPS, notFound, routineInclude, unauthorized,
} from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

export async function GET(_req: Request, { params }: Params) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const routine = await prisma.bloomRoutine.findFirst({ where: { id: params.id, parentId }, include: routineInclude });
  if (!routine) return notFound();
  return NextResponse.json({ routine });
}

type IncomingStep = { text?: unknown; textAr?: unknown; photoId?: unknown; audioId?: unknown; picture?: unknown; skipped?: unknown };

/** Save the whole routine: title, child and the ordered list of steps. */
export async function PUT(req: Request, { params }: Params) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const existing = await prisma.bloomRoutine.findFirst({
    where: { id: params.id, parentId },
    include: { steps: { select: { photoId: true, audioId: true } } },
  });
  if (!existing) return notFound();

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.steps)) return badRequest("Nothing to save.");
  const incoming: IncomingStep[] = body.steps.slice(0, MAX_STEPS);
  if (!incoming.length) return badRequest("A routine needs at least one step.");

  // Every photo/voice id must be this parent's own media of the right kind.
  const mediaIds = Array.from(
    new Set(incoming.flatMap((s) => [s.photoId, s.audioId]).filter((x): x is string => typeof x === "string" && !!x)),
  );
  const owned = mediaIds.length
    ? await prisma.bloomMedia.findMany({ where: { id: { in: mediaIds }, parentId }, select: { id: true, kind: true } })
    : [];
  const kindOf = new Map(owned.map((m) => [m.id, m.kind]));
  const pick = (v: unknown, kind: string) => (typeof v === "string" && kindOf.get(v) === kind ? v : null);

  let childId: string | null = null;
  if (typeof body.childId === "string" && body.childId) {
    const child = await prisma.childProfile.findFirst({ where: { id: body.childId, parentId }, select: { id: true } });
    childId = child?.id ?? null;
  }

  const title = cleanText(body.title, 120) || "My routine";
  const titleAr = cleanText(body.titleAr, 120);

  const steps = incoming.map((s, i) => ({
    position: i,
    text: cleanText(s.text),
    textAr: cleanText(s.textAr),
    photoId: pick(s.photoId, "photo"),
    audioId: pick(s.audioId, "audio"),
    picture: isPicture(s.picture) ? s.picture : null,
    skipped: s.skipped === true,
  }));

  const routine = await prisma.$transaction(async (tx) => {
    await tx.bloomStep.deleteMany({ where: { routineId: existing.id } });
    return tx.bloomRoutine.update({
      where: { id: existing.id },
      data: { title, titleAr, childId, steps: { create: steps } },
      include: routineInclude,
    });
  });

  // Photos/voice clips that were removed from every step are deleted for real.
  await deleteOrphanMedia(parentId, existing.steps.flatMap((s) => [s.photoId, s.audioId]));
  return NextResponse.json({ routine });
}

export async function DELETE(_req: Request, { params }: Params) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const existing = await prisma.bloomRoutine.findFirst({
    where: { id: params.id, parentId },
    include: { steps: { select: { photoId: true, audioId: true } } },
  });
  if (!existing) return notFound();

  await prisma.bloomRoutine.delete({ where: { id: existing.id } });
  const removed = await deleteOrphanMedia(parentId, existing.steps.flatMap((s) => [s.photoId, s.audioId]));
  await audit(parentId, "routine.delete", existing.id);
  return NextResponse.json({ ok: true, mediaDeleted: removed });
}
