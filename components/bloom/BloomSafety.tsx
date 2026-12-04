"use client";
import Link from "next/link";
import { dirOf, type BloomLang } from "@/lib/bloom/i18n";
import { useBloomLang } from "./client";

type Section = { h: string; items: string[] };
type Copy = { title: string; lead: string; sections: Section[]; contact: string; policy: string };

// Every line here must stay true to what the code does. Change the code and this together.
const COPY: Record<BloomLang, Copy> = {
  en: {
    title: "How families stay in control",
    lead: "Bloom is built so that you decide what is stored, who sees it, and when it is deleted.",
    sections: [
      {
        h: "What Bloom stores",
        items: [
          "The routines you build: titles, step instructions in English and Arabic, the pictures you choose, and the order of steps.",
          "Which child a routine is for, if you pick one (first name or nickname and an avatar).",
          "Only if you add them: a photo and a voice recording (up to 15 seconds) for a step.",
          "Only if you save them: practice notes, meaning which kind of help each step needed and a short note. The latest 50 per routine are kept.",
        ],
      },
      {
        h: "Photos and voice are optional",
        items: [
          "Every routine works with Bloom's built-in pictures and text alone, and every routine can be printed.",
          "Photos are redrawn smaller on your phone before upload, which also removes hidden details such as location and camera information.",
          "Before your first photo or recording, Bloom asks you to confirm you are the child's parent or guardian (or have their permission). We record only that you confirmed, and when.",
          "Try not to include faces or anything that shows where you live; a photo of the toothbrush works just as well.",
        ],
      },
      {
        h: "Who can see it",
        items: [
          "Only your account. Each request for a routine, photo or recording is checked against the signed-in account.",
          "There are no public links to your photos or recordings, no sharing and no public profiles.",
          "Bloom has no ads and no analytics, and nothing is sent to an AI provider.",
        ],
      },
      {
        h: "Where it is kept",
        items: [
          "In our database (Neon), on servers in the United States run for us by our database provider, and served through our website host (Hostinger).",
          "We never sell Bloom data, share it, use it for advertising, or use it to train AI.",
        ],
      },
      {
        h: "Deleting your data",
        items: [
          "Remove a photo or recording from a step, delete a routine (its practice notes go with it), or use \"Delete all my Bloom data\" on the Bloom page.",
          "Deleting a child's profile also deletes the Bloom routines made for that child and any photos or recordings used only in them.",
          "Deleted data leaves our live database at once. It can stay in our database provider's restore history for up to 6 hours, and is only restored from there to recover from a technical failure. We keep no other backup copies.",
          "To delete your whole account and everything in it, sign in and open Delete my account (aethelsystems.com/dashboard/delete-account), or email us.",
        ],
      },
      {
        h: "What Bloom is not",
        items: [
          "Bloom supports practice at home. It does not replace therapists, teachers or medical advice, and it never asks for a diagnosis, date of birth, school or location.",
        ],
      },
    ],
    contact: "Questions, or something worrying? Email aethelsystems@gmail.com and write \"Bloom\" in the subject. We reply personally.",
    policy: "Full Privacy Policy",
  },
  ar: {
    title: "كيف تبقى العائلة صاحبة القرار",
    lead: "صُمّم بلوم بحيث تقرر أنت ما يُحفظ، ومن يراه، ومتى يُحذف.",
    sections: [
      {
        h: "ما الذي يحفظه بلوم",
        items: [
          "الروتينات التي تنشئها: العناوين، وتعليمات الخطوات بالعربية والإنجليزية، والصور التي تختارها، وترتيب الخطوات.",
          "الطفل الذي خُصّص له الروتين إن اخترته (الاسم الأول أو اللقب ورمز الصورة).",
          "فقط إن أضفتها: صورة وتسجيل صوتي (حتى 15 ثانية) لكل خطوة.",
          "فقط إن حفظتها: ملاحظات التدرّب، أي نوع المساعدة التي احتاجتها كل خطوة وملاحظة قصيرة. يُحتفظ بآخر 50 ملاحظة لكل روتين.",
        ],
      },
      {
        h: "الصور والتسجيلات اختيارية",
        items: [
          "كل روتين يعمل بصور بلوم المدمجة والنص وحدهما، ويمكن طباعة أي روتين.",
          "يُعاد رسم الصور بحجم أصغر على هاتفك قبل رفعها، وهذا يزيل أيضًا التفاصيل المخفية مثل الموقع ومعلومات الكاميرا.",
          "قبل أول صورة أو تسجيل، يطلب منك بلوم تأكيد أنك والد الطفل أو وليّ أمره (أو لديك إذنه). نحفظ فقط أنك أكّدت ووقت ذلك.",
          "حاول ألا تُظهر الوجوه أو ما يدل على مكان سكنك؛ صورة فرشاة الأسنان تكفي تمامًا.",
        ],
      },
      {
        h: "من يمكنه رؤيتها",
        items: [
          "حسابك فقط. يُتحقق من الحساب المسجّل عند كل طلب لروتين أو صورة أو تسجيل.",
          "لا توجد روابط عامة لصورك أو تسجيلاتك، ولا مشاركة، ولا ملفات تعريف عامة.",
          "لا إعلانات ولا أدوات تحليل في بلوم، ولا يُرسل أي شيء إلى مزوّد ذكاء اصطناعي.",
        ],
      },
      {
        h: "أين تُحفظ",
        items: [
          "في قاعدة بياناتنا (Neon) على خوادم في الولايات المتحدة يديرها لنا مزوّد قاعدة البيانات، وتُعرض عبر مستضيف موقعنا (Hostinger).",
          "لا نبيع بيانات بلوم ولا نشاركها ولا نستخدمها للإعلانات أو لتدريب الذكاء الاصطناعي.",
        ],
      },
      {
        h: "حذف بياناتك",
        items: [
          "احذف صورة أو تسجيلًا من خطوة، أو احذف روتينًا (تُحذف ملاحظات تدرّبه معه)، أو استخدم «احذف كل بياناتي في بلوم» في صفحة بلوم.",
          "حذف ملف الطفل يحذف أيضًا روتينات بلوم الخاصة به والصور والتسجيلات المستخدمة فيها وحدها.",
          "تُحذف البيانات من قاعدة البيانات فورًا، وقد تبقى في سجل الاستعادة لدى مزوّد قاعدة البيانات مدة أقصاها 6 ساعات، ولا تُستعاد منه إلا لإصلاح عطل تقني. لا نحتفظ بأي نسخ احتياطية أخرى.",
          "لحذف حسابك بالكامل مع كل ما فيه، سجّل الدخول وافتح صفحة حذف الحساب (aethelsystems.com/dashboard/delete-account)، أو راسلنا.",
        ],
      },
      {
        h: "ما ليس بلوم",
        items: [
          "بلوم يدعم التدرّب في البيت، ولا يغني عن المعالجين أو المعلمين أو الاستشارة الطبية، ولا يطلب أي تشخيص أو تاريخ ميلاد أو مدرسة أو موقع.",
        ],
      },
    ],
    contact: "لديك سؤال أو أمر يقلقك؟ راسلنا على aethelsystems@gmail.com واكتب «Bloom» في العنوان، وسنرد عليك شخصيًا.",
    policy: "سياسة الخصوصية الكاملة",
  },
};

export default function BloomSafety() {
  const [lang] = useBloomLang();
  const c = COPY[lang] || COPY.en;
  return (
    <main data-bloom dir={dirOf(lang)} lang={lang} className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{c.title}</h1>
      <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">{c.lead}</p>
      {c.sections.map((s) => (
        <section key={s.h} className="mt-8">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">{s.h}</h2>
          <ul className="mt-3 space-y-2 list-disc ps-5 text-slate-700 dark:text-slate-300">
            {s.items.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </section>
      ))}
      <div className="mt-10 rounded-2xl bg-emerald-50 dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 p-5">
        <p className="text-slate-800 dark:text-slate-200">
          <a href="mailto:aethelsystems@gmail.com?subject=Bloom" className="underline">{c.contact}</a>
        </p>
        <p className="mt-2"><Link href="/privacy" className="text-sm underline text-slate-600 dark:text-slate-400">{c.policy}</Link></p>
      </div>
    </main>
  );
}
