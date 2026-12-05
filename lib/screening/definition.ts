/**
 * Bloom Child Screening Centre — instrument definitions.
 *
 * A definition is the frozen content of one instrument version: its items,
 * response options and the OFFICIAL scoring rules, exactly as licensed and as
 * approved by the reviewing clinician. Nothing here is invented by Bloom:
 * every field is copied from the instrument's official manual by an admin.
 *
 * Definitions are stored as JSON in ScreeningInstrumentVersion.definition and
 * checked with validateDefinition() before they can ever be published.
 */
import { findDiagnosticWording } from "./wording";

export const SCREENING_LANGS = ["en", "ar"] as const;
export type ScreeningLang = (typeof SCREENING_LANGS)[number];

/** Text in one or more languages, e.g. { en: "...", ar: "..." }. */
export type Localized = Partial<Record<ScreeningLang, string>>;

export type ResponseOption = { value: number; label: Localized };

export type Item = {
  id: string;
  text: Localized;
  /** Key into definition.optionSets. */
  options: string;
};

/**
 * How a scale is scored. Only these official methods are supported:
 * - "sum": add the item values (with optional reverse-scored items).
 * - "count_at_or_above": count items whose value is >= threshold
 *   (e.g. symptom counts where "often" or "very often" counts as present).
 */
export type Scale = {
  id: string;
  label: Localized;
  itemIds: string[];
  method: "sum" | "count_at_or_above";
  threshold?: number;
  /** Items scored in reverse: value becomes (reverseMax - value). Only for "sum". */
  reverseItemIds?: string[];
  reverseMax?: number;
  /** How many unanswered items the official manual allows for this scale. Default 0. */
  maxMissing?: number;
  /**
   * If true and some items are missing (within maxMissing), the official manual
   * says to prorate: score = round(sum * total items / answered items). Only for "sum".
   */
  prorate?: boolean;
  /** Official cut-off bands, in plain language. Scores outside every band get no message. */
  bands?: Band[];
};

export type Band = {
  /** Inclusive lower bound. */
  min: number;
  /** Inclusive upper bound; omit for "and above". */
  max?: number;
  /** Shown to parents. Must never state or rule out a diagnosis. */
  message: Localized;
};

export type InstrumentDefinition = {
  /** Where the content came from, e.g. "AAP scoring instructions, 2nd ed., p. 1". */
  source: string;
  optionSets: Record<string, ResponseOption[]>;
  items: Item[];
  scales: Scale[];
};

const ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

function localizedProblems(where: string, value: unknown, langs: readonly string[]): string[] {
  if (!value || typeof value !== "object") return [`${where}: missing text`];
  const v = value as Record<string, unknown>;
  const out: string[] = [];
  for (const lang of langs) {
    if (typeof v[lang] !== "string" || !(v[lang] as string).trim()) out.push(`${where}: missing ${lang} text`);
  }
  return out;
}

/**
 * Checks a definition. `langs` are the languages that must be complete
 * (normally the version's approved languages). Returns a list of problems;
 * an empty list means the definition is usable.
 */
