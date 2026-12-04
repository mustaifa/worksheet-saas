"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { dirOf, errorIn, t, type BloomLang } from "@/lib/bloom/i18n";
import { SUPPORT_LEVELS, type Support } from "@/lib/bloom/practice";
import { api, mediaUrl, stepIn, titleIn, useBloomLang, type BloomRoutine } from "./client";
import StepVisual from "./StepVisual";
import BloomError from "./BloomError";

/**
 * Child practice mode: one large picture and one instruction per screen.
 * No timers, scores, sounds or animations. Pause and skip are always allowed.
 * At the end the parent may note what helped (optional, never a score).
 * With `sample`, it runs a ready-made routine without an account and saves nothing.
 */
export default function PracticeMode({ id, sample }: { id: string; sample?: BloomRoutine }) {
  const [uiLang] = useBloomLang();
  const [lang, setLang] = useState<BloomLang | null>(null);
  const [routine, setRoutine] = useState<BloomRoutine | null>(sample ?? null);
  const [error, setError] = useState("");
  const [i, setI] = useState(0);
  const [finished, setFinished] = useState(false);
  const [paused, setPaused] = useState(false);
  const [skippedAt, setSkippedAt] = useState<Set<number>>(new Set());
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (sample) return;
    api<{ routine: BloomRoutine }>(`/api/bloom/routines/${id}`)
      .then((d) => setRoutine(d.routine))
      .catch((e) => setError((e as Error).message));
  }, [id, sample]);

  const activeLang: BloomLang =
    lang ?? (routine?.child?.language === "ar" || routine?.child?.language === "en" ? (routine.child.language as BloomLang) : uiLang);
  const L = t(activeLang);
  const steps = (routine?.steps || []).filter((s) => !s.skipped);
  const step = steps[i];
  const exitHref = sample ? "/bloom" : `/bloom/r/${id}`;

  // Stop any playing clip when the step changes or practice pauses.
  useEffect(() => {
    audioRef.current?.pause();
  }, [i, finished, paused]);

  function go(d: -1 | 1) {
    if (d === 1 && i >= steps.length - 1) { setFinished(true); return; }
    setI((x) => Math.max(0, Math.min(steps.length - 1, x + d)));
  }

  function skip() {
    setSkippedAt((prev) => new Set(prev).add(i));
    go(1);
  }

  function restart() {
    setI(0);
    setFinished(false);
    setSkippedAt(new Set());
  }

  function play() {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = 0;
    a.play().catch(() => { /* playback blocked: the button can be tapped again */ });
  }

  const shell = "min-h-[100dvh] flex flex-col bg-amber-50 dark:bg-slate-950 text-slate-900 dark:text-white";
  const bigBtn = "flex-1 min-h-[64px] rounded-2xl text-xl font-bold";
  const softBtn = "min-h-[48px] px-4 rounded-xl bg-white/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-base font-semibold";

  if (error) return <BloomError message={error} lang={activeLang} className={shell} />;
  if (!routine) {
    return <main className={`${shell} items-center justify-center`}><p>{L.loading}</p></main>;
  }

  return (
    <main data-bloom data-bloom-page dir={dirOf(activeLang)} lang={activeLang} className={shell}>
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <Link href={exitHref} className="min-h-[44px] px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800 text-base font-semibold inline-flex items-center">
          ✕ {L.exit}
        </Link>
        <h1 className="text-base font-semibold truncate">{titleIn(routine, activeLang)}</h1>
        <button
          type="button"
          onClick={() => setLang(activeLang === "ar" ? "en" : "ar")}
          className="min-h-[44px] px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800 text-base"
          aria-label={activeLang === "ar" ? "English" : "العربية"}
        >
          {activeLang === "ar" ? "English" : "العربية"}
        </button>
      </header>

      {sample && (
        <p className="mx-4 rounded-xl bg-white/80 dark:bg-slate-800 px-4 py-2 text-sm text-center">
          {L.tryBanner}{" "}
          <Link href="/signup?callbackUrl=/bloom" className="underline font-semibold">{L.ctaCreate}</Link>
        </p>
      )}

      {finished || !step ? (
        <FinishScreen
          routineId={id}
          sample={!!sample}
          steps={steps}
          skippedAt={skippedAt}
          lang={activeLang}
          onAgain={restart}
          exitHref={sample ? "/bloom" : "/bloom"}
          bigBtn={bigBtn}
        />
      ) : paused ? (
        <section className="flex-1 flex flex-col items-center justify-center gap-5 p-6 text-center" aria-live="polite">
          <p className="text-6xl" aria-hidden>🌿</p>
          <p className="text-3xl font-bold">{L.paused}</p>
          <p className="max-w-md text-lg text-slate-600 dark:text-slate-400">{L.pausedSub}</p>
          <button type="button" onClick={() => setPaused(false)} className="min-h-[64px] px-10 rounded-2xl text-xl font-bold bg-emerald-600 text-white" autoFocus>
            {L.resume}
          </button>
        </section>
      ) : (
        <>
          <p className="px-4 pt-2 text-center text-base text-slate-600 dark:text-slate-400" aria-live="polite">
            {L.stepOf(i + 1, steps.length)}
          </p>
          <section className="flex-1 flex flex-col items-center justify-center gap-4 px-4 py-2">
            <div
              className="w-full aspect-square rounded-3xl bg-white overflow-hidden flex items-center justify-center shadow-sm"
              style={{ maxWidth: "min(28rem, 40vh)" }}
            >
              <StepVisual
                step={step}
                templateKey={routine.templateKey}
                number={i + 1}
                alt={stepIn(step, activeLang)}
                pictureClass="w-4/5 h-4/5 object-contain"
                numberClass="text-8xl font-bold text-slate-300 dark:text-slate-600"
              />
            </div>
            <p className="text-2xl sm:text-4xl font-bold text-center leading-snug max-w-xl">{stepIn(step, activeLang)}</p>
            {step.audioId && !sample && (
              <>
                <audio ref={audioRef} src={mediaUrl(step.audioId)} preload="auto" />
                <button type="button" onClick={play} className="px-6 py-3 rounded-2xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 text-xl font-semibold">
                  🔊 {L.hearIt}
                </button>
              </>
            )}
          </section>
          <div className="flex justify-center gap-3 px-4">
            <button type="button" onClick={() => setPaused(true)} className={softBtn}>⏸ {L.pause}</button>
            <button type="button" onClick={skip} className={softBtn}>⤼ {L.skipStep}</button>
          </div>
          <nav className="flex gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="button" onClick={() => go(-1)} disabled={i === 0} className={`${bigBtn} bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 disabled:opacity-40`}>
              {L.back}
            </button>
            <button type="button" onClick={() => go(1)} className={`${bigBtn} bg-emerald-600 text-white`}>
              {i >= steps.length - 1 ? L.done : L.next}
            </button>
          </nav>
        </>
      )}
    </main>
  );
}

