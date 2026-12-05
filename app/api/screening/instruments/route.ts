import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { ageInMonths } from "@/lib/screening/age";
import { instrumentReady, isSampleKey, releaseCheck } from "@/lib/screening/gate";
import { latestPublishedVersion, ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/**
 * Questionnaires a parent may use. Only instruments that pass the release gate
 * are returned, and only their name and area (never items or scoring here).
 *   GET /api/screening/instruments?lang=ar&childId=...
 * Without childId, returns instruments that are ready in that language
 * (age is checked once a child is chosen).
 */
export async function GET(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const parentId = auth.parentId;

  const url = new URL(req.url);
  const lang = url.searchParams.get("lang") === "ar" ? "ar" : "en";
  const childIdParam = url.searchParams.get("childId");
  const child = childIdParam ? await ownChild(parentId, childIdParam) : null;
  if (childIdParam && !child) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const candidates = await prisma.screeningInstrument.findMany({
    where: { status: "approved", licenceStatus: "granted" },
    orderBy: { name: "asc" },
  });

  const available: { key: string; name: string; area: string; respondent: string }[] = [];
  for (const inst of candidates) {
    const version = await latestPublishedVersion(inst.id);
    const gate = child
      ? releaseCheck(inst, version, { language: lang, ageMonths: ageInMonths(child.birthMonth), viewerIsAdmin: auth.viewer.role === "admin" })
      : instrumentReady(inst, version);
    if (isSampleKey(inst.key) && auth.viewer.role !== "admin") continue;
    const langOk = !!version && version.languagesApproved.includes(lang);
    if (gate.ok && langOk) available.push({ key: inst.key, name: inst.name, area: inst.area, respondent: inst.respondent });
  }
  return NextResponse.json({ instruments: available });
}
