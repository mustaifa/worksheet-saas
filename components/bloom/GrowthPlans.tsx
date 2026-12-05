"use client";
import { useCallback, useEffect, useState } from "react";
import { dirOf, type BloomLang } from "@/lib/bloom/i18n";
import { activity, FOCUS_AREAS, FOCUS_LABEL, type Focus } from "@/lib/bloom/activities";
import { addDays, localToday, weekStart } from "@/lib/bloom/day";
import { api, useBloomLang } from "./client";
import ChildPicker, { useChildren } from "./ChildPicker";

type Item = { activity: string; done: boolean[]; note: string };
type Plan = { weekStart: string; focus: Focus[]; items: Item[] } | null;

const COPY = {
  en: {
    title: "Growth Plans",
    lead: "A simple weekly plan of short home activities, chosen from the areas you want to work on.",
    notTherapy: "These are everyday home activities, not therapy. They never replace a programme from your child's therapist; if you have one, follow it first.",
    child: "Child", noChildren: "Add a child profile first. Use a made-up name while Bloom is in preview.", addChild: "Add a child in My Family",
    week: "Week of", prev: "Previous week", next: "Next week",
    chooseFocus: "Choose up to 3 focus areas", build: "Build this week's plan", rebuild: "Rebuild plan",
    objective: "Aim", ages: (a: number, b: number) => `Ages ${a}–${b}`, minutes: (m: number) => `${m} min`,
    difficulty: ["Easy", "Medium", "Harder"], materials: "You need", steps: "How", tip: "Tip", record: "Note down",
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], progress: "Progress note", save: "Save", saved: "Saved",
    empty: "No plan for this week yet.",
  },
  ar: {
    title: "خطط النمو",
    lead: "خطة أسبوعية بسيطة من أنشطة منزلية قصيرة، تُختار من المجالات التي تريد العمل عليها.",
    notTherapy: "هذه أنشطة منزلية يومية وليست علاجًا، ولا تحلّ محل برنامج معالج طفلك. إن كان لديك برنامج فاتبعه أولًا.",
    child: "الطفل", noChildren: "أضف ملفًا لطفلك أولًا. استخدم اسمًا افتراضيًا ما دام بلوم في مرحلة المعاينة.", addChild: "أضف طفلًا من صفحة عائلتي",
    week: "أسبوع", prev: "الأسبوع السابق", next: "الأسبوع التالي",
    chooseFocus: "اختر حتى 3 مجالات", build: "إنشاء خطة هذا الأسبوع", rebuild: "إعادة إنشاء الخطة",
    objective: "الهدف", ages: (a: number, b: number) => `الأعمار ${a}–${b}`, minutes: (m: number) => `${m} دقيقة`,
    difficulty: ["سهل", "متوسط", "أصعب"], materials: "تحتاج إلى", steps: "الطريقة", tip: "نصيحة", record: "سجّل",
    days: ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"], progress: "ملاحظة التقدّم", save: "حفظ", saved: "تم الحفظ",
    empty: "لا توجد خطة لهذا الأسبوع بعد.",
  },
} satisfies Record<BloomLang, unknown>;

