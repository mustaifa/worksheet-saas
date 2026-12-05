"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dirOf } from "@/lib/bloom/i18n";
import { SCREENING_COPY } from "@/lib/screening/copy";
import { api, useBloomLang } from "./client";
import ResultCard, { type ResultView } from "./ResultCard";

type Side = { instrument: string; sample: boolean; submittedAt: string; result: ResultView } | null;
type Summary = {
  child: { name: string; ageMonths: number | null };
  parent: Side;
  teacher: Side;
  context: { schoolYear?: string; concerns?: string; priorAssessments?: string };
  missing: string[];
};

/** Printable summary: parent and teacher answers side by side, what is missing, and next steps. */
export default function ScreeningSummary({ childId }: { childId: string }) {
  const [lang] = useBloomLang();
  const C = SCREENING_COPY[lang];
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Summary>(`/api/screening/summary?childId=${childId}&lang=${lang}`).then(setData).catch((e) => setError((e as Error).message));
  }, [childId, lang]);

  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  if (!data) return <p className="text-slate-500">…</p>;

  const date = (d: string) => new Date(d).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB");
  const side = (label: string, s: Side) => (
    <div>
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{label}</h2>
      {s ? (
        <>
          <p className="text-sm text-slate-500">{s.instrument} · {date(s.submittedAt)}</p>
          {s.sample && <p className="text-sm font-medium text-amber-800">{C.sampleWarning}</p>}
          <ResultCard result={s.result} lang={lang} />
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">{label === C.teacherLabel ? C.missingTeacher : C.missingParent}</p>
      )}
    </div>
  );

  return (
    <div dir={dirOf(lang)} lang={lang}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{C.resultTitle}</h1>
          <p className="text-slate-600 dark:text-slate-400">
            {data.child.name}
            {data.child.ageMonths !== null && ` · ${C.age(Math.floor(data.child.ageMonths / 12))}`}
          </p>
        </div>
        <button onClick={() => window.print()} className="print:hidden px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold">{C.print}</button>
      </div>
      <p className="mt-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-4 text-slate-800 dark:text-slate-200">{C.disclaimer}</p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {side(C.parentLabel, data.parent)}
        {side(C.teacherLabel, data.teacher)}
      </div>

      {(data.context.concerns || data.context.priorAssessments || data.context.schoolYear) && (
        <section className="mt-8 break-inside-avoid">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{C.concernsTitle}</h2>
          <dl className="mt-2 space-y-2 text-sm text-slate-700 dark:text-slate-300">
            {data.context.schoolYear && <div><dt className="font-medium">{C.schoolYear}</dt><dd>{data.context.schoolYear}</dd></div>}
            {data.context.concerns && <div><dt className="font-medium">{C.concerns}</dt><dd className="whitespace-pre-line">{data.context.concerns}</dd></div>}
            {data.context.priorAssessments && <div><dt className="font-medium">{C.prior}</dt><dd className="whitespace-pre-line">{data.context.priorAssessments}</dd></div>}
          </dl>
        </section>
      )}

      {data.missing.length > 0 && (
        <section className="mt-8 break-inside-avoid">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{C.missingTitle}</h2>
          <ul className="mt-2 list-disc ps-5 text-sm text-slate-700 dark:text-slate-300">
            {data.missing.includes("parent") && <li>{C.missingParent}</li>}
            {data.missing.includes("teacher") && <li>{C.missingTeacher}</li>}
            {data.missing.includes("age") && <li>{C.missingAge}</li>}
          </ul>
        </section>
      )}

      <section className="mt-8 break-inside-avoid">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{C.nextTitle}</h2>
        <ul className="mt-2 list-disc ps-5 space-y-1 text-sm text-slate-700 dark:text-slate-300">
          {C.nextSteps.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </section>

      <Link href="/bloom/screening" className="print:hidden inline-block mt-8 text-emerald-700 dark:text-emerald-300 underline">← {C.yourChildren}</Link>
    </div>
  );
}
