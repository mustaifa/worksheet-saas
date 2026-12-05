"use client";
import { useEffect, useState } from "react";
import { dirOf, type BloomLang } from "@/lib/bloom/i18n";
import { SCREENING_COPY } from "@/lib/screening/copy";

type Item = { id: string; text: string; options: { value: number; label: string }[] };
type Data = { child: { firstName: string; ageYears: number | null }; instrument: string; questionnaire: { items: Item[] } };

/** The teacher's form. No account, no Bloom navigation, nothing about the family beyond a first name. */
export default function TeacherForm({ token, lang }: { token: string; lang: BloomLang }) {
  const C = SCREENING_COPY[lang];
  const [data, setData] = useState<Data | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/screening/teacher/${encodeURIComponent(token)}?lang=${lang}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "This link is not valid.");
        setData(d);
      })
      .catch((e) => setError((e as Error).message));
  }, [token, lang]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const missing = (data?.questionnaire.items.length || 0) - Object.keys(answers).length;
    if (!window.confirm(C.submitConfirm(missing))) return;
    setBusy(true);
    const r = await fetch(`/api/screening/teacher/${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers, lang }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setDone(true);
    else setError(d.error || "Something went wrong.");
    setBusy(false);
  }

  return (
    <main dir={dirOf(lang)} lang={lang} className="max-w-2xl mx-auto px-4 py-10">
      <p className="text-sm text-slate-500">Aethel Bloom</p>
      {error && <p role="alert" className="mt-6 text-lg text-slate-800">{error}</p>}
      {done && <p role="status" className="mt-6 text-lg text-emerald-800">{C.teacherThanks}</p>}
      {data && !done && !error && (
        <form onSubmit={submit}>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{C.teacherFormTitle(data.child.firstName)}</h1>
          {data.child.ageYears !== null && <p className="text-slate-600">{C.age(data.child.ageYears)}</p>}
          <p className="mt-4 text-slate-700">{C.teacherFormIntro}</p>
          <p className="mt-2 text-sm text-slate-500">{data.instrument}</p>
          <ol className="mt-6 space-y-5">
            {data.questionnaire.items.map((it, n) => (
              <li key={it.id}>
                <fieldset className="rounded-xl border border-slate-200 p-4">
                  <legend className="px-1 text-slate-900">{n + 1}. {it.text}</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {it.options.map((o) => (
                      <label key={o.value} className={`px-3 py-2 rounded-lg border cursor-pointer ${answers[it.id] === o.value ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300"}`}>
                        <input type="radio" className="sr-only" name={it.id} checked={answers[it.id] === o.value} onChange={() => setAnswers({ ...answers, [it.id]: o.value })} />
                        {o.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </li>
            ))}
          </ol>
          <button disabled={busy} className="mt-6 px-5 py-2.5 rounded-lg bg-emerald-600 text-white font-semibold disabled:opacity-50">{C.teacherSubmit}</button>
        </form>
      )}
    </main>
  );
}
