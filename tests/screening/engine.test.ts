import { describe, expect, it } from "vitest";
import { validateDefinition } from "@/lib/screening/definition";
import { scoreInstrument } from "@/lib/screening/scoring";
import { findDiagnosticWording } from "@/lib/screening/wording";
import { sampleDefinition } from "./fixtures";

describe("validateDefinition", () => {
  it("accepts the sample definition in both languages", () => {
    expect(validateDefinition(sampleDefinition(), ["en", "ar"])).toEqual([]);
  });

  it("requires every approved language on items, options, labels and bands", () => {
    const def = sampleDefinition();
    delete def.items[0].text.ar;
    const problems = validateDefinition(def, ["en", "ar"]);
    expect(problems).toContain("items[0].text: missing ar text");
    expect(validateDefinition(def, ["en"])).toEqual([]);
  });

  it("rejects unknown items, duplicate ids, missing threshold and overlapping bands", () => {
    const def = sampleDefinition();
    def.items.push({ ...def.items[0] });
    def.scales[0].itemIds.push("nope");
    delete def.scales[1].threshold;
    def.scales[0].bands![0].max = 6;
    const problems = validateDefinition(def, ["en"]).join("\n");
    expect(problems).toMatch(/duplicate id s1/);
    expect(problems).toMatch(/unknown item nope/);
    expect(problems).toMatch(/needs a threshold/);
    expect(problems).toMatch(/bands overlap/);
  });

  it("rejects maxMissing that would allow scoring a scale with no answers", () => {
    const def = sampleDefinition();
    def.scales[0].maxMissing = 3;
    expect(validateDefinition(def, ["en"]).join()).toMatch(/maxMissing/);
  });

  it("rejects diagnostic wording in result bands, in English and Arabic", () => {
    const en = sampleDefinition();
    en.scales[0].bands![1].message.en = "Your child has ADHD.";
    expect(validateDefinition(en, ["en"]).join()).toMatch(/diagnostic wording/);

    const ar = sampleDefinition();
    ar.scales[0].bands![1].message.ar = "طفلك مصاب بالقلق";
    expect(validateDefinition(ar, ["en", "ar"]).join()).toMatch(/diagnostic wording/);
  });

  it("requires a source for the official content", () => {
    const def = sampleDefinition();
    def.source = " ";
    expect(validateDefinition(def, ["en"]).join()).toMatch(/source/);
  });
});

describe("scoreInstrument", () => {
  const all = { s1: 1, s2: 2, s3: 0, s4: 2, s5: 3, s6: 1 };

  it("sums with reverse scoring and counts items at or above the threshold", () => {
    const r = scoreInstrument(sampleDefinition(), all);
    expect(r.complete).toBe(true);
    const sum = r.scales.find((s) => s.id === "sum-a")!;
    expect(sum.score).toBe(1 + 2 + (3 - 0)); // s3 reversed
    expect(sum.message?.en).toMatch(/worth discussing with a professional/);
    const count = r.scales.find((s) => s.id === "count-b")!;
    expect(count.score).toBe(2); // s4=2 and s5=3 are >= 2
    expect(count.message).toBeNull(); // no official bands, so no message
  });

  it("uses the lower band when the score falls in it", () => {
    const r = scoreInstrument(sampleDefinition(), { ...all, s1: 0, s2: 0, s3: 3 });
    expect(r.scales[0].score).toBe(0);
    expect(r.scales[0].message?.en).toBe("Sample band low");
  });

  it("prorates within the allowed missing items", () => {
    const r = scoreInstrument(sampleDefinition(), { s1: 1, s2: 2, s4: 0, s5: 0, s6: 0 });
    const sum = r.scales[0];
    expect(sum.status).toBe("scored");
    expect(sum.missing).toBe(1);
    expect(sum.score).toBe(Math.round((3 * 3) / 2)); // (1+2) * 3 items / 2 answered
    expect(r.unanswered).toEqual(["s3"]);
  });

  it("refuses to score a scale with more missing answers than allowed", () => {
    const r = scoreInstrument(sampleDefinition(), { s1: 1, s4: 2, s5: 2, s6: 2 });
    expect(r.scales[0]).toMatchObject({ status: "insufficient", score: null, message: null });
    expect(r.complete).toBe(false);
  });

  it("refuses to score a count scale with any missing answer by default", () => {
    const r = scoreInstrument(sampleDefinition(), { s1: 1, s2: 1, s3: 1, s4: 3, s5: 3 });
    expect(r.scales[1]).toMatchObject({ status: "insufficient", score: null });
  });

  it("ignores values that are not a valid option and unknown items", () => {
    const r = scoreInstrument(sampleDefinition(), { ...all, s1: 7, s2: "2", extra: 3 } as Record<string, unknown>);
    expect(r.unanswered).toEqual(["s1", "s2"]);
    expect(r.scales[0].status).toBe("insufficient");
  });

  it("treats a non-object answer set as empty", () => {
    const r = scoreInstrument(sampleDefinition(), null);
    expect(r.complete).toBe(false);
    expect(r.unanswered).toHaveLength(6);
  });
});

describe("findDiagnosticWording", () => {
  it.each([
    "Your child has ADHD",
    "Your child has autism.",
    "Your child has an anxiety disorder",
    "He is autistic",
    "This confirms the concern",
    "This rules out anxiety",
    "Severe ADHD",
    "طفلك يعاني من القلق",
    "لديه اضطراب",
    "هذا تشخيص",
  ])("flags: %s", (text) => {
    expect(findDiagnosticWording(text)).not.toBeNull();
  });

  it.each([
    "Screening responses indicate areas worth exploring.",
    "Further professional assessment may be helpful.",
    "Discuss these observations with a qualified professional.",
    "تشير بعض الإجابات إلى جوانب تستحق النقاش مع مختص.",
  ])("allows: %s", (text) => {
    expect(findDiagnosticWording(text)).toBeNull();
  });
});
