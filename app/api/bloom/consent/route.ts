import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, getParentId, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

const ACTION = "consent.media";

/** Whether this parent has confirmed they may add children's photos and voice recordings. */
export async function GET() {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();
  const row = await prisma.bloomAuditLog.findFirst({ where: { parentId, action: ACTION }, select: { createdAt: true } });
  return NextResponse.json({ given: !!row, at: row?.createdAt ?? null });
}

/** Records the parent/guardian confirmation (who and when; nothing else). */
export async function POST() {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();
  const existing = await prisma.bloomAuditLog.findFirst({ where: { parentId, action: ACTION }, select: { id: true } });
  if (!existing) await audit(parentId, ACTION);
  return NextResponse.json({ given: true });
}
