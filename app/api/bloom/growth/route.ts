import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { badRequest, cleanText, notFound } from "@/lib/bloom/server";
import { isDay, weekStart } from "@/lib/bloom/day";
import { activity, FOCUS_AREAS, suggestPlan, type Focus } from "@/lib/bloom/activities";
import { ageInMonths } from "@/lib/screening/age";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

type Item = { activity: string; done: boolean[]; note: string };

function cleanItems(raw: unknown): Item[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 8)
    .map((r) => r as Partial<Item>)
    .filter((r) => typeof r.activity === "string" && !!activity(r.activity))
    .map((r) => ({
      activity: r.activity as string,
      done: Array.from({ length: 7 }, (_, i) => Array.isArray(r.done) && r.done[i] === true),
      note: cleanText(r.note, 400),
    }));
}

const weekOf = (v: unknown) => (isDay(v) ? weekStart(v) : weekStart(new Date().toISOString().slice(0, 10)));

/** GET ?childId=&week=YYYY-MM-DD — the plan for that week (Sunday start), or null. */
export async function GET(req: Request) {
  const auth = await requireFeature("growth");
  if ("response" in auth) return auth.response;
  const url = new URL(req.url);
  const child = await ownChild(auth.parentId, url.searchParams.get("childId"));
  if (!child) return notFound();
  const week = weekOf(url.searchParams.get("week"));
  const plan = await prisma.bloomGrowthPlan.findFirst({ where: { parentId: auth.parentId, childId: child.id, weekStart: week } });
  const age = ageInMonths(child.birthMonth);
  return NextResponse.json({ week, ageYears: age === null ? null : Math.floor(age / 12), plan });
}

/** POST { childId, week, focus: [...] } — builds (or rebuilds) the week's plan from the chosen focus areas. */
export async function POST(req: Request) {
  const auth = await requireFeature("growth");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const child = await ownChild(auth.parentId, body.childId);
  if (!child) return notFound();
  const focus = (Array.isArray(body.focus) ? body.focus : []).filter((f: unknown): f is Focus => typeof f === "string" && (FOCUS_AREAS as readonly string[]).includes(f)).slice(0, 3);
  if (!focus.length) return badRequest("Choose at least one focus area.");
  const age = ageInMonths(child.birthMonth);
  const keys = Array.isArray(body.activities) && body.activities.length ? body.activities : suggestPlan(focus, age === null ? null : Math.floor(age / 12));
  const items = cleanItems(keys.map((k: unknown) => ({ activity: k, done: [], note: "" })));
  if (!items.length) return badRequest("No activities fit this child's age for these focus areas yet.");
  const week = weekOf(body.week);
  const plan = await prisma.bloomGrowthPlan.upsert({
    where: { childId_weekStart: { childId: child.id, weekStart: week } },
    create: { parentId: auth.parentId, childId: child.id, weekStart: week, focus, items },
    update: { focus, items },
  });
  return NextResponse.json({ plan });
}

/** PATCH { childId, week, items } — saves ticks and progress notes. */
export async function PATCH(req: Request) {
  const auth = await requireFeature("growth");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const child = await ownChild(auth.parentId, body.childId);
  if (!child) return notFound();
  const week = weekOf(body.week);
  const res = await prisma.bloomGrowthPlan.updateMany({ where: { parentId: auth.parentId, childId: child.id, weekStart: week }, data: { items: cleanItems(body.items) } });
  if (!res.count) return notFound();
  return NextResponse.json({ ok: true });
}
