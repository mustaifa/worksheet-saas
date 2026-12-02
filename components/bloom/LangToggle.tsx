"use client";
import type { BloomLang } from "@/lib/bloom/i18n";

export default function LangToggle({ lang, onChange }: { lang: BloomLang; onChange: (l: BloomLang) => void }) {
  const btn = (l: BloomLang, label: string) => (
    <button
      type="button"
      onClick={() => onChange(l)}
      aria-pressed={lang === l}
      lang={l}
      className={`px-3 py-1.5 text-sm font-medium rounded-md ${
        lang === l
          ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
          : "text-slate-600 dark:text-slate-300"
      }`}
    >
      {label}
    </button>
  );
  return (
    <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1" role="group" aria-label="Language / اللغة">
      {btn("en", "English")}
      {btn("ar", "العربية")}
    </div>
  );
}
