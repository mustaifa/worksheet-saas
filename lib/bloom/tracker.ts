/**
 * Emotional and behavioural tracker: field rules and summaries.
 * Summaries describe what was recorded (averages, counts). They never interpret
 * the data or suggest a condition.
 */
import { daysBetween } from "./day";

export const TRACKER_SCALES = {
  mood: { min: 1, max: 5 },
  anxiety: { min: 0, max: 3 },
  frustration: { min: 0, max: 3 },
  attention: { min: 0, max: 3 },
  participation: { min: 0, max: 3 },
} as const;
export type TrackerScale = keyof typeof TRACKER_SCALES;
export const SCALE_KEYS = Object.keys(TRACKER_SCALES) as TrackerScale[];

export const PRESET_TRIGGERS = ["transitions", "noise", "crowds", "tired", "hungry", "screen_time", "homework", "change_of_plan", "separation", "new_people"] as const;

export type TrackerEntry = {
  day: string;
  mood: number | null;
  anxiety: number | null;
  frustration: number | null;
  attention: number | null;
  participation: number | null;
  sleepHours: number | null;
  triggers: string[];
  wins: string;
  note: string;
};

function intIn(v: unknown, min: number, max: number): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** Keeps only valid values; anything out of range becomes "not recorded". */
export function cleanEntry(raw: Record<string, unknown>) {
  const out: Partial<Record<TrackerScale, number | null>> & { sleepHours: number | null; triggers: string[]; wins: string; note: string } = {
    sleepHours: null,
    triggers: [],
    wins: "",
    note: "",
  };
  for (const k of SCALE_KEYS) out[k] = intIn(raw[k], TRACKER_SCALES[k].min, TRACKER_SCALES[k].max);
  const sleep = typeof raw.sleepHours === "number" ? raw.sleepHours : Number(raw.sleepHours);
  out.sleepHours = Number.isFinite(sleep) && sleep >= 0 && sleep <= 24 && raw.sleepHours !== "" && raw.sleepHours !== null ? Math.round(sleep * 2) / 2 : null;
  out.triggers = Array.isArray(raw.triggers)
    ? Array.from(new Set((raw.triggers as unknown[]).filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean))).slice(0, 12)
    : [];
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max) : "");
  out.wins = text(raw.wins, 300);
  out.note = text(raw.note, 600);
  return out;
}

export type ScaleSummary = { average: number | null; days: number; series: (number | null)[] };

/** Per-day series and averages over a date range, plus trigger counts and wins. */
export function summarise(entries: TrackerEntry[], from: string, to: string) {
  const days = daysBetween(from, to);
  const byDay = new Map(entries.map((e) => [e.day, e]));
  const scales = {} as Record<TrackerScale | "sleepHours", ScaleSummary>;
  for (const k of [...SCALE_KEYS, "sleepHours"] as const) {
    const series = days.map((d) => {
      const v = byDay.get(d)?.[k];
      return typeof v === "number" ? v : null;
    });
    const vals = series.filter((v): v is number => v !== null);
    scales[k] = { average: vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null, days: vals.length, series };
  }
  const triggerCounts: Record<string, number> = {};
  for (const e of entries) if (e.day >= from && e.day <= to) for (const t of e.triggers) triggerCounts[t] = (triggerCounts[t] || 0) + 1;
  const wins = entries.filter((e) => e.day >= from && e.day <= to && e.wins).map((e) => ({ day: e.day, text: e.wins })).sort((a, b) => (a.day < b.day ? 1 : -1));
  return { days, recorded: entries.filter((e) => e.day >= from && e.day <= to).length, scales, triggers: Object.entries(triggerCounts).sort((a, b) => b[1] - a[1]), wins };
}
