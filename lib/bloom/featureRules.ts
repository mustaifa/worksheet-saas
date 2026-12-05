/** Pure feature-switch rules (no database), shared by server code and tests. */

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

