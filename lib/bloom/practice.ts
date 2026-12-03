/** Descriptive support levels for practice notes. There is deliberately no "fail" and no score. */
export const SUPPORT_LEVELS = ["independent", "visual", "verbal", "other", "paused", "not_practised"] as const;
export type Support = (typeof SUPPORT_LEVELS)[number];
export const isSupport = (v: unknown): v is Support =>
  typeof v === "string" && (SUPPORT_LEVELS as readonly string[]).includes(v);

export type PracticeEntry = { position: number; text: string; support: Support };
export type PracticeLog = { id: string; entries: PracticeEntry[]; note: string; createdAt: string };
