"use client";
import type { BloomLang } from "@/lib/bloom/i18n";
import { SCREENING_COPY } from "@/lib/screening/copy";

export type ResultView = {
  complete: boolean;
  unanswered: number;
  scales: { id: string; label: string; score: number | null; status: string; missing: number; message: string | null }[];
};

/** Shows a scored questionnaire using only the official band wording. */
export default function ResultCard({ result, lang, title }: { result: ResultView; lang: BloomLang; title?: string }) {
  const C = SCREENING_COPY[lang];
  return (
    <section className="mt-5 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 break-inside-avoid">
      {title && <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>}
      <p className="text-sm text-slate-600 dark:text-slate-400">{C.disclaimer}</p>
      <ul className="mt-4 space-y-4">
        {result.scales.map((s) => (
          <li key={s.id}>
            <p className="font-medium text-slate-900 dark:text-white">
              {s.label}
              {s.score !== null && <span className="ms-2 text-sm font-normal text-slate-500">{C.scoreNotes}: {s.score}</span>}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{s.status === "insufficient" ? C.insufficient : s.message || C.noMessage}</p>
          </li>
        ))}
      </ul>
      {result.unanswered > 0 && <p className="mt-4 text-sm text-slate-500">{C.missingAnswers(result.unanswered)}</p>}
    </section>
  );
}
