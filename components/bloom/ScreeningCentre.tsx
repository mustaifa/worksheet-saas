"use client";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { dirOf, type BloomLang } from "@/lib/bloom/i18n";
import { api, useBloomLang } from "./client";
import ScreeningDashboard from "./ScreeningDashboard";

type AreaKey = "adhd" | "anxiety" | "wellbeing" | "behaviour" | "learning" | "social_communication" | "sleep";
type Area = { key: AreaKey; title: string; body: string };
type Copy = {
  title: string;
  lead: string;
  notDiagnosisTitle: string;
  notDiagnosis: string[];
  areasTitle: string;
  areasSub: string;
  firstBadge: string;
  preparing: string;
  available: string;
  areas: Area[];
  howTitle: string;
  how: string[];
  promiseTitle: string;
  promise: string[];
  urgentTitle: string;
  urgent: string;
  signIn: string;
  backToRoutines: string;
};

// Every line here must stay true to what the code does. Change the code and this together.
// Nothing on this page states or rules out a diagnosis.
const COPY: Record<BloomLang, Copy> = {
  en: {
    title: "Bloom Child Screening Centre",
    lead: "A calm, guided place to organise what you notice about your child, using recognised questionnaires, so you can have a clearer conversation with a professional.",
    notDiagnosisTitle: "Screening is not a diagnosis",
    notDiagnosis: [
      "A questionnaire can show areas worth exploring. It cannot tell you whether a child has, or does not have, any condition.",
      "Only a qualified professional, such as a paediatrician, child psychologist or psychiatrist, can assess your child.",
      "Bloom will never label your child, and will always suggest discussing results with a professional.",
    ],
    areasTitle: "Screening areas",
    areasSub: "Each questionnaire opens only after its publisher has given permission and a qualified clinician has reviewed it, including the Arabic version.",
    firstBadge: "First to open",
    preparing: "Being prepared with clinicians",
    available: "Available",
    areas: [
      { key: "adhd", title: "Attention and activity", body: "Focus, restlessness and acting before thinking, at home and at school." },
      { key: "anxiety", title: "Worries and anxiety", body: "Everyday worries, separation, social situations, school and body signs of worry." },
      { key: "wellbeing", title: "Emotional wellbeing", body: "Mood, confidence and how your child copes day to day." },
      { key: "behaviour", title: "Behaviour", body: "Frustration, following rules and getting along at home." },
      { key: "learning", title: "Learning", body: "Reading, writing, numbers and keeping up in class." },
      { key: "social_communication", title: "Communication and development", body: "Talking, understanding, play and social connection." },
      { key: "sleep", title: "Sleep", body: "Falling asleep, night waking and tiredness in the day." },
    ],
    howTitle: "How screening will work",
    how: [
      "Choose your child and give consent. You can withdraw it at any time.",
      "Tell us a little about your child: age, school year and what you have noticed.",
      "Answer a recognised questionnaire at your own pace. You can stop and continue later.",
      "Optionally send a private link to your child's teacher. They see only the questionnaire, never your account.",
      "Read a plain-language summary that keeps your answers and the teacher's answers side by side, with suggestions for next steps.",
    ],
    promiseTitle: "How we protect this information",
    promise: [
      "Questionnaire answers are encrypted before they are stored.",
      "Only your account can see your child's results. Teachers see only their own form.",
      "Answers are never sent to an AI provider, used for advertising or used to train AI.",
      "You can delete all screening information at any time from Bloom safety settings.",
    ],
    urgentTitle: "If you are worried about your child's safety right now",
    urgent: "If your child talks about hurting themselves, or you think they are in danger, contact your local emergency number or go to the nearest emergency department. Do not wait for a questionnaire.",
    signIn: "Sign in to get started",
    backToRoutines: "Back to my routines",
  },
  ar: {
    title: "مركز بلوم لفحص نمو الطفل",
    lead: "مساحة هادئة وموجَّهة تساعدك على تنظيم ما تلاحظه على طفلك باستخدام استبيانات معتمدة، لتخوض حديثًا أوضح مع المختص.",
    notDiagnosisTitle: "الفحص الأولي ليس تشخيصًا",
    notDiagnosis: [
      "قد يُظهر الاستبيان جوانب تستحق المتابعة، لكنه لا يحدد إن كان لدى الطفل أي حالة أم لا.",
      "وحده المختص المؤهل، كطبيب الأطفال أو الأخصائي النفسي أو الطبيب النفسي للأطفال، يستطيع تقييم طفلك.",
      "لن يضع بلوم أي وصف على طفلك، وسيقترح دائمًا مناقشة النتائج مع مختص.",
    ],
    areasTitle: "مجالات الفحص",
    areasSub: "لا يُفتح أي استبيان إلا بعد موافقة ناشره ومراجعة طبيب مختص له، بما في ذلك النسخة العربية.",
    firstBadge: "الأول افتتاحًا",
    preparing: "قيد الإعداد مع المختصين",
    available: "متاح",
    areas: [
      { key: "adhd", title: "الانتباه والنشاط", body: "التركيز والحركة الزائدة والتصرف قبل التفكير، في البيت والمدرسة." },
      { key: "anxiety", title: "المخاوف والقلق", body: "المخاوف اليومية، والانفصال، والمواقف الاجتماعية، والمدرسة، وعلامات القلق الجسدية." },
      { key: "wellbeing", title: "الصحة النفسية والعاطفية", body: "المزاج والثقة بالنفس وطريقة تعامل طفلك مع يومه." },
      { key: "behaviour", title: "السلوك", body: "الإحباط واتباع القواعد والتعامل مع الآخرين في البيت." },
      { key: "learning", title: "التعلّم", body: "القراءة والكتابة والأرقام ومواكبة الصف." },
      { key: "social_communication", title: "التواصل والنمو", body: "الكلام والفهم واللعب والتواصل الاجتماعي." },
      { key: "sleep", title: "النوم", body: "صعوبة النوم، والاستيقاظ ليلًا، والتعب خلال النهار." },
    ],
    howTitle: "كيف سيعمل الفحص",
    how: [
      "اختر طفلك وأعطِ موافقتك، ويمكنك سحبها في أي وقت.",
      "أخبرنا قليلًا عن طفلك: عمره وصفّه الدراسي وما لاحظته.",
      "أجب عن استبيان معتمد على مهلك، ويمكنك التوقف والمتابعة لاحقًا.",
      "يمكنك إرسال رابط خاص إلى معلّم طفلك، فيرى الاستبيان فقط ولا يطّلع على حسابك.",
      "اقرأ ملخصًا بلغة واضحة يعرض إجاباتك وإجابات المعلّم جنبًا إلى جنب، مع اقتراحات للخطوات التالية.",
    ],
    promiseTitle: "كيف نحمي هذه المعلومات",
    promise: [
      "تُشفَّر إجابات الاستبيان قبل حفظها.",
      "لا يرى نتائج طفلك إلا حسابك، ولا يرى المعلّم إلا النموذج الخاص به.",
      "لا تُرسَل الإجابات إلى أي مزوّد للذكاء الاصطناعي، ولا تُستخدم للإعلانات أو لتدريب الذكاء الاصطناعي.",
      "يمكنك حذف جميع معلومات الفحص في أي وقت من إعدادات الأمان في بلوم.",
    ],
    urgentTitle: "إذا كنت قلقًا على سلامة طفلك الآن",
    urgent: "إذا تحدّث طفلك عن إيذاء نفسه، أو كنت تظن أنه في خطر، فاتصل برقم الطوارئ المحلي أو توجّه إلى أقرب قسم طوارئ. لا تنتظر الاستبيان.",
    signIn: "سجّل الدخول للبدء",
    backToRoutines: "العودة إلى روتيناتي",
  },
};

