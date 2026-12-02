"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { dirOf, t } from "@/lib/bloom/i18n";
import { api, mediaUrl, titleIn, useBloomLang, type BloomRoutine } from "./client";

type Show = "en" | "ar" | "both";

/**
 * Printable picture strip. Uses the browser's own print / Save as PDF, which
 * shapes Arabic correctly and fits both A4 and US Letter.
 */
export default function PrintView({ id }: { id: string }) {
  const [lang] = useBloomLang();
  const L = t(lang);
  const [routine, setRoutine] = useState<BloomRoutine | null>(null);
  const [error, setError] = useState("");
  const [show, setShow] = useState<Show>("both");
  const [cols, setCols] = useState<2 | 3>(2);

  useEffect(() => {
    api<{ routine: BloomRoutine }>(`/api/bloom/routines/${id}`)
      .then((d) => setRoutine(d.routine))
      .catch((e) => setError((e as Error).message));
  }, [id]);

  if (error) return <main className="p-8 text-center">{error}</main>;
  if (!routine) return <main className="p-8 text-center text-slate-500">{L.loading}</main>;

  const steps = routine.steps.filter((s) => !s.skipped);
  const titleLang = show === "both" ? lang : show;
  const opt = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-sm border ${active ? "bg-slate-900 text-white border-slate-900" : "border-slate-300"}`;

  return (
    <main dir={dirOf(lang)} lang={lang} className="bloom-print max-w-4xl mx-auto px-4 py-6 bg-white text-slate-900">
      <style>{`
        @media print {
          @page { margin: 12mm; }
          .no-print { display: none !important; }
          .bloom-print { max-width: none; padding: 0; }
          .bloom-card { break-inside: avoid; }
          html, body { background: #fff !important; }
        }
      `}</style>

      <div className="no-print flex flex-wrap items-center gap-2 mb-6">
        <Link href={`/bloom/r/${id}`} className="text-sm underline me-2">← {L.edit}</Link>
        <button type="button" className={opt(show === "en")} onClick={() => setShow("en")}>English</button>
        <button type="button" className={opt(show === "ar")} onClick={() => setShow("ar")}>العربية</button>
        <button type="button" className={opt(show === "both")} onClick={() => setShow("both")}>English + العربية</button>
        <span className="mx-1" />
        <button type="button" className={opt(cols === 2)} onClick={() => setCols(2)}>2 ×</button>
        <button type="button" className={opt(cols === 3)} onClick={() => setCols(3)}>3 ×</button>
        <button type="button" onClick={() => window.print()} className="ms-auto px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold">
          🖨️ {L.print}
        </button>
        <p className="w-full text-xs text-slate-500">{L.printHint}</p>
      </div>

      <h1 className="text-2xl font-bold text-center" dir={dirOf(titleLang)} lang={titleLang}>
        {show === "both" && routine.title && routine.titleAr
          ? `${routine.title} · ${routine.titleAr}`
          : titleIn(routine, titleLang)}
      </h1>

      <ol className={`mt-6 grid gap-4 ${cols === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {steps.map((s, i) => (
          <li key={s.id ?? i} className="bloom-card rounded-2xl border-2 border-slate-300 p-3 flex flex-col">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold shrink-0">{i + 1}</span>
            </div>
            <div className="mt-2 aspect-square rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center">
              {s.photoId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(s.photoId)} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-5xl text-slate-300 font-bold" aria-hidden>{i + 1}</span>
              )}
            </div>
            {(show === "en" || show === "both") && s.text && (
              <p dir="ltr" lang="en" className="mt-2 text-lg font-semibold text-center">{s.text}</p>
            )}
            {(show === "ar" || show === "both") && s.textAr && (
              <p dir="rtl" lang="ar" className="mt-1 text-lg font-semibold text-center">{s.textAr}</p>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-6 text-center text-xs text-slate-400">Aethel Bloom · aethelsystems.com</p>
    </main>
  );
}