export function validateDefinition(def: unknown, langs: readonly string[] = ["en"]): string[] {
  const errors: string[] = [];
  if (!def || typeof def !== "object") return ["definition: not an object"];
  const d = def as Partial<InstrumentDefinition>;

  if (typeof d.source !== "string" || !d.source.trim()) errors.push("source: say where the official content comes from");

  const optionSets = d.optionSets && typeof d.optionSets === "object" ? d.optionSets : null;
  if (!optionSets || !Object.keys(optionSets).length) errors.push("optionSets: at least one response option set is required");
  for (const [key, opts] of Object.entries(optionSets || {})) {
    if (!Array.isArray(opts) || opts.length < 2) {
      errors.push(`optionSets.${key}: needs at least two options`);
      continue;
    }
    const values = new Set<number>();
    opts.forEach((o, i) => {
      if (typeof o?.value !== "number" || !Number.isFinite(o.value)) errors.push(`optionSets.${key}[${i}]: value must be a number`);
      else if (values.has(o.value)) errors.push(`optionSets.${key}[${i}]: duplicate value ${o.value}`);
      else values.add(o.value);
      errors.push(...localizedProblems(`optionSets.${key}[${i}].label`, o?.label, langs));
    });
  }

  const items = Array.isArray(d.items) ? d.items : [];
  if (!items.length) errors.push("items: at least one item is required");
  const itemIds = new Set<string>();
  items.forEach((it, i) => {
    if (typeof it?.id !== "string" || !ID_RE.test(it.id)) errors.push(`items[${i}]: invalid id`);
    else if (itemIds.has(it.id)) errors.push(`items[${i}]: duplicate id ${it.id}`);
    else itemIds.add(it.id);
    if (!optionSets || typeof it?.options !== "string" || !(it.options in optionSets)) errors.push(`items[${i}]: unknown option set`);
    errors.push(...localizedProblems(`items[${i}].text`, it?.text, langs));
  });

  const scales = Array.isArray(d.scales) ? d.scales : [];
  if (!scales.length) errors.push("scales: at least one scale is required");
  const scaleIds = new Set<string>();
  scales.forEach((s, i) => {
    const at = `scales[${i}]`;
    if (typeof s?.id !== "string" || !ID_RE.test(s.id)) errors.push(`${at}: invalid id`);
    else if (scaleIds.has(s.id)) errors.push(`${at}: duplicate id ${s.id}`);
    else scaleIds.add(s.id);
    errors.push(...localizedProblems(`${at}.label`, s?.label, langs));
    if (!Array.isArray(s?.itemIds) || !s.itemIds.length) errors.push(`${at}: needs items`);
    else s.itemIds.forEach((id) => { if (!itemIds.has(id)) errors.push(`${at}: unknown item ${id}`); });
    if (s?.method !== "sum" && s?.method !== "count_at_or_above") errors.push(`${at}: unsupported method`);
    if (s?.method === "count_at_or_above" && typeof s.threshold !== "number") errors.push(`${at}: count_at_or_above needs a threshold`);
    if (s?.method !== "sum" && (s?.reverseItemIds?.length || s?.prorate)) errors.push(`${at}: reverse scoring and prorating apply only to sums`);
    if (s?.reverseItemIds?.length) {
      if (typeof s.reverseMax !== "number") errors.push(`${at}: reverse-scored items need reverseMax`);
      s.reverseItemIds.forEach((id) => { if (!s.itemIds?.includes(id)) errors.push(`${at}: reverse item ${id} is not in the scale`); });
    }
    const maxMissing = s?.maxMissing ?? 0;
    if (!Number.isInteger(maxMissing) || maxMissing < 0 || maxMissing >= (s?.itemIds?.length ?? 0)) {
      errors.push(`${at}: maxMissing must be a whole number below the item count`);
    }
    (s?.bands || []).forEach((b, j) => {
      const bt = `${at}.bands[${j}]`;
      if (typeof b?.min !== "number") errors.push(`${bt}: min must be a number`);
      if (b?.max !== undefined && (typeof b.max !== "number" || b.max < b.min)) errors.push(`${bt}: max must be a number >= min`);
      errors.push(...localizedProblems(`${bt}.message`, b?.message, langs));
      for (const lang of langs) {
        const text = (b?.message as Record<string, string> | undefined)?.[lang];
        const hit = text ? findDiagnosticWording(text) : null;
        if (hit) errors.push(`${bt}.message.${lang}: diagnostic wording is not allowed ("${hit}")`);
      }
    });
    const bands = [...(s?.bands || [])].sort((a, b) => a.min - b.min);
    for (let j = 1; j < bands.length; j++) {
      const prevMax = bands[j - 1].max;
      if (prevMax === undefined || prevMax >= bands[j].min) errors.push(`${at}: bands overlap`);
    }
  });

  return errors;
}
