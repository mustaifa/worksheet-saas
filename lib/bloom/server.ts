import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Aethel Bloom server helpers.
 *
 * Privacy rule: every Bloom record is looked up together with the signed-in
 * parent's id (`where: { id, parentId }`), so a routine, step or media item
 * can never be read or changed by guessing its id.
 */

export const MEDIA_LIMITS = {
  photo: { maxBytes: 400 * 1024, mimes: ["image/webp", "image/jpeg", "image/png"] },
  audio: { maxBytes: 600 * 1024, mimes: ["audio/webm", "audio/ogg", "audio/mp4", "audio/aac", "audio/mpeg"] },
} as const;

/** Total media a single family may store during the pilot. */
// 25 MB keeps the shared free database (1 GB, also used by Practice Sheet) safe during the pilot.
export const FAMILY_MEDIA_QUOTA_BYTES = 25 * 1024 * 1024; // 25 MB ≈ 60+ photos and 40+ voice clips
export const MAX_ROUTINES = 60;
export const MAX_STEPS = 20;

export type MediaKind = keyof typeof MEDIA_LIMITS;

/** Returns the signed-in parent's id, or null. */
export async function getParentId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  return id || null;
}

export function unauthorized() {
  return NextResponse.json({ error: "Please sign in to use Bloom." }, { status: 401 });
}

export function notFound() {
  return NextResponse.json({ error: "Not found." }, { status: 404 });
}

export function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function audit(parentId: string, action: string, targetId?: string | null) {
  try {
    await prisma.bloomAuditLog.create({ data: { parentId, action, targetId: targetId ?? null } });
  } catch (err) {
    console.error("Bloom audit log failed:", err);
  }
}

/** Keeps a short, clean piece of user text. */
export function cleanText(value: unknown, max = 160): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

/** Deletes media items owned by this parent that no step points to any more. */
export async function deleteOrphanMedia(parentId: string, mediaIds: (string | null | undefined)[]) {
  const ids = Array.from(new Set(mediaIds.filter((x): x is string => !!x)));
  if (!ids.length) return 0;
  const stillUsed = await prisma.bloomStep.findMany({
    where: { OR: [{ photoId: { in: ids } }, { audioId: { in: ids } }], routine: { parentId } },
    select: { photoId: true, audioId: true },
  });
  const used = new Set(stillUsed.flatMap((s) => [s.photoId, s.audioId]).filter(Boolean) as string[]);
  const toDelete = ids.filter((id) => !used.has(id));
  if (!toDelete.length) return 0;
  const res = await prisma.bloomMedia.deleteMany({ where: { id: { in: toDelete }, parentId } });
  return res.count;
}

/** The routine shape the browser works with. */
export const routineInclude = {
  steps: {
    orderBy: { position: "asc" as const },
    select: { id: true, position: true, text: true, textAr: true, photoId: true, audioId: true, picture: true, skipped: true },
  },
  child: { select: { id: true, name: true, avatar: true, language: true } },
};
