/**
 * Guards Bloom's screening wording. Bloom screens; it never diagnoses.
 *
 * Any text shown as a result (band messages in instrument definitions, report
 * templates) must pass findDiagnosticWording(). The fixed disclaimers that say
 * "this is not a diagnosis" live in the interface wording, not in results, and
 * are not checked here.
 */

const PATTERNS: { re: RegExp; label: string }[] = [
  // English
  { re: /\b(has|have|with)\s+(adhd|add|autism|asd|an?\s+anxiety\s+disorder|anxiety\s+disorder|a\s+learning\s+disability|dyslexia)\b/i, label: "states a condition" },
  { re: /\bis\s+(autistic|adhd|dyslexic)\b/i, label: "states a condition" },
  { re: /\bdiagnos(e|ed|es|is|tic)\b/i, label: "diagnosis" },
  { re: /\b(confirms?|rules?\s+out|excludes?)\b/i, label: "confirms or rules out" },
  { re: /\b(severe|moderate|mild)\s+(adhd|autism|anxiety)\b/i, label: "severity label" },
  { re: /\bsuffers?\s+from\b/i, label: "suffers from" },
  // Arabic
  { re: /مصاب(ة)?\s*ب/, label: "مصاب ب" },
  { re: /(يعاني|تعاني)\s+من/, label: "يعاني من" },
  { re: /(لديه|لديها)\s+اضطراب/, label: "لديه اضطراب" },
  { re: /تشخيص|يشخص|تشخّص/, label: "تشخيص" },
  { re: /(يؤكد|تؤكد|يستبعد|تستبعد)/, label: "يؤكد / يستبعد" },
];

/** Returns the first problem found in the text, or null when the wording is safe. */
export function findDiagnosticWording(text: string): string | null {
  for (const { re, label } of PATTERNS) {
    const m = text.match(re);
    if (m) return `${label}: ${m[0]}`;
  }
  return null;
}
