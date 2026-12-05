/**
 * Generic scoring engine. It applies ONLY the rules written in an approved
 * instrument definition (see definition.ts) and adds no interpretation of its
 * own: a scale gets a message only when the official bands define one.
 */
import type { InstrumentDefinition, Localized, Scale } from "./definition";

/** Item id → chosen option value. Unanswered items are absent or null. */
export type Answers = Record<string, number | null | undefined>;

export type ScaleResult = {
  id: string;
  label: Localized;
  /** null when too many items are unanswered to score under the official rules. */
  score: number | null;
  answered: number;
  missing: number;
  status: "scored" | "insufficient";
  /** Official band message for this score, if the definition has one. */
  message: Localized | null;
};

export type ScoreResult = {
  /** True only when every scale could be scored. */
  complete: boolean;
  scales: ScaleResult[];
  /** Item ids that were not answered. */
  unanswered: string[];
};

function allowedValues(def: InstrumentDefinition, itemId: string): Set<number> {
  const item = def.items.find((i) => i.id === itemId);
  const opts = item ? def.optionSets[item.options] || [] : [];
  return new Set(opts.map((o) => o.value));
}

/** Keeps only answers that are a valid option for a known item. */
export function cleanAnswers(def: InstrumentDefinition, raw: unknown): Answers {
  const out: Answers = {};
  if (!raw || typeof raw !== "object") return out;
  for (const item of def.items) {
    const v = (raw as Record<string, unknown>)[item.id];
    if (typeof v === "number" && allowedValues(def, item.id).has(v)) out[item.id] = v;
  }
  return out;
}

function scoreScale(scale: Scale, answers: Answers): ScaleResult {
  const values: number[] = [];
  let missing = 0;
  for (const id of scale.itemIds) {
    const v = answers[id];
    if (typeof v !== "number") {
      missing++;
      continue;
    }
    if (scale.method === "sum" && scale.reverseItemIds?.includes(id) && typeof scale.reverseMax === "number") {
      values.push(scale.reverseMax - v);
    } else {
      values.push(v);
    }
  }
  const answered = values.length;
  const base = { id: scale.id, label: scale.label, answered, missing };

  if (missing > (scale.maxMissing ?? 0) || answered === 0) {
    return { ...base, score: null, status: "insufficient", message: null };
  }

  let score: number;
  if (scale.method === "count_at_or_above") {
    score = values.filter((v) => v >= (scale.threshold as number)).length;
  } else {
    const sum = values.reduce((a, b) => a + b, 0);
    score = scale.prorate && missing > 0 ? Math.round((sum * scale.itemIds.length) / answered) : sum;
  }

  const band = (scale.bands || []).find((b) => score >= b.min && (b.max === undefined || score <= b.max));
  return { ...base, score, status: "scored", message: band ? band.message : null };
}

export function scoreInstrument(def: InstrumentDefinition, rawAnswers: unknown): ScoreResult {
  const answers = cleanAnswers(def, rawAnswers);
  const scales = def.scales.map((s) => scoreScale(s, answers));
  const unanswered = def.items.filter((i) => typeof answers[i.id] !== "number").map((i) => i.id);
  return { complete: scales.every((s) => s.status === "scored"), scales, unanswered };
}
