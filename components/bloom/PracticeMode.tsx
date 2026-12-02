"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { dirOf, t, type BloomLang } from "@/lib/bloom/i18n";
import { api, mediaUrl, stepIn, titleIn, useBloomLang, type BloomRoutine } from "./client";

/**
 * Child practice mode: one large photo and one instruction per screen.
 * No timers, scores, sounds or animations; nothing else on the page.
 */
export default function PracticeMode({ id }: { id: string }) {
  const [uiLang] = useBloomLang();
  const [lang, setLang] = useState<BloomLang | null>(null);
  const [routine, setRoutine] = useState<BloomRoutine | null>(null);
  const [error, setError] = useState("");
  const [i, setI] = useState(0);
  const [finished, setFinished] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    api<{ routine: BloomRoutine }>(`/api/bloom/routines/${id}`)
      .then((d) => setRoutine(d.routine))
      .catch((e) => setError((e as Error).message));
  }, [id]);

  const activeLang: BloomLang =
    lang ?? (routine?.child?.language === "ar" || routine?.child?.language === "en" ? (routine.child.language as BloomLang) : uiLang);
  const L = t(activeLang);
  const steps = (routine?.steps || []).filter((s) => !s.skipped);
  const step = steps[i];

  // Stop any playing clip when the step changes.
  useEffect(() => {
    audioRef.current?.pause();
  }, [i, finished]);

  function go(d: -1 | 1) {
    if (d === 1 && i >= steps.length - 1) { setFinished(true); return; }
    setI((x) => Math.max(0, Math.min(steps.length - 1, x + d)));
  }

  function play() {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = 0;
    a.play().catch(() => { /* playback blocked: the button can be tapped again */ });
  }

  const shell = "min-h-[100dvh] flex flex-col bg-amber-50 dark:bg-slate-950 text-slate-900 dark:text-white";
  const bigBtn = "flex-1 min-h-[64px] rounded-2xl text-xl font-bold";

  if (error) {
    return <main className={`${shell} items-center justify-center p-6 text-center`}><p>{error}</p><Link href="/bloom" className="mt-4 underline">{L.exit}</Link></main>;
  }
  if (!routine) {
    return <main className={`${shell} items-center justify-center`}><p>{L.loading}</p></main>;
  }

  return (
    <main dir={dirOf(activeLang)} lang={activeLang} className={shell}>
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <Link href={`/bloom/r/${id}`} className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800 text-base font-semibold">
          ✕ {L.exit}
        </Link>
        <p className="text-base font-semibold truncate">{titleIn(routine, activeLang)}</p>
        <button
          type="button"
          onClick={() => setLang(activeLang === "ar" ? "en" : "ar")}
          className="px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800 text-base"
          aria-label="Language / اللغة"
        >
          {activeLang === "ar" ? "EN" : "ع"}
        </button>
      </header>

      {finished || !step ? (
        <section className="flex-1 flex flex-col items-center justify-center gap-6 p-6 text-center">
          <p className="text-7xl" aria-hidden>⭐</p>
          <p className="text-3xl font-bold">{L.wellDone}</p>
          <div className="flex w-full max-w-md gap-3">
            <button type="button" className={`${bigBtn} bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600`} onClick={() => { setI(0); setFinished(false); }}>
              {L.again}
            </button>
            <Link href="/bloom" className={`${bigBtn} bg-emerald-600 text-white flex items-center justify-center`}>
              {L.exit}
            </Link>
          </div>
        </section>
      ) : (
        <>
          <p className="px-4 text-center text-base text-slate-600 dark:text-slate-400" aria-live="polite">
            {L.stepOf(i + 1, steps.length)}
          </p>
          <section className="flex-1 flex flex-col items-center justify-center gap-4 px-4 py-2">
            <div
              className="w-full aspect-square rounded-3xl bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shadow-sm"
              style={{ maxWidth: "min(28rem, 42vh)" }}
            >
              {step.photoId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(step.photoId)} alt={stepIn(step, activeLang)} className="w-full h-full object-cover" />
              ) : (
                <span className="text-8xl font-bold text-slate-300 dark:text-slate-600" aria-hidden>{i + 1}</span>
              )}
            </div>
            <p className="text-2xl sm:text-4xl font-bold text-center leading-snug max-w-xl">{stepIn(step, activeLang)}</p>
            {step.audioId && (
              <>
                <audio ref={audioRef} src={mediaUrl(step.audioId)} preload="auto" />
                <button type="button" onClick={play} className="px-6 py-3 rounded-2xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 text-xl font-semibold">
                  🔊 {L.hearIt}
                </button>
              </>
            )}
          </section>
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
