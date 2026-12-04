"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dirOf, t, type BloomLang } from "@/lib/bloom/i18n";
import { SUPPORT_LEVELS, type PracticeLog, type Support } from "@/lib/bloom/practice";
import { api, stepIn, titleIn, useBloomLang, type BloomRoutine } from "./client";
import BloomError from "./BloomError";
import LangToggle from "./LangToggle";

function fmtDate(iso: string, lang: BloomLang) {
  try {
    return new Date(iso).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
  } catch {
    return "";
  }
}

/**
 * Printable, factual summary of practice notes for one routine, for the family
 * to take to a therapist or teacher. Counts only; no scores, no percentages.
 */
export default function ProgressSummary({ id }: { id: string }) {
  const [lang, setLang] = useBloomLang();
  const [routine, setRoutine] = useState<BloomRoutine | null>(null);
  const [logs, setLogs] = useState<PracticeLog[] | null>(null);
  const [error, setError] = useState("");
  const L = t(lang);

  useEffect(() => {
    api<{ routine: BloomRoutine }>(`/api/bloom/routines/${id}`)
      .then((d) => setRoutine(d.routine))
      .catch((e) => setError((e as Error).message));
    api<{ logs: PracticeLog[] }>(`/api/bloom/routines/${id}/practice?limit=50`)
      .then((d) => setLogs(d.logs))
      .catch(() => setLogs([]));
  }, [id]);

  if (error) return <BloomError message={error} lang={lang} />;
  if (!routine || logs === null) return <main className="p-8 text-center">{L.loading}</main>;

  const steps = routine.steps.filter((s) => !s.skipped);
  // Older notes may use levels no longer offered; show a column only if it has data.
  const extra: Support[] = (["other", "paused"] as Support[]).filter((lvl) => logs.some((l) => l.entries.some((e) => e.support === lvl)));
  const columns: Support[] = [...SUPPORT_LEVELS, ...extra];
  const countFor = (step: (typeof steps)[number], lvl: Support) =>
    logs.filter((log) => log.entries.some((e) => e.support === lvl && e.text && (e.text === step.text || e.text === step.textAr))).length;
  const sorted = [...logs].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const notes = sorted.filter((l) => l.note.trim());

  return (
    <div className="min-h-screen bg-white text-slate-900">
    <main data-bloom data-bloom-page dir={dirOf(lang)} lang={lang} className="max-w-4xl mx-auto px-6 py-8 print:p-0">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link href={`/bloom/r/${id}`} className="underline">← {L.back}</Link>
        <div className="flex items-center gap-3">
          <LangToggle lang={lang} onChange={setLang} />
          <button type="button" onClick={() => window.print()} className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-white font-semibold">
            🖨️ {L.print}
          </button>
        </div>
      </div>

      <p className="text-sm text-emerald-700 font-semibold">Aethel Bloom · {L.summaryTitle}</p>
      <h1 className="mt-1 text-3xl font-bold">{titleIn(routine, lang)}</h1>
      {routine.child && <p className="mt-1 text-lg">{routine.child.avatar} {routine.child.name}</p>}
      <p className="mt-3 text-sm text-slate-600 max-w-2xl">{L.summaryNote}</p>

      {logs.length === 0 ? (
        <p className="mt-8 text-slate-600">{L.summaryNone}</p>
      ) : (
        <>
          <dl className="mt-6 grid grid-cols-2 gap-4 max-w-lg">
            <div className="rounded-xl border border-slate-200 p-3">
              <dt className="text-sm text-slate-600">{L.summaryPeriod}</dt>
              <dd className="font-semibold">{fmtDate(sorted[0].createdAt, lang)} – {fmtDate(sorted[sorted.length - 1].createdAt, lang)}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <dt className="text-sm text-slate-600">{L.summarySessions}</dt>
              <dd className="font-semibold">{logs.length}</dd>
            </div>
          </dl>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th scope="col" className="border border-slate-300 p-2 text-start">{L.summaryStep}</th>
                  {columns.map((lvl) => (
                    <th key={lvl} scope="col" className="border border-slate-300 p-2 text-center font-semibold">{L.support[lvl]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {steps.map((s, i) => (
                  <tr key={i}>
                    <th scope="row" className="border border-slate-300 p-2 text-start font-normal">{i + 1}. {stepIn(s, lang)}</th>
                    {columns.map((lvl) => {
                      const n = countFor(s, lvl);
                      return <td key={lvl} className="border border-slate-300 p-2 text-center">{n || "–"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {notes.length > 0 && (
            <section className="mt-8">
              <h2 className="text-xl font-bold">{L.summaryNotes}</h2>
              <ul className="mt-3 space-y-2">
                {notes.map((l) => (
                  <li key={l.id} className="border-s-4 border-emerald-300 ps-3">
                    <span className="text-sm text-slate-600">{fmtDate(l.createdAt, lang)}</span>
                    <p>{l.note}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <p className="mt-10 text-xs text-slate-500">aethelsystems.com/bloom · {fmtDate(new Date().toISOString(), lang)}</p>
    </main>
    </div>
  );
}
