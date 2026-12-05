/**
 * Bloom feature switches.
 *
 * Every new Bloom feature has an audience:
 *   off    → nobody (not even admins)
 *   admin  → admin accounts only (the default for every new feature)
 *   pilot  → admins + accounts marked as pilot families (User.bloomPilot)
 *   public → every signed-in parent
 *
 * The audience is stored in BloomFeatureSetting and changed from /admin/bloom,
 * so a feature can go from preview to pilot to public without a code change.
 * Pages and API routes that belong to a feature MUST check access first and
 * answer "not found" when it is denied, so hidden features stay invisible.
 */
import { NextResponse } from "next/server";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getParentId } from "@/lib/bloom/server";

export const FEATURES = {
  screening: { name: "Screening Centre", path: "/bloom/screening" },
  passport: { name: "Development Passport", path: "/bloom/passport" },
  tracker: { name: "Emotional & behaviour tracker", path: "/bloom/tracker" },
  growth: { name: "Growth Plans", path: "/bloom/growth" },
  guidance: { name: "AI Parent Guidance", path: "/bloom/guidance" },
  experts: { name: "Expert Support", path: "/bloom/experts" },
} as const;

export type FeatureKey = keyof typeof FEATURES;
export const FEATURE_KEYS = Object.keys(FEATURES) as FeatureKey[];
export const AUDIENCES = ["off", "admin", "pilot", "public"] as const;
export type Audience = (typeof AUDIENCES)[number];
export const DEFAULT_AUDIENCE: Audience = "admin";

export type Viewer = { userId: string | null; role: string | null; pilot: boolean };

export function isFeatureKey(v: unknown): v is FeatureKey {
  return typeof v === "string" && v in FEATURES;
}

export function isAudience(v: unknown): v is Audience {
  return typeof v === "string" && (AUDIENCES as readonly string[]).includes(v);
}

/** Pure rule: may this viewer use a feature with this audience? */
export function allowed(audience: Audience, viewer: Viewer): boolean {
  if (!viewer.userId) return false; // every Bloom feature needs an account
  const admin = viewer.role === "admin";
  switch (audience) {
    case "off":
      return false;
    case "admin":
      return admin;
    case "pilot":
      return admin || viewer.pilot;
    case "public":
      return true;
    default:
      return false;
  }
}

export async function audiences(): Promise<Record<FeatureKey, Audience>> {
  const out = Object.fromEntries(FEATURE_KEYS.map((k) => [k, DEFAULT_AUDIENCE])) as Record<FeatureKey, Audience>;
  try {
    const rows = await prisma.bloomFeatureSetting.findMany();
    for (const r of rows) if (isFeatureKey(r.key) && isAudience(r.audience)) out[r.key] = r.audience;
  } catch (err) {
    // Table not created yet: keep everything at the safe default (admin only).
    console.error("Bloom feature settings unavailable:", (err as Error).message);
  }
  return out;
}

export async function currentViewer(): Promise<Viewer> {
  const userId = await getParentId();
  if (!userId) return { userId: null, role: null, pilot: false };
  const u = await prisma.user
    .findUnique({ where: { id: userId }, select: { role: true, bloomPilot: true } })
    .catch(() => prisma.user.findUnique({ where: { id: userId }, select: { role: true } }).then((x) => (x ? { ...x, bloomPilot: false } : null)));
  return { userId, role: u?.role ?? null, pilot: !!u?.bloomPilot };
}

/** Features the current viewer may use (for showing navigation links). */
export async function visibleFeatures(viewer?: Viewer): Promise<FeatureKey[]> {
  const v = viewer ?? (await currentViewer());
  const a = await audiences();
  return FEATURE_KEYS.filter((k) => allowed(a[k], v));
}

/** For API routes: the parent's id, or a 404 response when the feature is hidden from them. */
export async function requireFeature(key: FeatureKey): Promise<{ parentId: string; viewer: Viewer } | { response: NextResponse }> {
  const viewer = await currentViewer();
  if (!viewer.userId) return { response: NextResponse.json({ error: "Please sign in to use Bloom." }, { status: 401 }) };
  const a = await audiences();
  if (!allowed(a[key], viewer)) return { response: NextResponse.json({ error: "Not found." }, { status: 404 }) };
  return { parentId: viewer.userId, viewer };
}

/** For pages: returns the viewer, or shows the 404 page when the feature is hidden. */
export async function featurePage(key: FeatureKey): Promise<Viewer & { userId: string; audience: Audience }> {
  const viewer = await currentViewer();
  const a = await audiences();
  if (!viewer.userId || !allowed(a[key], viewer)) notFound();
  return { ...viewer, userId: viewer.userId, audience: a[key] };
}
