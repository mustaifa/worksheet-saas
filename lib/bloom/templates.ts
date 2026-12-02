/**
 * Starter routines for Aethel Bloom, in English and Arabic.
 * Parents can edit every word, reorder, skip or add steps, and add their own
 * photos and voice. Arabic imperatives use the common masculine form; parents
 * of girls can change the wording in the editor.
 */
export type TemplateStep = { en: string; ar: string };
export type RoutineTemplate = {
  key: string;
  icon: string;
  group: "care" | "home" | "school" | "social";
  title: { en: string; ar: string };
  steps: TemplateStep[];
};

export const BLOOM_TEMPLATES: RoutineTemplate[] = [
  {
    key: "brush-teeth", icon: "🪥", group: "care",
    title: { en: "Brushing teeth", ar: "تنظيف الأسنان" },
    steps: [
      { en: "Get your toothbrush", ar: "خذ فرشاة أسنانك" },
      { en: "Put on toothpaste", ar: "ضع معجون الأسنان" },
      { en: "Brush your top teeth", ar: "نظّف أسنانك العلوية" },
      { en: "Brush your bottom teeth", ar: "نظّف أسنانك السفلية" },
      { en: "Rinse your mouth", ar: "اشطف فمك بالماء" },
      { en: "Put the toothbrush away", ar: "أعد الفرشاة إلى مكانها" },
    ],
  },
  {
    key: "wash-hands", icon: "🧼", group: "care",
    title: { en: "Washing hands", ar: "غسل اليدين" },
    steps: [
      { en: "Turn on the tap", ar: "افتح الصنبور" },
      { en: "Wet your hands", ar: "بلّل يديك" },
      { en: "Use soap", ar: "ضع الصابون" },
      { en: "Rub your hands", ar: "افرك يديك جيدًا" },
      { en: "Rinse with water", ar: "اشطف يديك بالماء" },
      { en: "Dry your hands", ar: "جفّف يديك" },
    ],
  },
  {
    key: "get-dressed", icon: "👕", group: "care",
    title: { en: "Getting dressed", ar: "ارتداء الملابس" },
    steps: [
      { en: "Put on your underwear", ar: "البس الملابس الداخلية" },
      { en: "Put on your shirt", ar: "البس قميصك" },
      { en: "Put on your trousers", ar: "البس بنطالك" },
      { en: "Put on your socks", ar: "البس جواربك" },
      { en: "Look in the mirror", ar: "انظر في المرآة" },
    ],
  },
  {
    key: "put-on-shoes", icon: "👟", group: "care",
    title: { en: "Putting on shoes", ar: "لبس الحذاء" },
    steps: [
      { en: "Find your shoes", ar: "أحضر حذاءك" },
      { en: "Sit down", ar: "اجلس" },
      { en: "Open the strap", ar: "افتح الشريط" },
      { en: "Put your foot in", ar: "أدخل قدمك" },
      { en: "Close the strap", ar: "أغلق الشريط" },
      { en: "Stand up", ar: "قف" },
    ],
  },
  {
    key: "toilet", icon: "🚽", group: "care",
    title: { en: "Using the toilet", ar: "استخدام الحمّام" },
    steps: [
      { en: "Go to the bathroom", ar: "اذهب إلى الحمّام" },
      { en: "Pull down your clothes", ar: "أنزل ملابسك" },
      { en: "Sit on the toilet", ar: "اجلس على المرحاض" },
      { en: "Wipe", ar: "امسح بالمناديل" },
      { en: "Flush", ar: "اسحب السيفون" },
      { en: "Wash your hands", ar: "اغسل يديك" },
    ],
  },
  {
    key: "bedtime", icon: "🌙", group: "care",
    title: { en: "Bedtime", ar: "وقت النوم" },
    steps: [
      { en: "Put on your pyjamas", ar: "البس ملابس النوم" },
      { en: "Brush your teeth", ar: "نظّف أسنانك" },
      { en: "Go to the toilet", ar: "اذهب إلى الحمّام" },
      { en: "Read a story", ar: "اقرأ قصة" },
      { en: "Lights off", ar: "أطفئ النور" },
      { en: "Time to sleep", ar: "حان وقت النوم" },
    ],
  },
  {
    key: "tidy-toys", icon: "🧸", group: "home",
    title: { en: "Putting toys away", ar: "ترتيب الألعاب" },
    steps: [
      { en: "Pick up a toy", ar: "التقط لعبة" },
      { en: "Put it in the box", ar: "ضعها في الصندوق" },
      { en: "Find the next toy", ar: "ابحث عن اللعبة التالية" },
      { en: "Close the box", ar: "أغلق الصندوق" },
      { en: "All done!", ar: "انتهينا!" },
    ],
  },
  {
    key: "school-bag", icon: "🎒", group: "school",
    title: { en: "Packing the school bag", ar: "تجهيز الحقيبة المدرسية" },
    steps: [
      { en: "Open your bag", ar: "افتح حقيبتك" },
      { en: "Put in your books", ar: "ضع كتبك" },
      { en: "Put in your pencil case", ar: "ضع المقلمة" },
      { en: "Put in your lunch box", ar: "ضع صندوق الطعام" },
      { en: "Put in your water bottle", ar: "ضع قارورة الماء" },
      { en: "Close the bag", ar: "أغلق الحقيبة" },
    ],
  },
  {
    key: "morning", icon: "☀️", group: "school",
    title: { en: "Morning routine", ar: "روتين الصباح" },
    steps: [
      { en: "Wake up", ar: "استيقظ" },
      { en: "Go to the toilet", ar: "اذهب إلى الحمّام" },
      { en: "Wash your face", ar: "اغسل وجهك" },
      { en: "Get dressed", ar: "البس ملابسك" },
      { en: "Eat breakfast", ar: "تناول الفطور" },
      { en: "Brush your teeth", ar: "نظّف أسنانك" },
    ],
  },
  {
    key: "meal", icon: "🍽️", group: "home",
    title: { en: "Eating a meal", ar: "تناول الطعام" },
    steps: [
      { en: "Wash your hands", ar: "اغسل يديك" },
      { en: "Sit at the table", ar: "اجلس إلى الطاولة" },
      { en: "Use your spoon", ar: "استخدم الملعقة" },
      { en: "Eat slowly", ar: "كُل ببطء" },
      { en: "Take your plate to the kitchen", ar: "أعد صحنك إلى المطبخ" },
    ],
  },
  {
    key: "ask-help", icon: "🙋", group: "social",
    title: { en: "Asking for help", ar: "طلب المساعدة" },
    steps: [
      { en: "Stop and breathe", ar: "توقّف وتنفّس" },
      { en: "Find a grown-up", ar: "ابحث عن شخص كبير" },
      { en: "Look at them", ar: "انظر إليه" },
      { en: "Say \"Help, please\"", ar: "قل: «ساعدني من فضلك»" },
      { en: "Wait", ar: "انتظر" },
    ],
  },
  {
    key: "make-choice", icon: "👉", group: "social",
    title: { en: "Making a choice", ar: "الاختيار" },
    steps: [
      { en: "Look at the choices", ar: "انظر إلى الخيارات" },
      { en: "Point to one", ar: "أشر إلى واحد" },
      { en: "Say what you want", ar: "قل ماذا تريد" },
      { en: "Get your choice", ar: "خذ ما اخترته" },
    ],
  },
];

export function findTemplate(key: string | null | undefined) {
  return BLOOM_TEMPLATES.find((t) => t.key === key) || null;
}
