"use client";
import Link from "next/link";
import { dirOf, errorIn, t, type BloomLang } from "@/lib/bloom/i18n";

/** Friendly error screen: the message, Try again (reload) and a way back. */
export default function BloomError({ message, lang, className = "" }: { message: string; lang: BloomLang; className?: string }) {
  const L = t(lang);
  return (
    <main data-bloom dir={dirOf(lang)} lang={lang} className={`max-w-xl mx-auto px-4 py-16 text-center ${className}`}>
      <p role="alert" className="text-lg text-slate-700 dark:text-slate-300">{errorIn(message, lang)}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">
          {L.tryAgain}
        </button>
        <Link href="/bloom" className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold inline-flex items-center">
          {L.back}
        </Link>
      </div>
    </main>
  );
}
