"use client";
import { useEffect, useRef, useState } from "react";
import { dirOf, type BloomLang } from "@/lib/bloom/i18n";
import { api, useBloomLang } from "./client";
import ChildPicker, { useChildren } from "./ChildPicker";

type Msg = { role: "user" | "assistant"; content: string; safety?: string };

const COPY = {
  en: {
    title: "Bloom Guide",
    lead: "Ask about everyday moments at home. Bloom Guide suggests practical strategies, simple routines, Bloom activities and questions to ask your child's professionals.",
    rules: "Bloom Guide does not diagnose, give medicine advice or replace your child's doctor or therapist. Conversations are not saved. Don't include names or other identifying details.",
    urgent: "In an emergency in Saudi Arabia call 997 (ambulance), 999 (police) or 911. Child Helpline: 116111.",
    child: "Child (used only for their age)", noChildren: "You can ask without choosing a child.", addChild: "Add a child in My Family",
    examples: ["My child refuses to brush his teeth.", "My child cannot concentrate on homework.", "My child becomes anxious when going to school.", "My child gets frustrated when asked to follow instructions.", "My child struggles to communicate his needs."],
    placeholder: "Describe what is happening…", send: "Send", thinking: "Thinking…", clear: "New conversation",
  },
  ar: {
    title: "مرشد بلوم",
    lead: "اسأل عن المواقف اليومية في المنزل. يقترح مرشد بلوم استراتيجيات عملية وروتينات بسيطة وأنشطة من بلوم وأسئلة لتطرحها على مختصي طفلك.",
    rules: "لا يقدّم مرشد بلوم تشخيصًا ولا نصائح دوائية، ولا يحلّ محل طبيب طفلك أو معالجه. لا تُحفظ المحادثات. لا تذكر الأسماء أو أي تفاصيل تعريفية.",
    urgent: "في حالات الطوارئ في السعودية اتصل بـ 997 (الإسعاف) أو 999 (الشرطة) أو 911. خط مساندة الطفل: 116111.",
    child: "الطفل (يُستخدم عمره فقط)", noChildren: "يمكنك السؤال دون اختيار طفل.", addChild: "أضف طفلًا من صفحة عائلتي",
    examples: ["طفلي يرفض تنظيف أسنانه.", "طفلي لا يستطيع التركيز في الواجبات.", "يقلق طفلي عند الذهاب إلى المدرسة.", "يُحبط طفلي عندما يُطلب منه اتباع التعليمات.", "يجد طفلي صعوبة في التعبير عن احتياجاته."],
    placeholder: "صف ما يحدث…", send: "إرسال", thinking: "جارٍ التفكير…", clear: "محادثة جديدة",
  },
} satisfies Record<BloomLang, unknown>;

export default function GuideChat() {
  const [lang] = useBloomLang();
  const C = COPY[lang];
  const { children, childId, setChildId } = useChildren();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), [messages, busy]);

  async function send(content: string) {
    const q = content.trim();
    if (!q || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: q }];
    setMessages(next);
    setText("");
    setBusy(true);
    setError("");
    try {
      const d = await api<{ reply: string; safety: string }>("/api/bloom/guide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, childId: childId || undefined, messages: next.map(({ role, content }) => ({ role, content })) }),
      });
      setMessages([...next, { role: "assistant", content: d.reply, safety: d.safety }]);
    } catch (e) {
      setError((e as Error).message);
      setMessages(messages);
      setText(q);
    }
    setBusy(false);
  }

  return (
    <div dir={dirOf(lang)} lang={lang}>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{C.title}</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300 max-w-2xl">{C.lead}</p>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{C.rules}</p>
      <p className="mt-1 text-sm font-medium text-amber-800 dark:text-amber-300">{C.urgent}</p>

      <div className="mt-5">
        <p className="text-sm font-medium mb-2">{C.child}</p>
        {children && children.length > 0 ? (
          <ChildPicker children={children} childId={childId} onChange={setChildId} label={C.child} emptyText={C.noChildren} addText={C.addChild} />
        ) : (
          <p className="text-sm text-slate-500">{C.noChildren}</p>
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 min-h-[300px] flex flex-col">
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {C.examples.map((e) => (
              <button key={e} onClick={() => send(e)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm text-start hover:border-emerald-400">{e}</button>
            ))}
          </div>
        )}
        <ul className="space-y-4 flex-1" aria-live="polite">
          {messages.map((m, i) => (
            <li key={i} className={m.role === "user" ? "flex justify-end" : ""}>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 whitespace-pre-line text-sm ${m.role === "user" ? "bg-emerald-600 text-white" : m.safety === "crisis" ? "bg-amber-50 border border-amber-300 text-slate-900" : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100"}`}>
                {m.content}
              </div>
            </li>
          ))}
          {busy && <li className="text-sm text-slate-500">{C.thinking}</li>}
        </ul>
        <div ref={endRef} />
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <textarea aria-label={C.placeholder} placeholder={C.placeholder} value={text} maxLength={1500} rows={2} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
            className="flex-1 border border-slate-300 dark:border-slate-700 dark:bg-slate-900 rounded-xl px-3 py-2 text-sm" />
          <button disabled={busy || !text.trim()} className="px-4 rounded-xl bg-emerald-600 text-white font-semibold disabled:opacity-50">{C.send}</button>
        </form>
        {messages.length > 0 && <button onClick={() => setMessages([])} className="mt-2 self-start text-xs text-slate-500 underline">{C.clear}</button>}
      </div>
    </div>
  );
}
