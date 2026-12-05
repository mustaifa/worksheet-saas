"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { t, type BloomLang } from "@/lib/bloom/i18n";

type Feature = { key: string; path: string };

const LABEL: Record<string, "navScreening" | "navPassport" | "navTracker" | "navGrowth" | "navGuidance" | "navExperts"> = {
  screening: "navScreening",
  passport: "navPassport",
  tracker: "navTracker",
  growth: "navGrowth",
  guidance: "navGuidance",
  experts: "navExperts",
};

/**
 * Second header row with the Bloom tools this account may use.
 * It lists only what /api/bloom/features allows, so hidden features never show a link.
 */
export default function BloomToolsBar({ lang }: { lang: BloomLang }) {
  const L = t(lang);
  const path = usePathname() || "";
  const [features, setFeatures] = useState<Feature[]>([]);

  useEffect(() => {
    let live = true;
    fetch("/api/bloom/features")
      .then((r) => (r.ok ? r.json() : { features: [] }))
      .then((d) => live && setFeatures(d.features || []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (!features.length) return null;
  const item = (href: string, label: string) => {
    const on = href === "/bloom" ? path === "/bloom" || path.startsWith("/bloom/r/") : path === href || path.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        aria-current={on ? "page" : undefined}
        className={`shrink-0 px-3 py-1.5 rounded-full text-sm ${on ? "bg-emerald-600 text-white" : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <nav aria-label="Bloom tools" className="border-t border-emerald-50 dark:border-slate-800">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2 flex gap-1 overflow-x-auto">
        {item("/bloom", L.navRoutines)}
        {features.map((f) => item(f.path, L[LABEL[f.key]] || f.key))}
      </div>
    </nav>
  );
}
