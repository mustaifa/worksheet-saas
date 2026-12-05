"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { dirOf } from "@/lib/bloom/i18n";
import { SCREENING_COPY } from "@/lib/screening/copy";
import { api } from "./client";
import ResultCard, { type ResultView } from "./ResultCard";

type Option = { value: number; label: string };
type Item = { id: string; text: string; options: Option[] };
type Data = {
  session: { id: string; childId: string; status: string; language: "en" | "ar"; instrument: { name: string; key: string } };
  questionnaire: { items: Item[] } | null;
  answers: Record<string, number>;
  result: ResultView | null;
};

/** One question at a time, saved after every answer, then scored on submit. */
export default function QuestionnaireRunner({ id }: { id: string }) {
  const [data, setData] = useState<Data | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await api<Data>(`/api/screening/sessions/${id}`);
      setData(d);
      setAnswers(d.answers || {});
      const items = d.questionnaire?.items || [];
      const firstOpen = items.findIndex((i) => d.answers?.[i.id] === undefined);
      setIndex(firstOpen === -1 ? Math.max(0, items.length - 1) : firstOpen);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (error && !data) return <p role="alert" className="text-red-700">{error}</p>;
  if (!data) return <p className="text-slate-500">…</p>;

  const lang = data.session.language;
  const C = SCREENING_COPY[lang];
  const sample = data.session.instrument.key.startsWith("sample-");

  if (data.session.status === "submitted" && data.result) {
    return (
      <div dir={dirOf(lang)} lang={lang}>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{data.session.instrument.name}</h1>
        {sample && <p className="mt-2 text-sm font-medium text-amber-800">{C.sampleWarning}</p>}
        <ResultCard result={data.result} lang={lang} />
        <Link href={`/bloom/screening/summary/${data.session.childId}`} className="inline-block mt-6 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold">{C.summaryLink}</Link>
      </div>
    );
  }

  const items = data.questionnaire?.items || [];
  const item = items[index];
  const answeredCount = items.filter((i) => answers[i.id] !== undefined).length;

  function choose(value: number) {
    const next = { ...answers, [item.id]: value };
    setAnswers(next);
    setSaved(false);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api(`/api/screening/sessions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: next }) })
        .then(() => setSaved(true))
        .catch((e) => setError((e as Error).message));
    }, 250);
    if (index < items.length - 1) setTimeout(() => setIndex((i) => Math.min(i + 1, items.length - 1)), 200);
  }

  async function submit() {
    const missing = items.length - answeredCount;
    if (!window.confirm(C.submitConfirm(missing))) return;
    setBusy(true);
    try {
      await api(`/api/screening/sessions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, submit: true }) });
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div dir={dirOf(lang)} lang={lang}>
      <h1 className="text-xl font-bold text-slate-900 dark:text-white">{data.session.instrument.name}</h1>
      {sample && <p className="mt-1 text-sm font-medium text-amber-800">{C.sampleWarning}</p>}
      <div className="mt-4 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={answeredCount}>
        <div className="h-full bg-emerald-500 transition-all" style={{ width: `${items.length ? (answeredCount / items.length) * 100 : 0}%` }} />
      </div>
      <p className="mt-2 text-sm text-slate-500">
        {C.question} {index + 1} {C.of} {items.length} {saved && <span className="ms-2 text-emerald-700">· {C.saved}</span>}
      </p>
      {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}

      {item && (
        <fieldset key={item.id} className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <legend className="sr-only">{C.question} {index + 1}</legend>
          <p className="text-lg text-slate-900 dark:text-white">{item.text}</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {item.options.map((o) => {
              const on = answers[item.id] === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose(o.value)}
                  className={`min-h-[48px] px-4 py-3 rounded-xl border text-start ${on ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-emerald-400"}`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="mt-6 flex items-center justify-between gap-3">
        <button className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40" disabled={index === 0} onClick={() => setIndex(index - 1)}>{C.back}</button>
        {index < items.length - 1 ? (
          <button className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700" onClick={() => setIndex(index + 1)}>{C.next}</button>
        ) : (
          <button className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold disabled:opacity-50" disabled={busy} onClick={submit}>{C.finish}</button>
        )}
      </div>
    </div>
  );
}
