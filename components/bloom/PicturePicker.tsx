"use client";
import { useEffect } from "react";
import { BLOOM_PICTURES, pictureUrl } from "@/lib/bloom/pictures";
import type { BloomLang } from "@/lib/bloom/i18n";

export default function PicturePicker({
  lang, title, closeLabel, current, onPick, onClose,
}: {
  lang: BloomLang;
  title: string;
  closeLabel: string;
  current: string | null;
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="w-full sm:max-w-2xl max-h-[85vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-slate-900 p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="font-bold text-lg text-slate-900 dark:text-white">{title}</h2>
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm">{closeLabel}</button>
        </div>
        <ul className="grid grid-cols-4 sm:grid-cols-6 gap-2">
          {BLOOM_PICTURES.map((p) => (
            <li key={p.key}>
              <button
                type="button"
                onClick={() => onPick(p.key)}
                aria-pressed={current === p.key}
                className={`w-full rounded-xl border-2 p-2 flex flex-col items-center gap-1 bg-white ${current === p.key ? "border-emerald-500" : "border-slate-200 dark:border-slate-700"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pictureUrl(p.key)} alt="" className="w-12 h-12" />
                <span className="text-[11px] leading-tight text-slate-700 text-center" lang={lang}>{p[lang]}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
