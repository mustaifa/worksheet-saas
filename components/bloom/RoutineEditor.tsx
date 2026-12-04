"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { dirOf, errorIn, t, type BloomLang } from "@/lib/bloom/i18n";
import LangToggle from "./LangToggle";
import BloomError from "./BloomError";
import { NEEDS_HELP, type PracticeLog, type Support } from "@/lib/bloom/practice";
import PicturePicker from "./PicturePicker";
import StepVisual from "./StepVisual";
import {
  api, compressPhoto, MAX_RECORD_MS, mediaUrl, pickAudioType, pictureOf, uploadMedia, useBloomLang,
  type BloomChild, type BloomRoutine, type BloomStep,
} from "./client";

type Dict = ReturnType<typeof t>;

export default function RoutineEditor({ id }: { id: string }) {
  const router = useRouter();
  const [lang, setLang] = useBloomLang();
  const L = t(lang);
  const [routine, setRoutine] = useState<BloomRoutine | null>(null);
  const [children, setChildren] = useState<BloomChild[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [logs, setLogs] = useState<PracticeLog[] | null>(null);
  const [mediaOk, setMediaOk] = useState(false);
  const noteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ routine: BloomRoutine }>(`/api/bloom/routines/${id}`)
      .then((d) =>
        setRoutine({
          ...d.routine,
          steps: d.routine.steps.map((st) => ({ ...st, picture: pictureOf(st, d.routine.templateKey) })),
        }),
      )
      .catch((e) => setError((e as Error).message));
    api<{ children: BloomChild[] }>("/api/bloom/children")
      .then((d) => setChildren(d.children))
      .catch(() => setChildren([]));
    api<{ given: boolean }>("/api/bloom/consent").then((d) => setMediaOk(d.given)).catch(() => setMediaOk(false));
    // Practice notes are optional; if they can't load, the editor still works.
    api<{ logs: PracticeLog[] }>(`/api/bloom/routines/${id}/practice`)
      .then((d) => setLogs(d.logs))
      .catch(() => setLogs([]));
  }, [id]);

  /** How many of the last 5 sessions noted that this step needed someone's help. */
  function helpCountFor(step: BloomStep): number {
    let n = 0;
    for (const log of (logs || []).slice(0, 5)) {
      const hit = log.entries.find((e) => e.text && (e.text === step.text || e.text === step.textAr));
      if (hit && NEEDS_HELP.includes(hit.support)) n++;
    }
    return n;
  }

  /** The latest note for a step, matched by its wording (steps are re-created on save). */
  function lastNoteFor(step: BloomStep): { support: Support; date: string } | null {
    for (const log of logs || []) {
      const hit = log.entries.find((e) => e.text && (e.text === step.text || e.text === step.textAr));
      if (hit) return { support: hit.support, date: log.createdAt };
    }
    return null;
  }

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  function patch(change: Partial<BloomRoutine>) {
    setRoutine((r) => (r ? { ...r, ...change } : r));
    setDirty(true);
  }
  function patchStep(i: number, change: Partial<BloomStep>) {
    setRoutine((r) => (r ? { ...r, steps: r.steps.map((s, j) => (j === i ? { ...s, ...change } : s)) } : r));
    setDirty(true);
  }
  function move(i: number, d: -1 | 1) {
    setRoutine((r) => {
      if (!r) return r;
      const j = i + d;
      if (j < 0 || j >= r.steps.length) return r;
      const steps = [...r.steps];
      [steps[i], steps[j]] = [steps[j], steps[i]];
      return { ...r, steps };
    });
    setDirty(true);
  }
  function removeStep(i: number) {
    setRoutine((r) => (r && r.steps.length > 1 ? { ...r, steps: r.steps.filter((_, j) => j !== i) } : r));
    setDirty(true);
  }
  /** Inserts a second, empty step right after step i (same picture), to break a hard step down. */
  function splitStep(i: number) {
    setRoutine((r) => {
      if (!r || r.steps.length >= 20) return r;
      const src = r.steps[i];
      const steps = [...r.steps];
      steps.splice(i + 1, 0, { text: "", textAr: "", photoId: null, audioId: null, picture: src.picture, skipped: false });
      return { ...r, steps };
    });
    setDirty(true);
  }
  function addStep() {
    setRoutine((r) =>
      r && r.steps.length < 20
        ? { ...r, steps: [...r.steps, { text: "", textAr: "", photoId: null, audioId: null, picture: null, skipped: false }] }
        : r,
    );
    setDirty(true);
  }

  async function save(): Promise<boolean> {
    if (!routine) return false;
    setSaving(true);
    setError("");
    try {
      const d = await api<{ routine: BloomRoutine }>(`/api/bloom/routines/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: routine.title,
          titleAr: routine.titleAr,
          childId: routine.childId,
          steps: routine.steps.map(({ text, textAr, photoId, audioId, picture, skipped }) => ({ text, textAr, photoId, audioId, picture, skipped })),
        }),
      });
      setRoutine(d.routine);
      setDirty(false);
      setSavedAt(Date.now());
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function saveAndGo(path: string) {
    if (dirty && !(await save())) return;
    router.push(path);
  }

  if (error && !routine) {
    return <BloomError message={error} lang={lang} />;
  }
  if (!routine) {
    return <main className="max-w-3xl mx-auto px-4 py-16 text-center text-slate-500">{L.loading}</main>;
  }

  const input =
    "mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-900 dark:text-white";

  return (
    <main data-bloom dir={dirOf(lang)} lang={lang} className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/bloom" className="text-sm text-slate-600 dark:text-slate-300 underline">← {L.myRoutines}</Link>
        <LangToggle lang={lang} onChange={setLang} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{L.titleEn}</span>
          <input dir="ltr" lang="en" className={input} value={routine.title} maxLength={120} onChange={(e) => patch({ title: e.target.value })} />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{L.titleAr}</span>
          <input dir="rtl" lang="ar" className={input} value={routine.titleAr} maxLength={120} onChange={(e) => patch({ titleAr: e.target.value })} />
        </label>
        {children.length > 0 && (
          <label className="block sm:col-span-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{L.forChild}</span>
            <select
              className={input}
              value={routine.childId || ""}
              onChange={(e) => patch({ childId: e.target.value || null })}
            >
              <option value="">{L.anyChild}</option>
              {children.map((c) => (
                <option key={c.id} value={c.id}>{c.avatar} {c.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 px-4 py-3">{errorIn(error, lang)}</p>}
      <div ref={noteRef} className="mt-4 rounded-lg bg-emerald-50 dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
        <p>
          📷 🎙️ {L.uploadNote}{" "}
          <Link href="/bloom/safety" className="underline font-medium">{L.safetyLink}</Link>
        </p>
        <label className="mt-2 flex items-start gap-2">
          <input
            type="checkbox"
            checked={mediaOk}
            disabled={mediaOk}
            onChange={async (e) => {
              if (!e.target.checked) return;
              try {
                await api("/api/bloom/consent", { method: "POST" });
                setMediaOk(true);
                setError("");
              } catch (err) {
                setError((err as Error).message);
              }
            }}
            className="mt-0.5 h-5 w-5 shrink-0"
          />
          <span>{L.consentLabel}</span>
        </label>
      </div>

      {logs !== null && <RecentPractice logs={logs} L={L} lang={lang} />}

      <ol className="mt-8 space-y-4">
        {routine.steps.map((s, i) => (
          <StepCard
            key={`${i}-${s.id ?? "new"}`}
            index={i}
            total={routine.steps.length}
            step={s}
            L={L}
            lang={lang}
            templateKey={routine.templateKey}
            last={lastNoteFor(s)}
            helpCount={helpCountFor(s)}
            mediaOk={mediaOk}
            onNeedConsent={() => {
              setError(L.consentNeeded);
              noteRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            onChange={(c) => patchStep(i, c)}
            onMove={(d) => move(i, d)}
            onRemove={() => removeStep(i)}
            onSplit={() => splitStep(i)}
            onError={setError}
          />
        ))}
      </ol>

      {routine.steps.length < 20 && (
        <button type="button" onClick={addStep} className="mt-4 w-full rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 py-4 font-semibold text-slate-700 dark:text-slate-300">
          + {L.addStep}
        </button>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur">
        <div className="max-w-3xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={save} disabled={saving || !dirty} className="px-5 py-2.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold disabled:opacity-50">
            {saving ? L.saving : L.save}
          </button>
          <button type="button" onClick={() => saveAndGo(`/bloom/r/${id}/practice`)} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">
            {L.practice}
          </button>
          <button type="button" onClick={() => saveAndGo(`/bloom/r/${id}/print`)} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700">
            {L.print}
          </button>
          <button type="button" onClick={() => saveAndGo(`/bloom/r/${id}/summary`)} className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700">
            {L.summary}
          </button>
          <span className="text-sm text-slate-500" role="status">{!dirty && savedAt ? L.saved : ""}</span>
        </div>
      </div>
    </main>
  );
}

function StepCard({
  index, total, step, L, lang, templateKey, last, helpCount, mediaOk, onNeedConsent, onChange, onMove, onRemove, onSplit, onError,
}: {
  last: { support: Support; date: string } | null;
  helpCount: number;
  mediaOk: boolean;
  onNeedConsent: () => void;
  index: number;
  total: number;
  step: BloomStep;
  L: Dict;
  lang: BloomLang;
  templateKey: string | null;
  onChange: (c: Partial<BloomStep>) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
  onSplit: () => void;
  onError: (m: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [picking, setPicking] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop();
  }, []);

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const blob = await compressPhoto(file);
      const id = await uploadMedia("photo", blob);
      onChange({ photoId: id });
    } catch (e) {
      onError((e as Error).message || L.uploadError);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = pickAudioType();
      const rec = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setRecording(false);
        if (timerRef.current) clearTimeout(timerRef.current);
        const blob = new Blob(chunks, { type: (rec.mimeType || type || "audio/webm").split(";")[0] });
        if (!blob.size) return;
        setUploading(true);
        try {
          const id = await uploadMedia("audio", blob);
          onChange({ audioId: id });
        } catch (e) {
          onError((e as Error).message || L.uploadError);
        } finally {
          setUploading(false);
        }
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
      timerRef.current = setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, MAX_RECORD_MS);
    } catch {
      onError(L.micError);
    }
  }

  function stopRecording() {
    if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop();
  }

  const small =
    "min-h-[44px] md:min-h-[36px] px-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40";

  return (
    <li className={`rounded-2xl border p-4 bg-white dark:bg-slate-900 ${step.skipped ? "border-dashed border-slate-300 dark:border-slate-700 opacity-60" : "border-slate-200 dark:border-slate-800"}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-slate-900 dark:text-white">
          {index + 1}. {step.skipped ? <span className="text-sm font-normal text-slate-500">({L.skipped})</span> : null}
          {last && (
            <span className="ms-2 inline-block rounded-full bg-sky-50 dark:bg-sky-950 px-2 py-0.5 text-xs font-normal text-sky-800 dark:text-sky-200">
              {L.lastTime}: {L.support[last.support]} · {shortDate(last.date, lang)}
            </span>
          )}
          {helpCount >= 3 && (
            <span className="ms-2 inline-block rounded-full bg-amber-50 dark:bg-amber-950 px-2 py-0.5 text-xs font-normal text-amber-900 dark:text-amber-200">
              {L.needsHelpOften}
            </span>
          )}
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            className={`${small} ${helpCount >= 3 ? "border-amber-400 dark:border-amber-600" : ""}`}
            onClick={onSplit}
            disabled={total >= 20}
            title={L.splitHint}
            aria-label={L.splitHint}
          >
            ✂️ {L.splitStep}
          </button>
          <button type="button" className={small} onClick={() => onMove(-1)} disabled={index === 0} aria-label={L.moveUp}>↑</button>
          <button type="button" className={small} onClick={() => onMove(1)} disabled={index === total - 1} aria-label={L.moveDown}>↓</button>
        </div>
      </div>

      <div className="mt-3 flex flex-col sm:flex-row gap-4">
        <div className="w-full sm:w-40 shrink-0">
          <div className="aspect-square rounded-xl bg-white dark:bg-slate-100 overflow-hidden flex items-center justify-center border border-slate-200">
            <StepVisual step={step} templateKey={null} number={index + 1} numberClass="text-5xl font-bold text-slate-300" />
          </div>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
          <div className="mt-2 flex flex-wrap gap-1">
            <button type="button" className={small} disabled={uploading} onClick={() => (mediaOk ? fileRef.current?.click() : onNeedConsent())}>
              {step.photoId ? L.changePhoto : L.addPhoto}
            </button>
            {step.photoId && (
              <button type="button" className={small} onClick={() => onChange({ photoId: null })}>{L.removePhoto}</button>
            )}
            <button type="button" className={small} onClick={() => setPicking(true)}>🎨 {L.choosePicture}</button>
            {step.picture && !step.photoId && (
              <button type="button" className={small} onClick={() => onChange({ picture: null })}>{L.removePicture}</button>
            )}
          </div>
          {step.photoId && step.picture && <p className="mt-1 text-xs text-slate-500">{L.photoFirst}</p>}
          {picking && (
            <PicturePicker
              lang={lang}
              title={L.pictureTitle}
              closeLabel={L.close}
              current={step.picture}
              onPick={(key) => { onChange({ picture: key }); setPicking(false); }}
              onClose={() => setPicking(false)}
            />
          )}
        </div>

        <div className="flex-1 space-y-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{L.stepEn}</span>
            <input
              dir="ltr" lang="en" maxLength={160}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
              value={step.text}
              onChange={(e) => onChange({ text: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{L.stepAr}</span>
            <input
              dir="rtl" lang="ar" maxLength={160}
              className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
              value={step.textAr}
              onChange={(e) => onChange({ textAr: e.target.value })}
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {recording ? (
              <>
                <button type="button" className="px-3 py-1.5 text-sm rounded-lg bg-red-600 text-white font-semibold" onClick={stopRecording}>
                  ■ {L.stopRecording}
                </button>
                <span className="text-sm text-red-700 dark:text-red-400" role="status">{L.recording}</span>
              </>
            ) : (
              <button type="button" className={small} disabled={uploading} onClick={() => (mediaOk ? startRecording() : onNeedConsent())}>
                🎙️ {step.audioId ? L.reRecord : L.record}
              </button>
            )}
            {step.audioId && !recording && (
              <>
                <audio controls preload="none" src={mediaUrl(step.audioId)} className="h-9 max-w-[220px]" />
                <button type="button" className={small} onClick={() => onChange({ audioId: null })}>{L.removeVoice}</button>
              </>
            )}
            {uploading && <span className="text-sm text-slate-500">{L.saving}</span>}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" className={small} onClick={() => onChange({ skipped: !step.skipped })}>
              {step.skipped ? L.unskip : L.skip}
            </button>
            <button type="button" className={`${small} text-red-700 dark:text-red-400`} disabled={total <= 1} onClick={onRemove}>
              {L.removeStep}
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

function shortDate(iso: string, lang: BloomLang) {
  try {
    return new Date(iso).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB", { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

/** The last few practice sessions: what helped, so the parent can adapt the routine. */
function RecentPractice({ logs, L, lang }: { logs: PracticeLog[]; L: Dict; lang: BloomLang }) {
  if (!logs.length) {
    return <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">{L.noPractice}</p>;
  }
  return (
    <section className="mt-6 rounded-2xl border border-sky-100 dark:border-slate-800 bg-sky-50/60 dark:bg-slate-900 p-4" aria-labelledby="bloom-recent">
      <h2 id="bloom-recent" className="font-semibold text-slate-900 dark:text-white">{L.recentPractice}</h2>
      <ul className="mt-3 space-y-3">
        {logs.slice(0, 5).map((log) => {
          const counts = new Map<Support, number>();
          log.entries.forEach((e) => counts.set(e.support, (counts.get(e.support) || 0) + 1));
          return (
            <li key={log.id} className="text-sm text-slate-700 dark:text-slate-300">
              <span className="font-medium">{shortDate(log.createdAt, lang)}</span>
              {Array.from(counts.entries()).map(([sup, n]) => (
                <span key={sup} className="ms-2 inline-block rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-xs">
                  {L.support[sup]} × {n}
                </span>
              ))}
              {log.note && <p className="mt-1 text-slate-600 dark:text-slate-400">“{log.note}”</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
