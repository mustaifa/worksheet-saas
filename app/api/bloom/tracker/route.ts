import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { badRequest, notFound } from "@/lib/bloom/server";
import { addDays, isDay } from "@/lib/bloom/day";
import { cleanEntry } from "@/lib/bloom/tracker";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

const FIELDS = { day: true, mood: true, anxiety: true, frustration: true, attention: true, participation: true, sleepHours: true, triggers: true, wins: true, note: true } as const;

/** GET ?childId=&from=&to= — entries in a date range (max 400 days). */
export async function GET(req: Request) {
  const auth = await requireFeature("tracker");
  if ("response" in auth) return auth.response;
  const url = new URL(req.url);
  const child = await ownChild(auth.parentId, url.searchParams.get("childId"));
  if (!child) return notFound();
  const to = isDay(url.searchParams.get("to")) ? (url.searchParams.get("to") as string) : new Date().toISOString().slice(0, 10);
  const fromParam = url.searchParams.get("from");
  const from = isDay(fromParam) && fromParam <= to && fromParam >= addDays(to, -400) ? fromParam : addDays(to, -30);
  const entries = await prisma.bloomTrackerEntry.findMany({
    where: { parentId: auth.parentId, childId: child.id, day: { gte: from, lte: to } },
    orderBy: { day: "asc" },
    select: FIELDS,
  });
  return NextResponse.json({ from, to, entries });
}

/** PUT { childId, day, mood, anxiety, frustration, attention, participation, sleepHours, triggers, wins, note } — saves one day. */
export async function PUT(req: Request) {
  const auth = await requireFeature("tracker");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const child = await ownChild(auth.parentId, body.childId);
  if (!child) return notFound();
  if (!isDay(body.day)) return badRequest("Choose a valid day.");
  const data = cleanEntry(body);
  const entry = await prisma.bloomTrackerEntry.upsert({
    where: { childId_day: { childId: child.id, day: body.day } },
    create: { ...data, parentId: auth.parentId, childId: child.id, day: body.day },
    update: data,
    select: FIELDS,
  });
  return NextResponse.json({ entry });
}

/** DELETE { childId, day } */
export async function DELETE(req: Request) {
  const auth = await requireFeature("tracker");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const child = await ownChild(auth.parentId, body.childId);
  if (!child || !isDay(body.day)) return notFound();
  await prisma.bloomTrackerEntry.deleteMany({ where: { parentId: auth.parentId, childId: child.id, day: body.day } });
  return NextResponse.json({ ok: true });
}
