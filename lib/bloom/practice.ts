/** Descriptive support levels for practice notes. There is deliberately no "fail" and no score. */
/** All levels ever stored (older notes may use "other" or "paused"). */
export const ALL_SUPPORT_LEVELS = ["independent", "visual", "verbal", "gesture", "physical", "other", "paused", "not_practised"] as const;
export type Support = (typeof ALL_SUPPORT_LEVELS)[number];
/** The levels offered for new notes, from least to most help. */
export const SUPPORT_LEVELS: readonly Support[] = ["independent", "visual", "verbal", "gesture", "physical", "not_practised"];
/** Levels that mean the step needed someone's help. */
export const NEEDS_HELP: readonly Support[] = ["verbal", "gesture", "physical", "other"];
export const isSupport = (v: unknown): v is Support =>
  typeof v === "string" && (ALL_SUPPORT_LEVELS as readonly string[]).includes(v);

export type PracticeEntry = { position: number; text: string; support: Support };
export type PracticeLog = { id: string; entries: PracticeEntry[]; note: string; createdAt: string };
