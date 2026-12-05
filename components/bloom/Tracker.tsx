"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { dirOf } from "@/lib/bloom/i18n";
import { PASSPORT_COPY } from "@/lib/bloom/passportCopy";
import { addDays, localToday } from "@/lib/bloom/day";
import { PRESET_TRIGGERS, summarise, TRACKER_SCALES, type TrackerEntry, type TrackerScale } from "@/lib/bloom/tracker";
import { api, useBloomLang } from "./client";
import ChildPicker, { useChildren } from "./ChildPicker";

const EMPTY = { mood: null, anxiety: null, frustration: null, attention: null, participation: null, sleepHours: null, triggers: [] as string[], wins: "", note: "" };
type Draft = Omit<TrackerEntry, "day">;
const card = "min-w-0 rounded-2xl border border-slate-200 dark:border-slate-800 p-5";

/** Tiny bar chart: one bar per day, gaps where nothing was recorded. */
function Bars({ series, max, label, days }: { series: (number | null)[]; max: number; label: string; days: string[] }) {
  const w = 300, h = 60, gap = 2;
  const bw = Math.max(2, (w - gap * series.length) / series.length);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-16" role="img" aria-label={label}>
      <line x1="0" y1={h - 1} x2={w} y2={h - 1} stroke="currentColor" strokeOpacity="0.15" />
      {series.map((v, i) => (
        <rect key={days[i]} x={i * (bw + gap)} y={v === null ? h - 3 : h - 2 - ((v || 0) / max) * (h - 6)} width={bw} height={v === null ? 2 : Math.max(2, ((v || 0) / max) * (h - 6))} rx="1.5" className={v === null ? "fill-slate-200 dark:fill-slate-700" : "fill-emerald-500"}>
          <title>{`${days[i]}: ${v === null ? "—" : v}`}</title>
        </rect>
      ))}
    </svg>
  );
}

