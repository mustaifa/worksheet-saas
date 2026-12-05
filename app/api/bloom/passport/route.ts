import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audiences, allowed, requireFeature } from "@/lib/bloom/features";
import { badRequest, cleanText, audit, notFound } from "@/lib/bloom/server";
import { addDays, isDay } from "@/lib/bloom/day";
import { ageInMonths } from "@/lib/screening/age";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

const KINDS = ["parent", "teacher", "professional", "behaviour"] as const;
const GOAL_SOURCES = ["parent", "therapist", "school"] as const;
const GOAL_STATUS = ["active", "achieved", "paused"] as const;
const oneOf = <T extends readonly string[]>(l: T, v: unknown): v is T[number] => typeof v === "string" && (l as readonly string[]).includes(v);

/** GET ?childId= — everything in this child's Development Passport. */
export async function GET(req: Request) {
  const auth = await requireFeature("passport");
  if ("response" in auth) return auth.response;
  const child = await ownChild(auth.parentId, new URL(req.url).searchParams.get("childId"));
  if (!child) return notFound();
  const parentId = auth.parentId;
  const a = await audiences();
  const canScreening = allowed(a.screening, auth.viewer);
  const canTracker = allowed(a.tracker, auth.viewer);
  const since = addDays(new Date().toISOString().slice(0, 10), -30);

  const [profile, observations, goals, reports, routines, sessions, tracker] = await Promise.all([
    prisma.childProfile.findUnique({ where: { id: child.id }, select: { name: true, avatar: true, interests: true, language: true, birthMonth: true } }),
    prisma.bloomObservation.findMany({ where: { parentId, childId: child.id }, orderBy: [{ observedOn: "desc" }, { createdAt: "desc" }], take: 200 }),
    prisma.bloomGoal.findMany({ where: { parentId, childId: child.id }, orderBy: { createdAt: "desc" } }),
    prisma.bloomReport.findMany({ where: { parentId, childId: child.id }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, author: true, reportDate: true, mime: true, sizeBytes: true, createdAt: true } }),
    prisma.bloomRoutine.findMany({
      where: { parentId, childId: child.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, titleAr: true, practiceLogs: { select: { createdAt: true }, orderBy: { createdAt: "desc" } } },
    }),
    canScreening
      ? prisma.screeningSession.findMany({
          where: { parentId, childId: child.id, status: "submitted" },
          orderBy: { submittedAt: "desc" },
          select: { id: true, respondent: true, submittedAt: true, version: { select: { instrument: { select: { name: true } } } } },
        })
      : Promise.resolve([]),
    canTracker ? prisma.bloomTrackerEntry.findMany({ where: { parentId, childId: child.id, day: { gte: since } }, select: { day: true, wins: true } }) : Promise.resolve([]),
  ]);

  return NextResponse.json({
    child: { ...profile, ageMonths: ageInMonths(profile?.birthMonth) },
    observations,
    goals,
    reports,
    routines: routines.map((r) => ({ id: r.id, title: r.title, titleAr: r.titleAr, practices: r.practiceLogs.length, lastPractised: r.practiceLogs[0]?.createdAt ?? null })),
    screening: canScreening ? sessions.map((s) => ({ id: s.id, respondent: s.respondent, submittedAt: s.submittedAt, instrument: s.version.instrument.name })) : null,
    tracker: canTracker ? { daysRecorded: tracker.length, wins: tracker.filter((t) => t.wins).length } : null,
  });
}

/**
 * POST { childId, type: "observation", kind, observedOn, text }
 * POST { childId, type: "goal", title, detail, source }
 * PATCH { type: "goal", id, status }
 * DELETE { type: "observation" | "goal", id }
 */
export async function POST(req: Request) {
  const auth = await requireFeature("passport");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const child = await ownChild(auth.parentId, body.childId);
  if (!child) return notFound();

  if (body.type === "observation") {
    const text = cleanText(body.text, 1500);
    if (!text) return badRequest("Write a note first.");
    if (!oneOf(KINDS, body.kind)) return badRequest("Choose who the note is from.");
    const observedOn = isDay(body.observedOn) ? body.observedOn : new Date().toISOString().slice(0, 10);
    const row = await prisma.bloomObservation.create({ data: { parentId: auth.parentId, childId: child.id, kind: body.kind, text, observedOn } });
    await audit(auth.parentId, "passport.observation.add", row.id);
    return NextResponse.json({ observation: row });
  }
  if (body.type === "goal") {
    const title = cleanText(body.title, 160);
    if (!title) return badRequest("Give the goal a title.");
    const row = await prisma.bloomGoal.create({
      data: { parentId: auth.parentId, childId: child.id, title, detail: cleanText(body.detail, 800), source: oneOf(GOAL_SOURCES, body.source) ? body.source : "parent" },
    });
    await audit(auth.parentId, "passport.goal.add", row.id);
    return NextResponse.json({ goal: row });
  }
  return badRequest("Unknown item.");
}

export async function PATCH(req: Request) {
  const auth = await requireFeature("passport");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  if (body.type !== "goal" || typeof body.id !== "string" || !oneOf(GOAL_STATUS, body.status)) return badRequest("Nothing to change.");
  const res = await prisma.bloomGoal.updateMany({ where: { id: body.id, parentId: auth.parentId }, data: { status: body.status } });
  if (!res.count) return notFound();
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const auth = await requireFeature("passport");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  if (typeof body.id !== "string") return badRequest("Missing item.");
  const where = { id: body.id, parentId: auth.parentId };
  const res =
    body.type === "observation" ? await prisma.bloomObservation.deleteMany({ where }) : body.type === "goal" ? await prisma.bloomGoal.deleteMany({ where }) : { count: 0 };
  if (!res.count) return notFound();
  await audit(auth.parentId, `passport.${body.type}.delete`, body.id);
  return NextResponse.json({ ok: true });
}
