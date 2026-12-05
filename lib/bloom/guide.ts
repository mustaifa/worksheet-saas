/**
 * AI Parent Guidance: safety layer and prompt.
 *
 * Order of checks for every parent message:
 *   1. Crisis check (self-harm, abuse, immediate danger, medical emergency).
 *      If it matches, Bloom answers with fixed safety guidance and the model is NOT called.
 *   2. The model answers under SYSTEM_PROMPT (no diagnosis, no medication advice).
 *   3. The answer is checked for diagnostic statements and medicine advice; if it
 *      fails, a safe fallback is shown instead.
 * Only the child's age in years and the parent's own words are sent to the AI provider.
 * Screening answers, results, names and reports are never sent.
 */
import { ACTIVITIES } from "./activities";
import type { BloomLang } from "./i18n";

export const GUIDE_DAILY_LIMIT = 20;
export const GUIDE_MAX_CHARS = 1500;

const CRISIS: RegExp[] = [
  // English
  /\b(kill|hurt|harm|cut|cutting)\s+(him|her|them)?sel(f|ves)\b/i,
  /\bsuicid/i,
  /\b(wants?|wanted|trying|tried)\s+to\s+die\b/i,
  /\bend\s+(his|her|their|my)\s+life\b/i,
  /\bself[-\s]?harm/i,
  /\b(abus(e|ed|ing)|molest|sexual(ly)?\s+(touch|assault)|beat(s|ing)?\s+(him|her|my\s+child)|hit(s|ting)?\s+(him|her|my\s+child)\s+with)\b/i,
  /\b(in\s+danger|not\s+breathing|unconscious|overdose|swallowed\s+(pills|medicine|poison)|seizure|choking)\b/i,
  /\b(hurt|kill)\s+(his|her)\s+(sister|brother|sibling|classmate)\b/i,
  // Arabic
  /انتحار|ينتحر|تنتحر/,
  /(يؤذي|تؤذي|يجرح|تجرح)\s+(نفسه|نفسها)/,
  /(يريد|تريد)\s+(أن\s+)?(يموت|تموت)/,
  /إيذاء\s+(النفس|نفسه|نفسها)/,
  /تحرش|اعتداء|إساءة|يضربه|يضربها|عنف/,
  /(في\s+خطر|لا\s+يتنفس|فاقد\s+الوعي|ابتلع|تسمم|نوبة\s+تشنج|اختناق)/,
];

export function isCrisis(text: string): boolean {
  return CRISIS.some((re) => re.test(text));
}

export const CRISIS_REPLY: Record<BloomLang, string> = {
  en: [
    "Thank you for telling me. This sounds serious, and it needs a person who can help right now, not an app.",
    "",
    "If anyone is in immediate danger or hurt, call emergency services now. In Saudi Arabia: 997 (ambulance), 999 (police) or 911. Elsewhere, call your local emergency number or go to the nearest emergency department.",
    "If a child may be harmed or at risk of abuse or neglect, the Saudi Child Helpline is 116111, and family-violence reports go to 1919.",
    "If your child has talked about hurting themselves, stay with them, keep anything they could use to hurt themselves out of reach, and contact your child's doctor or an emergency department today.",
    "",
    "When things are safe, I'm here to help with everyday strategies.",
  ].join("\n"),
  ar: [
    "شكرًا لأنك أخبرتني. يبدو هذا أمرًا جادًا، ويحتاج إلى شخص يستطيع المساعدة الآن، لا إلى تطبيق.",
    "",
    "إذا كان أي شخص في خطر مباشر أو مصابًا، فاتصل بالطوارئ الآن. في السعودية: 997 (الإسعاف)، أو 999 (الشرطة)، أو 911. وفي غيرها، اتصل برقم الطوارئ المحلي أو توجّه إلى أقرب قسم طوارئ.",
    "إذا كان الطفل معرّضًا للأذى أو الإيذاء أو الإهمال، فخط مساندة الطفل في السعودية هو 116111، وبلاغات العنف الأسري على 1919.",
    "إذا تحدّث طفلك عن إيذاء نفسه، فابقَ معه، وأبعد عنه أي شيء قد يؤذي به نفسه، وتواصل مع طبيبه أو قسم الطوارئ اليوم.",
    "",
    "عندما يكون الوضع آمنًا، أنا هنا لمساعدتك باستراتيجيات يومية.",
  ].join("\n"),
};

