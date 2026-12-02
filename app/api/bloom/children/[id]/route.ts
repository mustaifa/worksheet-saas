import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { badRequest, cleanText, getParentId, notFound, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

/** Update a child's Bloom settings: preferred language and interests. */
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const child = await prisma.childProfile.findFirst({ where: { id: params.id, parentId }, select: { id: true } });
  if (!child) return notFound();

  const body = await req.json().catch(() => ({}));
  const data: { language?: string; interests?: string[] } = {};
  if (body.language !== undefined) {
    if (body.language !== "en" && body.language !== "ar") return badRequest("Language must be English or Arabic.");
    data.language = body.language;
  }
  if (body.interests !== undefined) {
    if (!Array.isArray(body.interests)) return badRequest("Interests must be a list.");
    data.interests = body.interests.map((x: unknown) => cleanText(x, 40)).filter(Boolean).slice(0, 10);
  }

  const updated = await prisma.childProfile.update({
    where: { id: child.id },
    data,
    select: { id: true, name: true, avatar: true, language: true, interests: true },
  });
  return NextResponse.json({ child: updated });
}