export default function GrowthPlans() {
  const [lang] = useBloomLang();
  const C = COPY[lang];
  const { children, childId, setChildId } = useChildren();
  const [week, setWeek] = useState("");
  const [plan, setPlan] = useState<Plan>(null);
  const [focus, setFocus] = useState<Focus[]>([]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  useEffect(() => setWeek(weekStart(localToday())), []);

  const load = useCallback(async () => {
    if (!childId || !week) return;
    try {
      const d = await api<{ plan: Plan }>(`/api/bloom/growth?childId=${childId}&week=${week}`);
      setPlan(d.plan);
      setFocus(d.plan?.focus || []);
      setStatus("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [childId, week]);
  useEffect(() => { load(); }, [load]);

  async function build() {
    setError("");
    try {
      const d = await api<{ plan: Plan }>("/api/bloom/growth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ childId, week, focus }) });
      setPlan(d.plan);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function saveItems(items: Item[]) {
    if (!plan) return;
    setPlan({ ...plan, items });
    try {
      await api("/api/bloom/growth", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ childId, week, items }) });
      setStatus(C.saved);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const toggleFocus = (f: Focus) => setFocus(focus.includes(f) ? focus.filter((x) => x !== f) : focus.length < 3 ? [...focus, f] : focus);

  return (
    <div dir={dirOf(lang)} lang={lang}>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{C.title}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300 max-w-2xl">{C.lead}</p>
      <p className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-sm text-slate-800 dark:text-slate-200">{C.notTherapy}</p>
      <div className="mt-5"><ChildPicker children={children} childId={childId} onChange={setChildId} label={C.child} emptyText={C.noChildren} addText={C.addChild} /></div>
      {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}

      {childId && week && (
        <>
          <div className="mt-6 flex items-center gap-3">
            <button aria-label={C.prev} onClick={() => setWeek(addDays(week, -7))} className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700">{lang === "ar" ? "→" : "←"}</button>
            <p className="font-medium">{C.week} {new Date(`${week}T12:00:00`).toLocaleDateString(lang === "ar" ? "ar-SA" : "en-GB")}</p>
            <button aria-label={C.next} onClick={() => setWeek(addDays(week, 7))} className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700">{lang === "ar" ? "←" : "→"}</button>
          </div>

          <fieldset className="mt-5">
            <legend className="text-sm font-medium">{C.chooseFocus}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {FOCUS_AREAS.map((f) => (
                <button key={f} type="button" aria-pressed={focus.includes(f)} onClick={() => toggleFocus(f)}
                  className={`px-3 py-1.5 rounded-full border text-sm ${focus.includes(f) ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 dark:border-slate-700"}`}>
                  {FOCUS_LABEL[f][lang]}
                </button>
              ))}
            </div>
            <button onClick={build} disabled={!focus.length} className="mt-3 px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold disabled:opacity-50">{plan ? C.rebuild : C.build}</button>
          </fieldset>

          {!plan && <p className="mt-6 text-slate-500">{C.empty}</p>}
          {plan && (
            <ul className="mt-6 space-y-5">
              {plan.items.map((it, idx) => {
                const a = activity(it.activity);
                if (!a) return null;
                const update = (patch: Partial<Item>) => saveItems(plan.items.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
                return (
                  <li key={it.activity} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-lg font-semibold">{a.title[lang]}</h2>
                      <p className="text-sm text-slate-500">{FOCUS_LABEL[a.focus][lang]} · {C.ages(a.ages[0], a.ages[1])} · {C.minutes(a.minutes)} · {C.difficulty[a.difficulty - 1]}</p>
                    </div>
                    <p className="mt-1 text-sm"><strong>{C.objective}:</strong> {a.objective[lang]}</p>
                    <p className="mt-1 text-sm"><strong>{C.materials}:</strong> {a.materials[lang].join(", ")}</p>
                    <ol className="mt-2 list-decimal ps-5 text-sm space-y-1">{a.steps[lang].map((s) => <li key={s}>{s}</li>)}</ol>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400"><strong>{C.tip}:</strong> {a.guidance[lang]}</p>
                    <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label={a.title[lang]}>
                      {C.days.map((d, i) => (
                        <button key={d} aria-pressed={it.done[i]} onClick={() => update({ done: it.done.map((v, j) => (j === i ? !v : v)) })}
                          className={`w-12 py-1 rounded-lg border text-xs ${it.done[i] ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 dark:border-slate-700"}`}>{d}</button>
                      ))}
                    </div>
                    <label className="mt-3 block text-sm">{C.progress} <span className="text-slate-500">({C.record}: {a.record[lang]})</span>
                      <input defaultValue={it.note} maxLength={400} onBlur={(e) => e.target.value !== it.note && update({ note: e.target.value })} className="mt-1 w-full border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-lg px-3 py-2" />
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
          {status && <p role="status" className="mt-3 text-sm text-emerald-700">{status}</p>}
        </>
      )}
    </div>
  );
}