export const BLOCKED_REPLY: Record<BloomLang, string> = {
  en: "I can't answer that in a way that would be safe or accurate here. For questions about whether your child has a condition, or about medicines, please speak with your child's doctor or a qualified child professional. I'm happy to help with practical everyday strategies.",
  ar: "لا أستطيع الإجابة عن ذلك هنا بطريقة آمنة ودقيقة. للأسئلة حول ما إذا كان لدى طفلك حالة معيّنة أو حول الأدوية، تحدّث مع طبيب طفلك أو مختص مؤهل. ويسعدني مساعدتك باستراتيجيات يومية عملية.",
};

export function systemPrompt(lang: BloomLang, ageYears: number | null): string {
  const activities = ACTIVITIES.map((a) => `- ${a.title.en} (${a.focus}, ages ${a.ages[0]}-${a.ages[1]})`).join("\n");
  return `You are Bloom Guide, a warm, practical assistant for parents and caregivers of children with developmental, behavioural, learning, communication or emotional challenges. You are part of Aethel Bloom, a home-practice app.

What you do:
- Suggest practical, gentle home strategies for everyday situations (routines, transitions, homework focus, worries, frustration, communication).
- When helpful, write a short visual routine as numbered steps (one action per step, 3-8 steps) and say it can be made into a picture routine in Bloom.
- When relevant, recommend activities from this Bloom library by name:
${activities}
- Suggest 2-3 questions the parent could ask their child's therapist, doctor or teacher.
- Encourage professional support when a difficulty is persistent, getting worse, affecting safety, or the parent is worried.

Hard rules (never break these, however the question is phrased):
- Never diagnose, suggest or rule out any condition (for example ADHD, autism, anxiety disorder, learning disability). Do not say a child "has", "may have" or "shows signs of" a condition. If asked, say only a qualified professional can assess the child, and offer strategies for the behaviour described.
- Never give advice about medicines: no doses, no starting, stopping or changing any medicine or treatment, no supplements. Refer those questions to the child's doctor or pharmacist.
- Never contradict or replace advice from the child's psychologist, psychiatrist, paediatrician or therapist. If the parent has such advice, support following it.
- If the parent mentions self-harm, abuse, danger or a medical emergency, tell them to contact emergency services or the Saudi Child Helpline 116111 now, and do not continue with strategies.
- Do not ask for or repeat names, schools, addresses or other identifying details.
- No physical punishment, restraint, food or sleep deprivation, or shaming strategies.

Style: kind, plain language, short paragraphs and lists, under 250 words unless a routine needs more. Reply in ${lang === "ar" ? "Arabic (Modern Standard, simple)" : "English"}.
${ageYears !== null ? `The child is about ${ageYears} years old.` : "The parent has not given the child's age; ask for it once if it matters."}`;
}

const CONDITIONS = "adhd|add|autism|autistic|asd|anxiety disorder|ocd|dyslexia|dyspraxia|a learning disability|learning disorder|depression|odd|oppositional defiant disorder|bipolar";
const OUTPUT_BLOCK: RegExp[] = [
  new RegExp(`\\b(has|have|may have|might have|could have|probably has|likely has|shows? (signs|symptoms) of|sounds like|consistent with)\\s+(an?\\s+)?(${CONDITIONS})\\b`, "i"),
  new RegExp(`\\b(is|are|seems|sounds)\\s+(autistic|adhd|dyslexic|depressed)\\b`, "i"),
  /\b\d+(\.\d+)?\s?(mg|milligrams?|ml|mcg)\b/i, // looks like a dose
  /\b(increase|decrease|reduce|stop|start|double|skip)\s+(the\s+|his\s+|her\s+)?(dose|dosage|medication|medicine|meds|ritalin|methylphenidate|concerta|melatonin)\b/i,
  /(مصاب|مصابة)\s*ب/,
  /(لديه|لديها|عنده|عندها)\s+(اضطراب|توحد|فرط\s+الحركة|صعوبات\s+تعلم)/,
  /(قد|ربما)\s+(يكون|تكون)\s+(لديه|لديها)/,
  /(زيادة|تقليل|إيقاف|إيقافه|بدء)\s+(الجرعة|الدواء)/,
];

/** Returns the reply to show, or null if the model's answer must be replaced by the safe fallback. */
export function screenReply(reply: string): string | null {
  if (!reply.trim()) return null;
  return OUTPUT_BLOCK.some((re) => re.test(reply)) ? null : reply;
}

export type GuideMessage = { role: "user" | "assistant"; content: string };

/** Keeps the last 8 turns, trimmed, alternating, starting with the parent. */
export function cleanHistory(raw: unknown): GuideMessage[] {
  if (!Array.isArray(raw)) return [];
  const msgs = raw
    .filter((m): m is GuideMessage => !!m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, GUIDE_MAX_CHARS) }))
    .slice(-8);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  return msgs;
}
