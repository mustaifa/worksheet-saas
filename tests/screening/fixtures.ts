/**
 * SAMPLE instruments for tests only.
 *
 * These are invented, deliberately meaningless items ("Sample item 1"). They are
 * NOT a real or validated questionnaire and must never be published. Real
 * instruments are entered by an admin only after licence and clinical approval.
 */
import type { InstrumentDefinition } from "@/lib/screening/definition";

const freq = [
  { value: 0, label: { en: "Option A", ar: "الخيار أ" } },
  { value: 1, label: { en: "Option B", ar: "الخيار ب" } },
  { value: 2, label: { en: "Option C", ar: "الخيار ج" } },
  { value: 3, label: { en: "Option D", ar: "الخيار د" } },
];

const item = (n: number) => ({ id: `s${n}`, text: { en: `Sample item ${n}`, ar: `بند تجريبي ${n}` }, options: "freq" });

/** Six items, two scales: a sum with one reverse item and a count of items >= 2. */
export function sampleDefinition(): InstrumentDefinition {
  return {
    source: "TEST FIXTURE — not a real instrument",
    optionSets: { freq },
    items: [1, 2, 3, 4, 5, 6].map(item),
    scales: [
      {
        id: "sum-a",
        label: { en: "Sample sum", ar: "مجموع تجريبي" },
        itemIds: ["s1", "s2", "s3"],
        method: "sum",
        reverseItemIds: ["s3"],
        reverseMax: 3,
        maxMissing: 1,
        prorate: true,
        bands: [
          { min: 0, max: 4, message: { en: "Sample band low", ar: "نطاق تجريبي منخفض" } },
          { min: 5, message: { en: "Some answers point to areas worth discussing with a professional.", ar: "تشير بعض الإجابات إلى جوانب تستحق النقاش مع مختص." } },
        ],
      },
      {
        id: "count-b",
        label: { en: "Sample count", ar: "عدد تجريبي" },
        itemIds: ["s4", "s5", "s6"],
        method: "count_at_or_above",
        threshold: 2,
      },
    ],
  };
}

export const readyInstrument = {
  licenceStatus: "granted",
  clinicalApprover: "Test Clinician, MD (fixture)",
  clinicalApprovedAt: new Date("2026-12-01T00:00:00Z"),
  status: "approved",
  minAgeMonths: 72,
  maxAgeMonths: 155,
};

export const publishedVersion = () => ({
  definition: sampleDefinition(),
  languagesApproved: ["en", "ar"],
  publishedAt: new Date("2026-12-02T00:00:00Z"),
});
