import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isSupport, type Support } from "@/lib/bloom/practice";
import { audit, badRequest, cleanText, getParentId, MAX_STEPS, notFound, unauthorized } from "@/lib/bloom/server";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

const KEEP_LOGS = 50; // per routine; older notes are removed

function notReady(err: unknown) {
  console.error("Bloom practice log unavailable:", (err as Error)?.message);
  return NextResponse.json({ error: "Practice notes are not switched on yet." }, { status: 503 });
}

async function ownRoutine(id: string, parentId: string) {
  return prisma.bloomRoutine.findFirst({ where: { id, parentId }, select: { id: true } });
}

/** The latest practice notes for one of the parent's routines (newest first). */
export async function GET(req: Request, { params }: Params) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();
  if (!(await ownRoutine(params.id, parentId))) return notFound();
  try {
    const logs = await prisma.bloomPracticeLog.findMany({
      where: { routineId: params.id, parentId },
      orderBy: { createdAt: "desc" },
      take: Math.min(KEEP_LOGS, Math.max(1, Number(new URL(req.url).searchParams.get("limit")) || 20)),
      select: { id: true, entries: true, note: true, createdAt: true },
    });
    return NextResponse.json({ logs });
  } catch (err) {
    return notReady(err);
  }
}

/** Save one practice session's notes: { entries: [{ position, text, support }], note }. */
export async function POST(req: Request, { params }: Params) {
  const parentId = await getParentId();
  if (!parentId) return unauthorized();
  if (!(await ownRoutine(params.id, parentId))) return notFound();

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.entries)) return badRequest("Nothing to save.");
  const entries = (body.entries as unknown[])
    .slice(0, MAX_STEPS)
    .map((e) => e as { position?: unknown; text?: unknown; support?: unknown })
    .filter((e) => isSupport(e.support))
    .map((e) => ({
      position: Math.max(0, Math.min(MAX_STEPS, Number(e.position) || 0)),
      text: cleanText(e.text),
      support: e.support as Support,
    }));
  const note = cleanText(body.note, 300);
  if (!entries.length && !note) return badRequest("Nothing to save.");

  try {
    const log = await prisma.bloomPracticeLog.create({
      data: { parentId, routineId: params.id, entries, note },
      select: { id: true, entries: true, note: true, createdAt: true },
    });
    const old = await prisma.bloomPracticeLog.findMany({
      where: { routineId: params.id, parentId },
      orderBy: { createdAt: "desc" },
      skip: KEEP_LOGS,
      select: { id: true },
    });
    if (old.length) await prisma.bloomPracticeLog.deleteMany({ where: { id: { in: old.map((o) => o.id) }, parentId } });
    await audit(parentId, "practice.log", log.id);
    return NextResponse.json({ log });
  } catch (err) {
    return notReady(err);
  }
}
