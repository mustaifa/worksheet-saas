/**
 * SAMPLE questionnaires for testing the screening flow in admin preview.
 *
 * Every statement here was invented for testing. This is NOT a real or validated
 * instrument, its scores mean nothing, and the release gate shows instruments whose
 * key starts with "sample-" to admin accounts only.
 */
import type { InstrumentDefinition } from "./definition";

const often = [
  { value: 0, label: { en: "Never", ar: "أبدًا" } },
  { value: 1, label: { en: "Sometimes", ar: "أحيانًا" } },
  { value: 2, label: { en: "Often", ar: "غالبًا" } },
  { value: 3, label: { en: "Very often", ar: "كثيرًا جدًا" } },
];

const items = (prefix: string, lines: [string, string][]) =>
  lines.map(([en, ar], i) => ({ id: `${prefix}${i + 1}`, text: { en: `[SAMPLE] ${en}`, ar: `[تجريبي] ${ar}` }, options: "often" }));

const BANDS = [
  { min: 0, max: 5, message: { en: "[SAMPLE] Few answers in this test area stood out.", ar: "[تجريبي] لم تبرز إجابات كثيرة في هذا المجال التجريبي." } },
  {
    min: 6,
    message: {
      en: "[SAMPLE] Some answers in this test area point to things worth discussing with a professional.",
      ar: "[تجريبي] تشير بعض الإجابات في هذا المجال التجريبي إلى أمور تستحق النقاش مع مختص.",
    },
  },
];

export function sampleParentDefinition(): InstrumentDefinition {
  return {
    source: "Invented by Bloom for testing only. Not a real instrument.",
    optionSets: { often },
    items: items("p", [
      ["Finds it hard to settle at the start of homework time.", "يجد صعوبة في البدء بوقت الواجبات."],
      ["Leaves a game or task before it is finished.", "يترك اللعبة أو المهمة قبل إنهائها."],
      ["Needs reminders for a familiar morning step.", "يحتاج إلى تذكير بخطوة صباحية مألوفة."],
      ["Asks many questions about what will happen tomorrow.", "يسأل كثيرًا عمّا سيحدث غدًا."],
      ["Seems uneasy before going somewhere new.", "يبدو غير مرتاح قبل الذهاب إلى مكان جديد."],
      ["Wants a parent nearby at bedtime.", "يريد وجود أحد الوالدين بقربه وقت النوم."],
    ]),
    scales: [
      { id: "focus", label: { en: "[SAMPLE] Focus and routines", ar: "[تجريبي] التركيز والروتين" }, itemIds: ["p1", "p2", "p3"], method: "sum", maxMissing: 1, prorate: true, bands: BANDS },
      { id: "worry", label: { en: "[SAMPLE] Worry and change", ar: "[تجريبي] القلق والتغيير" }, itemIds: ["p4", "p5", "p6"], method: "sum", maxMissing: 1, prorate: true, bands: BANDS },
    ],
  };
}

export function sampleTeacherDefinition(): InstrumentDefinition {
  return {
    source: "Invented by Bloom for testing only. Not a real instrument.",
    optionSets: { often },
    items: items("t", [
      ["Needs a reminder to begin a class task.", "يحتاج إلى تذكير للبدء بمهمة صفية."],
      ["Moves on before finishing written work.", "ينتقل قبل إنهاء العمل الكتابي."],
      ["Looks for the teacher when plans change.", "يبحث عن المعلّم عند تغيّر الخطة."],
      ["Seems quiet in group activities.", "يبدو هادئًا في الأنشطة الجماعية."],
    ]),
    scales: [
      { id: "focus", label: { en: "[SAMPLE] Focus and routines", ar: "[تجريبي] التركيز والروتين" }, itemIds: ["t1", "t2"], method: "sum", bands: [{ min: 0, max: 3, message: BANDS[0].message }, { min: 4, message: BANDS[1].message }] },
      { id: "worry", label: { en: "[SAMPLE] Worry and change", ar: "[تجريبي] القلق والتغيير" }, itemIds: ["t3", "t4"], method: "sum", bands: [{ min: 0, max: 3, message: BANDS[0].message }, { min: 4, message: BANDS[1].message }] },
    ],
  };
}

export const SAMPLE_INSTRUMENTS = [
  { key: "sample-parent-demo", name: "SAMPLE parent questionnaire (test only, not real)", respondent: "parent", definition: sampleParentDefinition },
  { key: "sample-teacher-demo", name: "SAMPLE teacher questionnaire (test only, not real)", respondent: "teacher", definition: sampleTeacherDefinition },
] as const;
