/**
 * Age from a birth month ("YYYY-MM"). Bloom stores only the month, never a
 * full date of birth. Returns whole months, or null when unknown or invalid.
 */
export function isBirthMonth(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  return year >= 1990 && year <= 2100;
}

export function ageInMonths(birthMonth: string | null | undefined, now: Date = new Date()): number | null {
  if (!isBirthMonth(birthMonth)) return null;
  const y = Number(birthMonth.slice(0, 4));
  const m = Number(birthMonth.slice(5, 7));
  const months = (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() + 1 - m);
  return months >= 0 ? months : null;
}
