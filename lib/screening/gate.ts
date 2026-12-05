/**
 * Release gate. A questionnaire is offered to a parent only when ALL of these hold:
 *   1. its licence is recorded as granted,
 *   2. a clinician approval (name + date) is recorded,
 *   3. its status is "approved" (not draft, not disabled),
 *   4. it has a published version whose definition validates,
 *   5. the requested language is approved for that version,
 *   6. the child's age is known and inside the approved age range.
 * Every parent-facing route must call releaseCheck() and refuse when ok is false.
 */
import { validateDefinition } from "./definition";

export type GateInstrument = {
  /** Keys starting with "sample-" are invented test questionnaires: admins only, always. */
  key?: string;
  licenceStatus: string;
  clinicalApprover: string;
  clinicalApprovedAt: Date | string | null;
  status: string;
  minAgeMonths: number;
  maxAgeMonths: number;
};

export type GateVersion = {
  definition: unknown;
  languagesApproved: string[];
  publishedAt: Date | string | null;
};

export type GateReason =
  | "licence_not_granted"
  | "no_clinical_approval"
  | "not_approved"
  | "no_published_version"
  | "definition_invalid"
  | "language_not_approved"
  | "age_unknown"
  | "age_out_of_range"
  | "sample_admin_only";

export type GateResult = { ok: boolean; reasons: GateReason[] };

/** Checks the instrument itself, ignoring who it is for. Used for the admin overview. */
export function instrumentReady(instrument: GateInstrument, version: GateVersion | null): GateResult {
  const reasons: GateReason[] = [];
  if (instrument.licenceStatus !== "granted") reasons.push("licence_not_granted");
  if (!instrument.clinicalApprover.trim() || !instrument.clinicalApprovedAt) reasons.push("no_clinical_approval");
  if (instrument.status !== "approved") reasons.push("not_approved");
  if (!version || !version.publishedAt) reasons.push("no_published_version");
  else if (validateDefinition(version.definition, version.languagesApproved.length ? version.languagesApproved : ["en"]).length) {
    reasons.push("definition_invalid");
  }
  return { ok: reasons.length === 0, reasons };
}

/** Full check for one child and language. */
export function releaseCheck(
  instrument: GateInstrument,
  version: GateVersion | null,
  ctx: { language: string; ageMonths: number | null; viewerIsAdmin?: boolean },
): GateResult {
  const { reasons } = instrumentReady(instrument, version);
  if (isSampleKey(instrument.key) && !ctx.viewerIsAdmin) reasons.push("sample_admin_only");
  if (version && !version.languagesApproved.includes(ctx.language)) reasons.push("language_not_approved");
  if (ctx.ageMonths === null) reasons.push("age_unknown");
  else if (ctx.ageMonths < instrument.minAgeMonths || ctx.ageMonths > instrument.maxAgeMonths) reasons.push("age_out_of_range");
  return { ok: reasons.length === 0, reasons };
}

/** An admin may mark an instrument "approved" only when licence and clinician approval are recorded. */
export function canApprove(instrument: Pick<GateInstrument, "licenceStatus" | "clinicalApprover" | "clinicalApprovedAt">): boolean {
  return instrument.licenceStatus === "granted" && !!instrument.clinicalApprover.trim() && !!instrument.clinicalApprovedAt;
}

export const SAMPLE_PREFIX = "sample-";
export function isSampleKey(key: string | undefined | null): boolean {
  return !!key && key.startsWith(SAMPLE_PREFIX);
}