function FinishScreen({
  routineId, sample, steps, skippedAt, lang, onAgain, exitHref, bigBtn,
}: {
  routineId: string;
  sample: boolean;
  steps: BloomRoutine["steps"];
  skippedAt: Set<number>;
  lang: BloomLang;
  onAgain: () => void;
  exitHref: string;
  bigBtn: string;
}) {
  const L = t(lang);
  const [picks, setPicks] = useState<Record<number, Support>>(() => {
    const init: Record<number, Support> = {};
    skippedAt.forEach((idx) => { init[idx] = "not_practised"; });
    return init;
  });
  const [note, setNote] = useState("");
  const [state, setState] = useState<"open" | "saving" | "saved" | "closed">("open");
  const [error, setError] = useState("");

  async function save() {
    setState("saving");
    setError("");
    try {
      await api(`/api/bloom/routines/${routineId}/practice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entries: Object.entries(picks).map(([idx, support]) => ({
            position: Number(idx),
            text: steps[Number(idx)]?.text || steps[Number(idx)]?.textAr || "",
            support,
          })),
          note,
        }),
      });
      setState("saved");
    } catch (e) {
      setError((e as Error).message);
      setState("open");
    }
  }

  const canSave = Object.keys(picks).length > 0 || note.trim().length > 0;

  return (
    <section className="flex-1 flex flex-col items-center gap-6 p-6 text-center overflow-y-auto">
      <p className="text-7xl mt-4" aria-hidden>⭐</p>
      <p className="text-3xl font-bold">{L.wellDone}</p>

      {sample && (
        <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900 p-5">
          <h2 className="text-xl font-bold">{L.sampleEndTitle}</h2>
          <p className="mt-1 text-slate-600 dark:text-slate-400">{L.sampleEndBody}</p>
          <Link href="/signup?callbackUrl=/bloom" className="mt-4 inline-flex min-h-[48px] items-center px-5 rounded-xl bg-emerald-600 text-white font-semibold">
            {L.ctaCreate}
          </Link>
        </div>
      )}

      {!sample && state !== "closed" && (
        <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4 text-start">
          {state === "saved" ? (
            <p role="status" className="text-emerald-700 dark:text-emerald-400 font-semibold">{L.notesSaved}</p>
          ) : (
            <>
              <h2 className="text-lg font-bold">{L.howTitle2}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{L.howSub2}</p>
              <ol className="mt-4 space-y-4">
                {steps.map((s, idx) => (
                  <li key={idx}>
                    <p className="font-semibold">{idx + 1}. {stepIn(s, lang)}</p>
                    <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={stepIn(s, lang)}>
                      {SUPPORT_LEVELS.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          role="radio"
                          aria-checked={picks[idx] === lvl}
                          onClick={() => setPicks((p) => {
                            const next = { ...p };
                            if (next[idx] === lvl) delete next[idx]; else next[idx] = lvl;
                            return next;
                          })}
                          className={`min-h-[44px] px-3 rounded-xl border text-sm ${
                            picks[idx] === lvl
                              ? "bg-sky-100 border-sky-500 text-sky-900 dark:bg-sky-900 dark:text-white"
                              : "bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600"
                          }`}
                        >
                          {L.support[lvl]}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
              <label className="block mt-4">
                <span className="sr-only">{L.notePlaceholder}</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value.slice(0, 300))}
                  rows={2}
                  placeholder={L.notePlaceholder}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2"
                />
              </label>
              {error && <p role="alert" className="mt-2 text-red-700 dark:text-red-400">{errorIn(error, lang)}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={!canSave || state === "saving"} onClick={save} className="min-h-[44px] px-5 rounded-xl bg-emerald-600 text-white font-semibold disabled:opacity-50">
                  {state === "saving" ? L.saving : L.saveNotes}
                </button>
                <button type="button" onClick={() => setState("closed")} className="min-h-[44px] px-5 rounded-xl border border-slate-300 dark:border-slate-600 font-semibold">
                  {L.notNow}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex w-full max-w-md gap-3">
        <button type="button" className={`${bigBtn} bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600`} onClick={onAgain}>
          {L.again}
        </button>
        <Link href={exitHref} className={`${bigBtn} bg-emerald-600 text-white flex items-center justify-center`}>
          {L.exit}
        </Link>
      </div>
    </section>
  );
}
