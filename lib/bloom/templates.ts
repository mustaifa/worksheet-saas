/**
 * Starter routines for Aethel Bloom, in English and Arabic.
 * Parents can edit every word, reorder, skip or add steps, and add their own
 * photos and voice. Arabic imperatives use the common masculine form; parents
 * of girls can change the wording in the editor.
 */
export type TemplateStep = { en: string; ar: string; pic: string };
export type RoutineTemplate = {
  key: string;
  icon: string;
  /** Cover picture key from lib/bloom/pictures.ts */
  cover: string;
  group: "care" | "home" | "school" | "social";
  title: { en: string; ar: string };
  steps: TemplateStep[];
};

export const BLOOM_TEMPLATES: RoutineTemplate[] = [
  {
    key: "brush-teeth", icon: "😁", cover: "toothbrush", group: "care",
    title: { en: "Brushing teeth", ar: "تنظيف الأسنان" },
    steps: [
      { en: "Get your toothbrush", ar: "خذ فرشاة أسنانك", pic: "toothbrush" },
      { en: "Put on toothpaste", ar: "ضع معجون الأسنان", pic: "toothpaste" },
      { en: "Brush your top teeth", ar: "نظّف أسنانك العلوية", pic: "tooth" },
      { en: "Brush your bottom teeth", ar: "نظّف أسنانك السفلية", pic: "tooth" },
      { en: "Rinse your mouth", ar: "اشطف فمك بالماء", pic: "water" },
      { en: "Put the toothbrush away", ar: "أعد الفرشاة إلى مكانها", pic: "toothbrush" },
    ],
  },
  {
    key: "wash-hands", icon: "👐", cover: "soap", group: "care",
    title: { en: "Washing hands", ar: "غسل اليدين" },
    steps: [
      { en: "Turn on the tap", ar: "افتح الصنبور", pic: "water" },
      { en: "Wet your hands", ar: "بلّل يديك", pic: "droplet" },
      { en: "Use soap", ar: "ضع الصابون", pic: "soap" },
      { en: "Rub your hands", ar: "افرك يديك جيدًا", pic: "hands" },
      { en: "Rinse with water", ar: "اشطف يديك بالماء", pic: "water" },
      { en: "Dry your hands", ar: "جفّف يديك", pic: "hands-up" },
    ],
  },
  {
    key: "get-dressed", icon: "👕", cover: "shirt", group: "care",
    title: { en: "Getting dressed", ar: "ارتداء الملابس" },
    steps: [
      { en: "Put on your underwear", ar: "البس الملابس الداخلية", pic: "underwear" },
      { en: "Put on your shirt", ar: "البس قميصك", pic: "shirt" },
      { en: "Put on your trousers", ar: "البس بنطالك", pic: "trousers" },
      { en: "Put on your socks", ar: "البس جواربك", pic: "socks" },
      { en: "Look in the mirror", ar: "انظر في المرآة", pic: "mirror" },
    ],
  },
  {
    key: "put-on-shoes", icon: "👟", cover: "shoe", group: "care",
    title: { en: "Putting on shoes", ar: "لبس الحذاء" },
    steps: [
      { en: "Find your shoes", ar: "أحضر حذاءك", pic: "shoe" },
      { en: "Sit down", ar: "اجلس", pic: "chair" },
      { en: "Open the strap", ar: "افتح الشريط", pic: "boot" },
      { en: "Put your foot in", ar: "أدخل قدمك", pic: "footprints" },
      { en: "Close the strap", ar: "أغلق الشريط", pic: "boot" },
      { en: "Stand up", ar: "قف", pic: "stand" },
    ],
  },
  {
    key: "toilet", icon: "🚽", cover: "toilet", group: "care",
    title: { en: "Using the toilet", ar: "استخدام الحمّام" },
    steps: [
      { en: "Go to the bathroom", ar: "اذهب إلى الحمّام", pic: "door" },
      { en: "Pull down your clothes", ar: "أنزل ملابسك", pic: "shorts" },
      { en: "Sit on the toilet", ar: "اجلس على المرحاض", pic: "toilet" },
      { en: "Wipe", ar: "امسح بالمناديل", pic: "toilet-paper" },
      { en: "Flush", ar: "اسحب السيفون", pic: "toilet" },
      { en: "Wash your hands", ar: "اغسل يديك", pic: "soap" },
    ],
  },
  {
    key: "bedtime", icon: "🌙", cover: "moon", group: "care",
    title: { en: "Bedtime", ar: "وقت النوم" },
    steps: [
      { en: "Put on your pyjamas", ar: "البس ملابس النوم", pic: "bed" },
      { en: "Brush your teeth", ar: "نظّف أسنانك", pic: "toothbrush" },
      { en: "Go to the toilet", ar: "اذهب إلى الحمّام", pic: "toilet" },
      { en: "Read a story", ar: "اقرأ قصة", pic: "book" },
      { en: "Lights off", ar: "أطفئ النور", pic: "light" },
      { en: "Time to sleep", ar: "حان وقت النوم", pic: "sleep" },
    ],
  },
  {
    key: "tidy-toys", icon: "📦", cover: "teddy", group: "home",
    title: { en: "Putting toys away", ar: "ترتيب الألعاب" },
    steps: [
      { en: "Pick up a toy", ar: "التقط لعبة", pic: "teddy" },
      { en: "Put it in the box", ar: "ضعها في الصندوق", pic: "box" },
      { en: "Find the next toy", ar: "ابحث عن اللعبة التالية", pic: "eyes" },
      { en: "Close the box", ar: "أغلق الصندوق", pic: "box" },
      { en: "All done!", ar: "انتهينا!", pic: "party" },
    ],
  },
  {
    key: "school-bag", icon: "🎒", cover: "backpack", group: "school",
    title: { en: "Packing the school bag", ar: "تجهيز الحقيبة المدرسية" },
    steps: [
      { en: "Open your bag", ar: "افتح حقيبتك", pic: "backpack" },
      { en: "Put in your books", ar: "ضع كتبك", pic: "books" },
      { en: "Put in your pencil case", ar: "ضع المقلمة", pic: "pencil" },
      { en: "Put in your lunch box", ar: "ضع صندوق الطعام", pic: "lunchbox" },
      { en: "Put in your water bottle", ar: "ضع قارورة الماء", pic: "bottle" },
      { en: "Close the bag", ar: "أغلق الحقيبة", pic: "backpack" },
    ],
  },
  {
    key: "morning", icon: "☀️", cover: "sun", group: "school",
    title: { en: "Morning routine", ar: "روتين الصباح" },
    steps: [
      { en: "Wake up", ar: "استيقظ", pic: "alarm" },
      { en: "Go to the toilet", ar: "اذهب إلى الحمّام", pic: "toilet" },
      { en: "Wash your face", ar: "اغسل وجهك", pic: "sponge" },
      { en: "Get dressed", ar: "البس ملابسك", pic: "shirt" },
      { en: "Eat breakfast", ar: "تناول الفطور", pic: "breakfast" },
      { en: "Brush your teeth", ar: "نظّف أسنانك", pic: "toothbrush" },
    ],
  },
  {
    key: "meal", icon: "🍴", cover: "plate", group: "home",
    title: { en: "Eating a meal", ar: "تناول الطعام" },
    steps: [
      { en: "Wash your hands", ar: "اغسل يديك", pic: "soap" },
      { en: "Sit at the table", ar: "اجلس إلى الطاولة", pic: "chair" },
      { en: "Use your spoon", ar: "استخدم الملعقة", pic: "spoon" },
      { en: "Eat slowly", ar: "كُل ببطء", pic: "turtle" },
      { en: "Take your plate to the kitchen", ar: "أعد صحنك إلى المطبخ", pic: "plate" },
    ],
  },
  {
    key: "ask-help", icon: "🙋", cover: "raisehand", group: "social",
    title: { en: "Asking for help", ar: "طلب المساعدة" },
    steps: [
      { en: "Stop and breathe", ar: "توقّف وتنفّس", pic: "breathe" },
      { en: "Find a grown-up", ar: "ابحث عن شخص كبير", pic: "grownup" },
      { en: "Look at them", ar: "انظر إليه", pic: "eyes" },
      { en: "Say \"Help, please\"", ar: "قل: «ساعدني من فضلك»", pic: "speak" },
      { en: "Wait", ar: "انتظر", pic: "wait" },
    ],
  },
  {
    key: "make-choice", icon: "👉", cover: "point", group: "social",
    title: { en: "Making a choice", ar: "الاختيار" },
    steps: [
      { en: "Look at the choices", ar: "انظر إلى الخيارات", pic: "thinking" },
      { en: "Point to one", ar: "أشر إلى واحد", pic: "point" },
      { en: "Say what you want", ar: "قل ماذا تريد", pic: "speak" },
      { en: "Get your choice", ar: "خذ ما اخترته", pic: "thumbsup" },
    ],
  },
];

export function findTemplate(key: string | null | undefined) {
  return BLOOM_TEMPLATES.find((t) => t.key === key) || null;
}

/**
 * Picture for a step that has none saved yet: matches the step's wording
 * against its starter template (so routines made before pictures existed
 * still get them).
 */
export function templatePictureFor(templateKey: string | null | undefined, text: string, textAr: string): string | null {
  const tpl = findTemplate(templateKey);
  if (!tpl) return null;
  const hit = tpl.steps.find((s) => (text && s.en === text) || (textAr && s.ar === textAr));
  return hit ? hit.pic : null;
}
