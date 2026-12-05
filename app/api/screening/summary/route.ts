import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { notFound } from "@/lib/bloom/server";
import { ageInMonths } from "@/lib/screening/age";
import type { ScoreResult } from "@/lib/screening/scoring";
import { encKey, hasConsent, keyMissing, localiseResult, openPayload } from "@/lib/screening/store";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/**
 * GET ?childId=&lang= — the latest submitted parent and teacher questionnaires,
 * kept side by side (never merged), with what is missing.
 */
export async function GET(req: Request) {
  const auth = await requireFeature("screening");
  if ("response" in auth) return auth.response;
  const key = encKey();
  if (!key) return keyMissing();
  const url = new URL(req.url);
  const lang = url.searchParams.get("lang") === "ar" ? "ar" : "en";
  const child = await ownChild(auth.parentId, url.searchParams.get("childId"));
  if (!child) return notFound();
  if (!(await hasConsent(auth.parentId, child.id))) return NextResponse.json({ error: "Consent for this child has been withdrawn." }, { status: 403 });

  const profile = await prisma.childProfile.findUnique({ where: { id: child.id }, select: { name: true } });
  const latest = (respondent: string) =>
    prisma.screeningSession.findFirst({
      where: { parentId: auth.parentId, childId: child.id, respondent, status: "submitted" },
      orderBy: { submittedAt: "desc" },
      include: { version: { include: { instrument: { select: { name: true, key: true } } } } },
    });
  const [parent, teacher] = await Promise.all([latest("parent"), latest("teacher")]);

  const view = (s: Awaited<ReturnType<typeof latest>>) =>
    s && s.result
      ? { instrument: s.version.instrument.name, sample: s.version.instrument.key.startsWith("sample-"), submittedAt: s.submittedAt, result: localiseResult(s.result as unknown as ScoreResult, lang) }
      : null;

  const context = parent ? openPayload(parent.answersEnc, parent.id, key).context : {};
  const missing: string[] = [];
  if (!parent) missing.push("parent");
  if (!teacher) missing.push("teacher");
  if (ageInMonths(child.birthMonth) === null) missing.push("age");

  return NextResponse.json({
    child: { name: profile?.name || "", ageMonths: ageInMonths(child.birthMonth) },
    parent: view(parent),
    teacher: view(teacher),
    context,
    missing,
  });
}
