/**
 * Server-side helpers for screening sessions: encrypted answers, localised
 * questionnaire content for the browser, and the release-gate lookup.
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ageInMonths } from "./age";
import { decryptJson, encryptJson, keyFromEnv } from "./crypto";
import type { InstrumentDefinition, ScreeningLang } from "./definition";
import { releaseCheck } from "./gate";
import type { ScoreResult } from "./scoring";
import { CONSENT_TEXT_VERSION, latestPublishedVersion } from "./server";

export type SessionContext = { schoolYear?: string; concerns?: string; priorAssessments?: string; background?: string };
export type SessionPayload = { answers: Record<string, number>; context: SessionContext };

export function encKey(): Buffer | null {
  try {
    return keyFromEnv();
  } catch {
    return null;
  }
}

export function keyMissing() {
  return NextResponse.json({ error: "Screening storage is not set up yet (SCREENING_ENC_KEY is missing)." }, { status: 503 });
}

export function sealPayload(payload: SessionPayload, sessionId: string, key: Buffer): Buffer {
  return encryptJson(payload, sessionId, key);
}

export function openPayload(blob: Uint8Array | null, sessionId: string, key: Buffer): SessionPayload {
  if (!blob) return { answers: {}, context: {} };
  const p = decryptJson<SessionPayload>(blob, sessionId, key);
  return { answers: p.answers || {}, context: p.context || {} };
}

/** The questionnaire as the browser needs it, in one language. Scoring rules are not sent. */
export function localise(def: InstrumentDefinition, lang: ScreeningLang) {
  return {
    items: def.items.map((i) => ({
      id: i.id,
      text: i.text[lang] || i.text.en || "",
      options: (def.optionSets[i.options] || []).map((o) => ({ value: o.value, label: o.label[lang] || o.label.en || String(o.value) })),
    })),
  };
}

/** A submitted result in one language, for display. */
export function localiseResult(result: ScoreResult, lang: ScreeningLang) {
  return {
    complete: result.complete,
    unanswered: result.unanswered.length,
    scales: result.scales.map((s) => ({
      id: s.id,
      label: s.label[lang] || s.label.en || s.id,
      score: s.score,
      status: s.status,
      missing: s.missing,
      message: s.message ? s.message[lang] || s.message.en || null : null,
    })),
  };
}

export async function hasConsent(parentId: string, childId: string) {
  const row = await prisma.screeningConsent.findFirst({
    where: { parentId, childId, withdrawnAt: null, textVersion: CONSENT_TEXT_VERSION },
    select: { id: true },
  });
  return !!row;
}

/**
 * Finds an instrument by key and checks the release gate for this child and language.
 * Returns the instrument and its published version, or the reasons it is not available.
 */
export async function gatedInstrument(key: unknown, child: { birthMonth: string | null }, lang: ScreeningLang, viewerIsAdmin: boolean) {
  if (typeof key !== "string") return { error: "Unknown questionnaire." as const };
  const instrument = await prisma.screeningInstrument.findUnique({ where: { key } });
  if (!instrument) return { error: "Unknown questionnaire." as const };
  const version = await latestPublishedVersion(instrument.id);
  const gate = releaseCheck(instrument, version, { language: lang, ageMonths: ageInMonths(child.birthMonth), viewerIsAdmin });
  if (!gate.ok || !version) {
    const error = gate.reasons.includes("age_unknown")
      ? "Please enter your child's birth month first."
      : gate.reasons.includes("age_out_of_range")
        ? "This questionnaire is not meant for your child's age."
        : "This questionnaire is not available for this child.";
    return { error, reasons: gate.reasons };
  }
  return { instrument, version };
}
