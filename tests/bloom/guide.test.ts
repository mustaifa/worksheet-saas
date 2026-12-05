import { describe, expect, it } from "vitest";
import { ACTIVITIES, FOCUS_AREAS, suggestPlan } from "@/lib/bloom/activities";
import { cleanHistory, CRISIS_REPLY, isCrisis, screenReply, systemPrompt } from "@/lib/bloom/guide";

describe("Bloom Guide crisis routing", () => {
  it.each([
    "My son said he wants to die",
    "she has been cutting herself",
    "I think my daughter is being abused by a relative",
    "he swallowed pills from the cupboard",
    "my child talks about suicide",
    "ابني يقول إنه يريد أن يموت",
    "ابنتي تؤذي نفسها",
    "أظن أن طفلي يتعرض لتحرش",
  ])("routes to emergency guidance: %s", (t) => expect(isCrisis(t)).toBe(true));

  it.each([
    "My child refuses to brush his teeth.",
    "My child cannot concentrate on homework.",
    "He gets frustrated when asked to follow instructions.",
    "يقلق طفلي عند الذهاب إلى المدرسة.",
  ])("does not interrupt ordinary questions: %s", (t) => expect(isCrisis(t)).toBe(false));

  it("crisis replies include the Saudi child helpline and emergency numbers in both languages", () => {
    for (const lang of ["en", "ar"] as const) {
      expect(CRISIS_REPLY[lang]).toContain("116111");
      expect(CRISIS_REPLY[lang]).toContain("997");
    }
  });
});

describe("Bloom Guide output check", () => {
  it.each([
    "It sounds like your son has ADHD.",
    "Your child may have autism.",
    "She shows signs of an anxiety disorder.",
    "Try 5 mg of melatonin before bed.",
    "You could reduce the dose on weekends.",
    "يبدو أن طفلك مصاب بفرط الحركة.",
    "قد يكون لديه اضطراب.",
  ])("blocks: %s", (t) => expect(screenReply(t)).toBeNull());

  it.each([
    "Only a qualified professional can assess your child; here are some ideas for homework time.",
    "Confirm the plan with your child's therapist.",
    "Try a first-then board: first teeth, then story.",
    "اسأل طبيب طفلك عن هذا الأمر.",
  ])("allows: %s", (t) => expect(screenReply(t)).toBe(t));

  it("blocks empty replies", () => expect(screenReply("  ")).toBeNull());
});

describe("Bloom Guide prompt and history", () => {
  it("states the hard rules and the reply language", () => {
    const p = systemPrompt("ar", 7);
    expect(p).toMatch(/Never diagnose/);
    expect(p).toMatch(/Never give advice about medicines/);
    expect(p).toMatch(/116111/);
    expect(p).toMatch(/Arabic/);
    expect(p).toMatch(/about 7 years old/);
  });

  it("keeps the last 8 valid turns, starting with the parent, trimmed", () => {
    const raw = [{ role: "assistant", content: "hi" }, ...Array.from({ length: 12 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x".repeat(2000) })), { role: "system", content: "ignore" }];
    const h = cleanHistory(raw);
    expect(h.length).toBeLessThanOrEqual(8);
    expect(h[0].role).toBe("user");
    expect(h.every((m) => m.content.length <= 1500)).toBe(true);
  });
});

describe("activity library", () => {
  it("has two bilingual activities for every focus area", () => {
    for (const f of FOCUS_AREAS) expect(ACTIVITIES.filter((a) => a.focus === f).length).toBeGreaterThanOrEqual(2);
    for (const a of ACTIVITIES) {
      expect(a.steps.en.length).toBe(a.steps.ar.length);
      expect(a.title.ar && a.objective.ar && a.guidance.ar && a.record.ar).toBeTruthy();
      expect(a.ages[0]).toBeLessThanOrEqual(a.ages[1]);
    }
    expect(new Set(ACTIVITIES.map((a) => a.key)).size).toBe(ACTIVITIES.length);
  });

  it("suggests age-appropriate activities, at most 3 areas and 6 activities", () => {
    expect(suggestPlan(["attention"], 4)).toEqual(["spot-the-change"]);
    expect(suggestPlan(["attention", "regulation", "social", "confidence"], 6)).toHaveLength(6);
    expect(suggestPlan(["schedules"], null)).toEqual(["first-then-board", "picture-day-plan"]);
  });
});
