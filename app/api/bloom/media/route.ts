import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  audit, badRequest, FAMILY_MEDIA_QUOTA_BYTES, getParentId, MEDIA_LIMITS, type MediaKind, unauthorized,
} from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

/** Checks the first bytes so only real images / audio are stored. */
function looksLike(kind: MediaKind, b: Uint8Array): boolean {
  const ascii = (from: number, len: number) => String.fromCharCode(...Array.from(b.slice(from, from + len)));
  if (kind === "photo") {
    if (b[0] === 0xff && b[1] === 0xd8) return true; // JPEG
    if (b[0] === 0x89 && ascii(1, 3) === "PNG") return true; // PNG
    if (ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP") return true; // WebP
    return false;
  }
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return true; // WebM / Matroska
  if (ascii(0, 4) === "OggS") return true; // Ogg
  if (ascii(4, 4) === "ftyp") return true; // MP4 / M4A (iPhone)
  if (ascii(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return true; // MP3 / AAC (ADTS)
  return false;
}

/**
 * Upload one photo or voice clip as the raw request body:
 *   POST /api/bloom/media?kind=photo   (Content-Type: image/webp)
 * The browser has already resized / compressed it.
 */
export async function POST(req: Request) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const kind = new URL(req.url).searchParams.get("kind") as MediaKind | null;
  if (kind !== "photo" && kind !== "audio") return badRequest("Unknown media type.");
  const limits = MEDIA_LIMITS[kind];

  const mime = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!(limits.mimes as readonly string[]).includes(mime)) return badRequest("This file type is not supported.");

  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > limits.maxBytes) return badRequest("This file is too large.");

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length) return badRequest("Empty file.");
  if (bytes.length > limits.maxBytes) return badRequest("This file is too large.");
  if (!looksLike(kind, bytes)) return badRequest("This file does not look like a valid photo or recording.");

  // Tidy up uploads that were never attached to a step (older than a day).
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await prisma.bloomMedia.deleteMany({
    where: { parentId, createdAt: { lt: dayAgo }, photoSteps: { none: {} }, audioSteps: { none: {} } },
  });

  const used = await prisma.bloomMedia.aggregate({ where: { parentId }, _sum: { sizeBytes: true } });
  if ((used._sum.sizeBytes || 0) + bytes.length > FAMILY_MEDIA_QUOTA_BYTES) {
    return badRequest("Your Bloom storage is full. Delete some routines or photos first.");
  }

  const media = await prisma.bloomMedia.create({
    data: { parentId, kind, mime, data: Buffer.from(bytes), sizeBytes: bytes.length },
    select: { id: true, kind: true, sizeBytes: true },
  });
  await audit(parentId, `media.upload.${kind}`, media.id);
  return NextResponse.json({ media });
}
