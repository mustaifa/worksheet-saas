import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getParentId, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

/** The parent's child profiles, with only what Bloom needs. */
export async function GET() {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();

  const children = await prisma.childProfile.findMany({
    where: { parentId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, avatar: true, language: true, interests: true, birthMonth: true },
  });
  return NextResponse.json({ children });
}
