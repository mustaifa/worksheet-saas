/** Expert directory rules shared by the admin and parent routes. */
function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export const EXPERT_ROLES = ["psychologist", "psychiatrist", "speech", "occupational", "special_education", "behavioural"] as const;
export type ExpertRole = (typeof EXPERT_ROLES)[number];

export function safeContactUrl(v: unknown): string {
  if (typeof v !== "string") return "";
  const s = v.trim().slice(0, 300);
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(s) || /^tel:\+?[\d\s-]{5,20}$/i.test(s)) return s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : "";
  } catch {
    return "";
  }
}

/** Cleans an admin's input. `verified` is only true when verification notes are recorded. */
export function cleanExpert(body: Record<string, unknown>) {
  const role = (EXPERT_ROLES as readonly string[]).includes(body.role as string) ? (body.role as ExpertRole) : null;
  const verificationNotes = cleanText(body.verificationNotes, 600);
  return {
    name: cleanText(body.name, 120),
    role,
    city: cleanText(body.city, 80),
    country: cleanText(body.country, 2).toUpperCase() || "SA",
    languages: Array.isArray(body.languages) ? (body.languages as unknown[]).filter((l): l is string => l === "en" || l === "ar").slice(0, 2) : [],
    bio: cleanText(body.bio, 600),
    contactUrl: safeContactUrl(body.contactUrl),
    verificationNotes,
    verified: body.verified === true && verificationNotes.length >= 10,
    active: body.active !== false,
  };
}
