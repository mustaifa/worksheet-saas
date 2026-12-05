"use client";
import { useEffect, useMemo, useState } from "react";
import { dirOf, type BloomLang } from "@/lib/bloom/i18n";
import { api, useBloomLang } from "./client";

type Expert = { id: string; name: string; role: string; city: string; country: string; languages: string[]; bio: string; contactUrl: string; verified: boolean };

const COPY = {
  en: {
    title: "Expert Support",
    lead: "Find child development professionals. Contact them directly; Bloom does not book appointments yet.",
    note: "\"Verified\" means Bloom has checked this professional's registration. Profiles without the badge have not been checked; please confirm qualifications yourself before booking.",
    all: "All", verified: "Verified by Bloom", notVerified: "Not verified", contact: "Contact", none: "No professionals listed yet.",
    roles: { psychologist: "Child psychologist", psychiatrist: "Child psychiatrist", speech: "Speech and language therapist", occupational: "Occupational therapist", special_education: "Special education", behavioural: "Behavioural therapist" } as Record<string, string>,
    langs: { en: "English", ar: "Arabic" } as Record<string, string>,
    soon: "Coming later: appointment requests, secure referrals and sharing your Development Passport with a professional, always with your consent.",
  },
  ar: {
    title: "دعم المختصين",
    lead: "اعثر على مختصين في نمو الطفل وتواصل معهم مباشرة. لا يحجز بلوم المواعيد بعد.",
    note: "تعني علامة \"موثّق\" أن بلوم تحقّق من تسجيل هذا المختص. الملفات التي لا تحمل العلامة لم يُتحقّق منها، فتأكد من المؤهلات بنفسك قبل الحجز.",
    all: "الكل", verified: "موثّق من بلوم", notVerified: "غير موثّق", contact: "تواصل", none: "لا يوجد مختصون مدرجون بعد.",
    roles: { psychologist: "أخصائي نفسي للأطفال", psychiatrist: "طبيب نفسي للأطفال", speech: "أخصائي نطق ولغة", occupational: "أخصائي علاج وظيفي", special_education: "تربية خاصة", behavioural: "أخصائي علاج سلوكي" } as Record<string, string>,
    langs: { en: "الإنجليزية", ar: "العربية" } as Record<string, string>,
    soon: "لاحقًا: طلب المواعيد والإحالات الآمنة ومشاركة جواز النمو مع المختص، دائمًا بموافقتك.",
  },
} satisfies Record<BloomLang, unknown>;

export default function ExpertDirectory() {
  const [lang] = useBloomLang();
  const C = COPY[lang];
  const [experts, setExperts] = useState<Expert[] | null>(null);
  const [role, setRole] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ experts: Expert[] }>("/api/bloom/experts").then((d) => setExperts(d.experts)).catch((e) => setError((e as Error).message));
  }, []);
  const shown = useMemo(() => (experts || []).filter((e) => !role || e.role === role), [experts, role]);

  return (
    <div dir={dirOf(lang)} lang={lang}>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{C.title}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300 max-w-2xl">{C.lead}</p>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">{C.note}</p>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        {["", ...Object.keys(C.roles)].map((r) => (
          <button key={r || "all"} aria-pressed={role === r} onClick={() => setRole(r)} className={`px-3 py-1.5 rounded-full border text-sm ${role === r ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 dark:border-slate-700"}`}>
            {r ? C.roles[r] : C.all}
          </button>
        ))}
      </div>
      {experts && shown.length === 0 && <p className="mt-6 text-slate-500">{C.none}</p>}
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {shown.map((e) => (
          <li key={e.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-white">{e.name}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{C.roles[e.role] || e.role}{e.city ? ` · ${e.city}` : ""}</p>
              </div>
              <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full ${e.verified ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>{e.verified ? C.verified : C.notVerified}</span>
            </div>
            {e.bio && <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{e.bio}</p>}
            {e.languages.length > 0 && <p className="mt-2 text-xs text-slate-500">{e.languages.map((l) => C.langs[l] || l).join(" · ")}</p>}
            {e.contactUrl && <a href={e.contactUrl} target="_blank" rel="noopener noreferrer" className="inline-block mt-3 text-sm text-emerald-700 dark:text-emerald-300 underline">{C.contact}</a>}
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-slate-500">{C.soon}</p>
    </div>
  );
}