export default function ScreeningCentre({ signedIn: initialSignedIn = false }: { signedIn?: boolean }) {
  const { status } = useSession();
  const [lang] = useBloomLang();
  const C = COPY[lang];
  const signedIn = status === "loading" ? initialSignedIn : status === "authenticated";
  const [availableAreas, setAvailableAreas] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (status !== "authenticated") return;
    api<{ instruments: { area: string }[] }>(`/api/screening/instruments?lang=${lang}`)
      .then((d) => setAvailableAreas(new Set(d.instruments.map((i) => i.area))))
      .catch(() => setAvailableAreas(new Set()));
  }, [status, lang]);

  return (
    <main data-bloom data-bloom-page dir={dirOf(lang)} lang={lang} className="bg-white dark:bg-slate-950">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">{C.title}</h1>
        <p className="mt-3 text-lg text-slate-600 dark:text-slate-300 max-w-3xl">{C.lead}</p>

        <section aria-labelledby="not-diagnosis" className="mt-8 rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-5 sm:p-6">
          <h2 id="not-diagnosis" className="text-lg font-semibold text-slate-900 dark:text-white">{C.notDiagnosisTitle}</h2>
          <ul className="mt-3 space-y-2 text-slate-700 dark:text-slate-300 list-disc ps-5">
            {C.notDiagnosis.map((line) => <li key={line}>{line}</li>)}
          </ul>
        </section>

        {signedIn && <ScreeningDashboard lang={lang} />}

        <section aria-labelledby="areas" className="mt-10">
          <h2 id="areas" className="text-2xl font-bold text-slate-900 dark:text-white">{C.areasTitle}</h2>
          <p className="mt-2 text-slate-600 dark:text-slate-400 max-w-3xl">{C.areasSub}</p>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {C.areas.map((a) => {
              const open = availableAreas.has(a.key);
              const first = a.key === "adhd" || a.key === "anxiety";
              return (
                <li key={a.key} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{a.title}</h3>
                    {first && !open && (
                      <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">{C.firstBadge}</span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 flex-1">{a.body}</p>
                  <p className={`mt-4 text-sm font-medium ${open ? "text-emerald-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}`}>
                    {open ? C.available : C.preparing}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="how" className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
            <h2 id="how" className="text-xl font-bold text-slate-900 dark:text-white">{C.howTitle}</h2>
            <ol className="mt-4 space-y-3 text-slate-700 dark:text-slate-300 list-decimal ps-5">
              {C.how.map((line) => <li key={line}>{line}</li>)}
            </ol>
          </section>
          <section aria-labelledby="promise" className="rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
            <h2 id="promise" className="text-xl font-bold text-slate-900 dark:text-white">{C.promiseTitle}</h2>
            <ul className="mt-4 space-y-3 text-slate-700 dark:text-slate-300 list-disc ps-5">
              {C.promise.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </section>
        </div>

        <section aria-labelledby="urgent" role="note" className="mt-10 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-5 sm:p-6">
          <h2 id="urgent" className="text-lg font-semibold text-slate-900 dark:text-white">{C.urgentTitle}</h2>
          <p className="mt-2 text-slate-700 dark:text-slate-300">{C.urgent}</p>
        </section>

        <div className="mt-10">
          {signedIn ? (
            <Link href="/bloom#my-routines" className="inline-block px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold">{C.backToRoutines}</Link>
          ) : (
            <Link href="/login?callbackUrl=/bloom/screening" className="inline-block px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold">{C.signIn}</Link>
          )}
        </div>
      </div>
    </main>
  );
}
