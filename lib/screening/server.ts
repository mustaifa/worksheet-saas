import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getParentId } from "@/lib/bloom/server";

/** Bump when the consent wording in lib/screening/i18n.ts changes; parents then consent again. */
export const CONSENT_TEXT_VERSION = "2026-12-v1";

export const AREAS = ["adhd", "anxiety", "wellbeing", "behaviour", "learning", "social_communication", "sleep"] as const;
export const RESPONDENTS = ["parent", "teacher", "child"] as const;
export const LICENCE_STATUSES = ["unknown", "requested", "granted", "refused"] as const;
export const INSTRUMENT_STATUSES = ["draft", "approved", "disabled"] as const;

export function oneOf<T extends readonly string[]>(list: T, value: unknown): value is T[number] {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

/** Returns the signed-in admin's id, or a 401/403 response. */
export async function requireAdmin(): Promise<{ adminId: string } | { response: NextResponse }> {
  const id = await getParentId();
  if (!id) return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const me = await prisma.user.findUnique({ where: { id }, select: { role: true } });
  if (me?.role !== "admin") return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  return { adminId: id };
}

/** The parent's child, or null when the id is not theirs. */
export async function ownChild(parentId: string, childId: unknown) {
  if (typeof childId !== "string" || !childId) return null;
  return prisma.childProfile.findFirst({ where: { id: childId, parentId }, select: { id: true, birthMonth: true } });
}

/** Latest published version of an instrument, or null. */
export async function latestPublishedVersion(instrumentId: string) {
  return prisma.screeningInstrumentVersion.findFirst({
    where: { instrumentId, publishedAt: { not: null } },
    orderBy: { version: "desc" },
  });
}
