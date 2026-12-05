import { describe, expect, it } from "vitest";
import { addDays, daysBetween, isDay, weekStart } from "@/lib/bloom/day";
import { cleanEntry, summarise, type TrackerEntry } from "@/lib/bloom/tracker";

describe("days", () => {
  it("validates real calendar days only", () => {
    expect(isDay("2026-12-05")).toBe(true);
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("2026-12-5")).toBe(false);
  });
  it("adds days across months and finds the Sunday week start", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(weekStart("2026-12-05")).toBe("2026-11-29"); // Saturday → previous Sunday
    expect(weekStart("2026-11-29")).toBe("2026-11-29");
    expect(daysBetween("2026-12-01", "2026-12-03")).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
  });
});

describe("tracker entries", () => {
  it("keeps valid values and drops anything out of range", () => {
    const e = cleanEntry({ mood: 6, anxiety: 2, frustration: -1, attention: "3", participation: 1.5, sleepHours: 9.3, triggers: ["noise", "noise", " ", 4], wins: "Tied shoes", note: "x".repeat(700) });
    expect(e).toMatchObject({ mood: null, anxiety: 2, frustration: null, attention: 3, participation: null, sleepHours: 9.5, triggers: ["noise"], wins: "Tied shoes" });
    expect(e.note).toHaveLength(600);
  });
  it("treats an empty sleep field as not recorded", () => {
    expect(cleanEntry({ sleepHours: "" }).sleepHours).toBeNull();
    expect(cleanEntry({ sleepHours: 30 }).sleepHours).toBeNull();
  });
});

describe("summaries", () => {
  const base = { anxiety: null, frustration: null, attention: null, participation: null, sleepHours: null, note: "" };
  const entries: TrackerEntry[] = [
    { ...base, day: "2026-12-01", mood: 2, triggers: ["noise"], wins: "" },
    { ...base, day: "2026-12-03", mood: 4, triggers: ["noise", "tired"], wins: "Shared a toy" },
  ];
  it("averages recorded days only and leaves gaps as null", () => {
    const s = summarise(entries, "2026-12-01", "2026-12-03");
    expect(s.recorded).toBe(2);
    expect(s.scales.mood).toEqual({ average: 3, days: 2, series: [2, null, 4] });
    expect(s.scales.anxiety.average).toBeNull();
    expect(s.triggers).toEqual([["noise", 2], ["tired", 1]]);
    expect(s.wins).toEqual([{ day: "2026-12-03", text: "Shared a toy" }]);
  });
});
