"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { dirOf } from "@/lib/bloom/i18n";
import { PASSPORT_COPY } from "@/lib/bloom/passportCopy";
import { localToday } from "@/lib/bloom/day";
import { api, useBloomLang } from "./client";
import ChildPicker, { useChildren } from "./ChildPicker";

type Obs = { id: string; kind: string; text: string; observedOn: string };
type Goal = { id: string; title: string; detail: string; source: string; status: string };
type Report = { id: string; title: string; author: string; reportDate: string; mime: string; sizeBytes: number; createdAt: string };
type Data = {
  child: { name: string; avatar: string; interests: string[]; ageMonths: number | null };
  observations: Obs[];
  goals: Goal[];
  reports: Report[];
  routines: { id: string; title: string; titleAr: string; practices: number; lastPractised: string | null }[];
  screening: { id: string; respondent: string; submittedAt: string; instrument: string }[] | null;
  tracker: { daysRecorded: number; wins: number } | null;
};

const card = "min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 break-inside-avoid";
const btn = "px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold disabled:opacity-50";
const field = "border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-3 py-2 text-sm";
const json = (body: unknown) => ({ headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function Passport() {
  const [lang] = useBloomLang();
  const C = PASSPORT_COPY[lang];
  const { children, childId, setChildId } = useChildren();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [obs, setObs] = useState({ kind: "parent", observedOn: "", text: "" });
  const [goal, setGoal] = useState({ title: "", detail: "", source: "parent" });
  const [rep, setRep] = useState({ title: "", author: "", reportDate: "" });
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!childId) return;
    try {
      setData(await api<Data>(`/api/bloom/passport?childId=${childId}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [childId]);
  useEffect(() => { setData(null); load(); }, [load]);
  useEffect(() => { setObs((o) => ({ ...o, observedOn: o.observedOn || localToday() })); }, []);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  const remove = (type: string, id: string) => window.confirm(C.confirmDelete) && run(() => api("/api/bloom/passport", { method: "DELETE", ...json({ type, id }) }));

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    const q = new URLSearchParams({ childId, title: rep.title, author: rep.author, reportDate: rep.reportDate });
    await run(async () => {
      const res = await fetch(`/api/bloom/passport/reports?${q}`, { method: "POST", headers: { "Content-Type": file.type }, body: file });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Upload failed.");
      setRep({ title: "", author: "", reportDate: "" });
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  const fmt = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB");

  return (
    <div dir={dirOf(lang)} lang={lang}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{C.passportTitle}</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300 max-w-2xl">{C.passportLead}</p>
        </div>
        {data && <button onClick={() => window.print()} className="print:hidden px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold">{C.print}</button>}
      </div>
      <div className="mt-5 print:hidden">
        <ChildPicker children={children} childId={childId} onChange={setChildId} label={C.child} emptyText={C.noChildren} addText={C.addChild} />
      </div>
      {error && <p role="alert" className="mt-4 text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}

      {data && (
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className={card}>
            <h2 className="font-semibold text-lg">{C.profile}</h2>
            <p className="mt-2 text-2xl"><span aria-hidden>{data.child.avatar}</span> {data.child.name}</p>
            <p className="text-slate-600 dark:text-slate-400">{data.child.ageMonths !== null ? C.age(Math.floor(data.child.ageMonths / 12)) : C.ageUnknown}</p>
            {data.child.interests?.length > 0 && <p className="mt-2 text-sm"><strong>{C.interests}:</strong> {data.child.interests.join(", ")}</p>}
          </section>

          <section className={card}>
            <h2 className="font-semibold text-lg">{C.homePractice}</h2>
            {data.routines.length === 0 ? <p className="mt-2 text-sm text-slate-500">{C.nothing}</p> : (
              <ul className="mt-2 space-y-1 text-sm">
                {data.routines.map((r) => (
                  <li key={r.id} className="flex justify-between gap-2">
                    <Link className="underline" href={`/bloom/r/${r.id}`}>{(lang === "ar" && r.titleAr) || r.title}</Link>
                    <span className="text-slate-500">{r.practices ? `${C.practised(r.practices)} · ${fmt(r.lastPractised as string)}` : C.never}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={`${card} lg:col-span-2`}>
            <h2 className="font-semibold text-lg">{C.observations}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{C.observationsHelp}</p>
            <form className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[auto_auto_1fr_auto] print:hidden" onSubmit={(e) => { e.preventDefault(); run(() => api("/api/bloom/passport", { method: "POST", ...json({ childId, type: "observation", ...obs }) }).then(() => setObs({ ...obs, text: "" }))); }}>
              <select aria-label={C.kinds.parent} className={field} value={obs.kind} onChange={(e) => setObs({ ...obs, kind: e.target.value })}>
                {Object.entries(C.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input type="date" aria-label={C.date} className={field} value={obs.observedOn} onChange={(e) => setObs({ ...obs, observedOn: e.target.value })} />
              <input aria-label={C.note} placeholder={C.note} className={field} maxLength={1500} value={obs.text} onChange={(e) => setObs({ ...obs, text: e.target.value })} required />
              <button className={btn} disabled={busy}>{C.add}</button>
            </form>
            {data.observations.length === 0 ? <p className="mt-3 text-sm text-slate-500">{C.nothing}</p> : (
              <ol className="mt-4 border-s-2 border-emerald-200 dark:border-emerald-900 ps-4 space-y-3">
                {data.observations.map((o) => (
                  <li key={o.id} className="text-sm">
                    <p className="text-slate-500">{fmt(o.observedOn)} · {C.kinds[o.kind] || o.kind}
                      <button className="ms-3 text-red-700 underline print:hidden" onClick={() => remove("observation", o.id)}>{C.delete}</button>
                    </p>
                    <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line">{o.text}</p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className={card}>
            <h2 className="font-semibold text-lg">{C.goals}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{C.goalsHelp}</p>
            <form className="mt-3 space-y-2 print:hidden" onSubmit={(e) => { e.preventDefault(); run(() => api("/api/bloom/passport", { method: "POST", ...json({ childId, type: "goal", ...goal }) }).then(() => setGoal({ title: "", detail: "", source: goal.source }))); }}>
              <input aria-label={C.goalTitle} placeholder={C.goalTitle} className={`${field} w-full`} maxLength={160} value={goal.title} onChange={(e) => setGoal({ ...goal, title: e.target.value })} required />
              <input aria-label={C.goalDetail} placeholder={C.goalDetail} className={`${field} w-full`} maxLength={800} value={goal.detail} onChange={(e) => setGoal({ ...goal, detail: e.target.value })} />
              <div className="flex gap-2">
                <select aria-label="Source" className={field} value={goal.source} onChange={(e) => setGoal({ ...goal, source: e.target.value })}>
                  {Object.entries(C.sources).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <button className={btn} disabled={busy}>{C.add}</button>
              </div>
            </form>
            <ul className="mt-4 space-y-3">
              {data.goals.length === 0 && <li className="text-sm text-slate-500">{C.nothing}</li>}
              {data.goals.map((g) => (
                <li key={g.id} className="text-sm">
                  <p className="font-medium">{g.title} <span className="text-slate-500 font-normal">· {C.sources[g.source]}</span></p>
                  {g.detail && <p className="text-slate-600 dark:text-slate-400">{g.detail}</p>}
                  <div className="mt-1 flex items-center gap-3 print:hidden">
                    <select aria-label={`${C.goalTitle}: ${g.title}`} className="border border-slate-300 rounded px-1 py-0.5 text-xs dark:bg-slate-900" value={g.status} onChange={(e) => run(() => api("/api/bloom/passport", { method: "PATCH", ...json({ type: "goal", id: g.id, status: e.target.value }) }))}>
                      {Object.entries(C.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button className="text-red-700 underline text-xs" onClick={() => remove("goal", g.id)}>{C.delete}</button>
                  </div>
                  <p className="hidden print:block text-slate-500">{C.status[g.status]}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className={card}>
            <h2 className="font-semibold text-lg">{C.reports}</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{C.reportsHelp}</p>
            <form className="mt-3 space-y-2 print:hidden" onSubmit={upload}>
              <input aria-label={C.reportTitle} placeholder={C.reportTitle} className={`${field} w-full`} maxLength={160} value={rep.title} onChange={(e) => setRep({ ...rep, title: e.target.value })} required />
              <div className="flex gap-2">
                <input aria-label={C.reportAuthor} placeholder={C.reportAuthor} className={`${field} flex-1 min-w-0`} maxLength={160} value={rep.author} onChange={(e) => setRep({ ...rep, author: e.target.value })} />
                <input type="date" aria-label={C.reportDate} className={`${field} min-w-0 w-40`} value={rep.reportDate} onChange={(e) => setRep({ ...rep, reportDate: e.target.value })} />
              </div>
              <div className="flex gap-2 items-center">
                <input ref={fileRef} type="file" accept="application/pdf,image/jpeg,image/png" required className="text-sm flex-1 min-w-0" />
                <button className={btn} disabled={busy}>{C.upload}</button>
              </div>
            </form>
            <ul className="mt-4 space-y-2 text-sm">
              {data.reports.length === 0 && <li className="text-slate-500">{C.nothing}</li>}
              {data.reports.map((r) => (
                <li key={r.id} className="flex flex-wrap justify-between gap-2">
                  <span>{r.title}{r.author ? ` · ${r.author}` : ""}{r.reportDate ? ` · ${fmt(r.reportDate)}` : ""}</span>
                  <span className="flex gap-3 print:hidden">
                    <a className="underline" href={`/api/bloom/passport/reports/${r.id}`}>{C.download}</a>
                    <button className="text-red-700 underline" onClick={() => window.confirm(C.confirmDelete) && run(() => api(`/api/bloom/passport/reports/${r.id}`, { method: "DELETE" }))}>{C.delete}</button>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {data.screening && (
            <section className={card}>
              <h2 className="font-semibold text-lg">{C.screening}</h2>
              {data.screening.length === 0 ? <p className="mt-2 text-sm text-slate-500">{C.nothing}</p> : (
                <ul className="mt-2 space-y-1 text-sm">
                  {data.screening.map((s) => <li key={s.id}>{fmt(s.submittedAt)} · {s.respondent === "teacher" ? C.teacherLabel : C.parentLabel} · {s.instrument}</li>)}
                </ul>
              )}
              <Link href="/bloom/screening" className="inline-block mt-3 text-sm underline print:hidden">{C.openScreening}</Link>
            </section>
          )}

          {data.tracker && (
            <section className={card}>
              <h2 className="font-semibold text-lg">{C.tracker}</h2>
              <p className="mt-2 text-sm">{C.trackerLine(data.tracker.daysRecorded, data.tracker.wins)}</p>
              <Link href="/bloom/tracker" className="inline-block mt-3 text-sm underline print:hidden">{C.openTracker}</Link>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
