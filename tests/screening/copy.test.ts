import { describe, expect, it } from "vitest";
import { RESULT_KEYS, SCREENING_COPY } from "@/lib/screening/copy";
import { validateDefinition } from "@/lib/screening/definition";
import { releaseCheck } from "@/lib/screening/gate";
import { SAMPLE_INSTRUMENTS } from "@/lib/screening/sample";
import { findDiagnosticWording } from "@/lib/screening/wording";
import { readyInstrument, publishedVersion } from "./fixtures";

describe("result wording", () => {
  for (const lang of ["en", "ar"] as const) {
    it(`never states or rules out a diagnosis (${lang})`, () => {
      const C = SCREENING_COPY[lang] as Record<string, unknown>;
      for (const key of RESULT_KEYS) {
        const value = C[key];
        const lines = Array.isArray(value) ? value : [value];
        for (const line of lines) expect(findDiagnosticWording(String(line)), `${lang}.${key}`).toBeNull();
      }
      const missing = (C.missingAnswers as (n: number) => string)(3);
      expect(findDiagnosticWording(missing)).toBeNull();
    });
  }

  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(SCREENING_COPY.ar).sort()).toEqual(Object.keys(SCREENING_COPY.en).sort());
  });
});

describe("sample questionnaires", () => {
  it.each(SAMPLE_INSTRUMENTS.map((s) => [s.key, s]))("%s is valid in English and Arabic and clearly labelled", (_k, s) => {
    const def = s.definition();
    expect(validateDefinition(def, ["en", "ar"])).toEqual([]);
    for (const item of def.items) {
      expect(item.text.en).toMatch(/^\[SAMPLE\]/);
      expect(item.text.ar).toMatch(/^\[تجريبي\]/);
    }
    expect(s.key.startsWith("sample-")).toBe(true);
  });

  it("are shown to admins only, even when every approval is recorded", () => {
    const inst = { ...readyInstrument, key: "sample-parent-demo" };
    const ctx = { language: "en", ageMonths: 96 };
    expect(releaseCheck(inst, publishedVersion(), { ...ctx, viewerIsAdmin: true }).ok).toBe(true);
    expect(releaseCheck(inst, publishedVersion(), ctx).reasons).toEqual(["sample_admin_only"]);
    expect(releaseCheck({ ...readyInstrument, key: "vanderbilt-parent" }, publishedVersion(), ctx).ok).toBe(true);
  });
});