export default function Tracker() {
  const [lang] = useBloomLang();
  const C = PASSPORT_COPY[lang];
  const { children, childId, setChildId } = useChildren();
  const [day, setDay] = useState("");
  const [entries, setEntries] = useState<TrackerEntry[]>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [range, setRange] = useState<7 | 30>(7);
  const [custom, setCustom] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const today = useMemo(() => localToday(), []);

  useEffect(() => setDay(today), [today]);

  const load = useCallback(async () => {
    if (!childId || !today) return;
    try {
      const d = await api<{ entries: TrackerEntry[] }>(`/api/bloom/tracker?childId=${childId}&from=${addDays(today, -60)}&to=${today}`);
      setEntries(d.entries);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [childId, today]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const e = entries.find((x) => x.day === day);
    setDraft(e ? { ...EMPTY, ...e } : EMPTY);
    setStatus("");
  }, [day, entries]);

  async function save() {
    setError("");
    try {
      await api("/api/bloom/tracker", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ childId, day, ...draft }) });
      setStatus(C.saved);
      load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function clear() {
    if (!window.confirm(C.confirmDelete)) return;
    await api("/api/bloom/tracker", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ childId, day }) }).catch((e) => setError(e.message));
    load();
  }

  const from = addDays(today || "2000-01-01", -(range - 1));
  const summary = today ? summarise(entries, from, today) : null;
  const scaleLabel: Record<TrackerScale, string> = { mood: C.mood, anxiety: C.anxiety, frustration: C.frustration, attention: C.attention, participation: C.participation };

  const scaleButtons = (k: TrackerScale) => {
    const { min, max } = TRACKER_SCALES[k];
    const labels = k === "mood" ? C.moodLabels : C.levels;
    return (
      <fieldset key={k} className="mt-4">
        <legend className="text-sm font-medium">{scaleLabel[k]}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {Array.from({ length: max - min + 1 }, (_, i) => i + min).map((v) => (
            <button key={v} type="button" aria-pressed={draft[k] === v} onClick={() => setDraft({ ...draft, [k]: draft[k] === v ? null : v })}
              className={`px-3 py-2 rounded-lg border text-sm ${draft[k] === v ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 dark:border-slate-700"}`}>
              {labels[v - min]}
            </button>
          ))}
        </div>
      </fieldset>
    );
  };

  const toggleTrigger = (t: string) => setDraft({ ...draft, triggers: draft.triggers.includes(t) ? draft.triggers.filter((x) => x !== t) : [...draft.triggers, t] });

  return (
    <div dir={dirOf(lang)} lang={lang}>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{C.trackerTitle}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300 max-w-2xl">{C.trackerLead}</p>
      <p className="mt-1 text-sm text-slate-500">{C.trackerNote}</p>
      <div className="mt-5"><ChildPicker children={children} childId={childId} onChange={setChildId} label={C.child} emptyText={C.noChildren} addText={C.addChild} /></div>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}

      {childId && (
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className={card}>
            <label className="text-sm font-medium flex items-center gap-2">{C.day}
              <input type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} className="border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-2 py-1" />
              {day === today && <span className="text-emerald-700 text-xs">{C.today}</span>}
            </label>
            {(["mood", "anxiety", "frustration", "attention", "participation"] as TrackerScale[]).map(scaleButtons)}
            <label className="mt-4 block text-sm font-medium">{C.sleep}
              <input type="number" min={0} max={24} step={0.5} value={draft.sleepHours ?? ""} onChange={(e) => setDraft({ ...draft, sleepHours: e.target.value === "" ? null : Number(e.target.value) })} className="mt-1 w-28 block border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-2 py-1" />
            </label>
            <fieldset className="mt-4">
              <legend className="text-sm font-medium">{C.triggers}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {[...PRESET_TRIGGERS, ...draft.triggers.filter((t) => !(PRESET_TRIGGERS as readonly string[]).includes(t))].map((t) => (
                  <button key={t} type="button" aria-pressed={draft.triggers.includes(t)} onClick={() => toggleTrigger(t)}
                    className={`px-2.5 py-1 rounded-full border text-xs ${draft.triggers.includes(t) ? "bg-amber-500 border-amber-500 text-white" : "border-slate-300 dark:border-slate-700"}`}>
                    {C.triggerNames[t] || t}
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <input aria-label={C.addTrigger} placeholder={C.addTrigger} value={custom} maxLength={40} onChange={(e) => setCustom(e.target.value)} className="border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-2 py-1 text-sm" />
                <button type="button" className="text-sm underline" onClick={() => { if (custom.trim()) { toggleTrigger(custom.trim()); setCustom(""); } }}>+</button>
              </div>
            </fieldset>
            <label className="mt-4 block text-sm font-medium">{C.wins}
              <input maxLength={300} value={draft.wins} onChange={(e) => setDraft({ ...draft, wins: e.target.value })} className="mt-1 w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-3 py-2" />
            </label>
            <label className="mt-4 block text-sm font-medium">{C.dayNote}
              <textarea rows={2} maxLength={600} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} className="mt-1 w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-3 py-2" />
            </label>
            <div className="mt-4 flex items-center gap-3">
              <button onClick={save} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold">{C.save}</button>
              {entries.some((e) => e.day === day) && <button onClick={clear} className="text-sm text-red-700 underline">{C.clear}</button>}
              {status && <span role="status" className="text-sm text-emerald-700">{status}</span>}
            </div>
          </section>

          {summary && (
            <section className={card}>
              <div className="flex items-center justify-between gap-2">
                <div role="tablist" className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden">
                  {([7, 30] as const).map((r) => (
                    <button key={r} role="tab" aria-selected={range === r} onClick={() => setRange(r)} className={`px-3 py-1 text-sm ${range === r ? "bg-emerald-600 text-white" : ""}`}>{r === 7 ? C.week : C.month}</button>
                  ))}
                </div>
                <span className="text-sm text-slate-500">{C.daysRecorded(summary.recorded, summary.days.length)}</span>
              </div>
              <ul className="mt-4 space-y-3">
                {([...(Object.keys(scaleLabel) as TrackerScale[]), "sleepHours"] as const).map((k) => {
                  const s = summary.scales[k];
                  const max = k === "sleepHours" ? 14 : TRACKER_SCALES[k as TrackerScale].max;
                  const label = k === "sleepHours" ? C.sleep : scaleLabel[k as TrackerScale];
                  return (
                    <li key={k}>
                      <p className="text-sm flex justify-between"><span className="font-medium">{label}</span><span className="text-slate-500">{s.average === null ? C.notRecorded : `${C.average} ${s.average}`}</span></p>
                      <Bars series={s.series} max={max} label={label} days={summary.days} />
                    </li>
                  );
                })}
              </ul>
              {summary.triggers.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium">{C.topTriggers}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{summary.triggers.map(([t, n]) => `${C.triggerNames[t] || t} (${n})`).join(" · ")}</p>
                </div>
              )}
              {summary.wins.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-medium">{C.winsList}</p>
                  <ul className="text-sm text-slate-700 dark:text-slate-300 list-disc ps-5">{summary.wins.slice(0, 10).map((w) => <li key={w.day}>{w.text}</li>)}</ul>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
