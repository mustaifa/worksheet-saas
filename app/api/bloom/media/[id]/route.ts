import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, getParentId, notFound, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

/** Serves a photo or voice clip, only to the parent who owns it. */
export async function GET(_req: Request, { params }: Params) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const media = await prisma.bloomMedia.findFirst({
    where: { id: params.id, parentId },
    select: { data: true, mime: true, sizeBytes: true },
  });
  if (!media) return notFound();

  return new Response(new Uint8Array(media.data), {
    headers: {
      "Content-Type": media.mime,
      "Content-Length": String(media.sizeBytes),
      // no-store: a deleted photo or voice clip must not keep showing from the browser cache
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}

/** Deletes a photo or voice clip; any step using it simply loses it. */
export async function DELETE(_req: Request, { params }: Params) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const res = await prisma.bloomMedia.deleteMany({ where: { id: params.id, parentId } });
  if (!res.count) return notFound();
  await audit(parentId, "media.delete", params.id);
  return NextResponse.json({ ok: true });
}
