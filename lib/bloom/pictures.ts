/**
 * Picture library for Aethel Bloom: OpenMoji (https://openmoji.org),
 * licensed CC BY-SA 4.0. Files live in /public/bloom/pics/<key>.svg.
 * Credit is shown on the Bloom page and on printouts.
 */
export type BloomPicture = { key: string; en: string; ar: string };

export const BLOOM_PICTURES: BloomPicture[] = [
  { key: "toothbrush", en: "Toothbrush", ar: "فرشاة الأسنان" },
  { key: "toothpaste", en: "Toothpaste", ar: "معجون الأسنان" },
  { key: "tooth", en: "Tooth", ar: "سن" },
  { key: "water", en: "Water", ar: "ماء" },
  { key: "droplet", en: "Wet", ar: "بلّل" },
  { key: "soap", en: "Soap", ar: "صابون" },
  { key: "hands", en: "Hands", ar: "اليدان" },
  { key: "hands-up", en: "Dry hands", ar: "جفّف" },
  { key: "toilet-paper", en: "Toilet paper", ar: "مناديل" },
  { key: "toilet", en: "Toilet", ar: "المرحاض" },
  { key: "door", en: "Door", ar: "الباب" },
  { key: "shirt", en: "Shirt", ar: "قميص" },
  { key: "trousers", en: "Trousers", ar: "بنطال" },
  { key: "socks", en: "Socks", ar: "جوارب" },
  { key: "underwear", en: "Underwear", ar: "ملابس داخلية" },
  { key: "shorts", en: "Clothes down", ar: "أنزل الملابس" },
  { key: "mirror", en: "Mirror", ar: "مرآة" },
  { key: "shoe", en: "Shoe", ar: "حذاء" },
  { key: "boot", en: "Strap", ar: "الشريط" },
  { key: "footprints", en: "Foot in", ar: "أدخل القدم" },
  { key: "chair", en: "Sit", ar: "اجلس" },
  { key: "stand", en: "Stand", ar: "قف" },
  { key: "bed", en: "Bed", ar: "السرير" },
  { key: "moon", en: "Night", ar: "الليل" },
  { key: "book", en: "Story", ar: "قصة" },
  { key: "light", en: "Light", ar: "النور" },
  { key: "sleep", en: "Sleep", ar: "نوم" },
  { key: "teddy", en: "Toy", ar: "لعبة" },
  { key: "box", en: "Box", ar: "صندوق" },
  { key: "backpack", en: "School bag", ar: "الحقيبة" },
  { key: "books", en: "Books", ar: "كتب" },
  { key: "pencil", en: "Pencil", ar: "قلم" },
  { key: "lunchbox", en: "Lunch box", ar: "صندوق الطعام" },
  { key: "bottle", en: "Drink", ar: "مشروب" },
  { key: "alarm", en: "Wake up", ar: "استيقظ" },
  { key: "sun", en: "Morning", ar: "الصباح" },
  { key: "breakfast", en: "Breakfast", ar: "الفطور" },
  { key: "bread", en: "Bread", ar: "خبز" },
  { key: "apple", en: "Apple", ar: "تفاحة" },
  { key: "sandwich", en: "Sandwich", ar: "شطيرة" },
  { key: "milk", en: "Milk", ar: "حليب" },
  { key: "bowl", en: "Bowl", ar: "وعاء" },
  { key: "spoon", en: "Spoon", ar: "ملعقة" },
  { key: "plate", en: "Plate", ar: "صحن" },
  { key: "turtle", en: "Slowly", ar: "ببطء" },
  { key: "breathe", en: "Breathe", ar: "تنفّس" },
  { key: "grownup", en: "Grown-up", ar: "شخص كبير" },
  { key: "eyes", en: "Look", ar: "انظر" },
  { key: "speak", en: "Say", ar: "قل" },
  { key: "wait", en: "Wait", ar: "انتظر" },
  { key: "thinking", en: "Think", ar: "فكّر" },
  { key: "point", en: "Point", ar: "أشر" },
  { key: "thumbsup", en: "Yes", ar: "نعم" },
  { key: "raisehand", en: "Ask", ar: "اطلب" },
  { key: "wave", en: "Hello", ar: "مرحبًا" },
  { key: "clap", en: "Well done", ar: "أحسنت" },
  { key: "happy", en: "Happy", ar: "سعيد" },
  { key: "party", en: "All done", ar: "انتهينا" },
  { key: "star", en: "Star", ar: "نجمة" },
  { key: "check", en: "Done", ar: "تم" },
  { key: "house", en: "Home", ar: "البيت" },
  { key: "school", en: "School", ar: "المدرسة" },
  { key: "shower", en: "Shower", ar: "الدش" },
  { key: "bath", en: "Bath", ar: "الحمّام" },
  { key: "sponge", en: "Wash", ar: "اغسل" },
  { key: "broom", en: "Sweep", ar: "نظّف" },
  { key: "bin", en: "Bin", ar: "سلة المهملات" },
];

const KEYS = new Set(BLOOM_PICTURES.map((p) => p.key));

export function isPicture(key: unknown): key is string {
  return typeof key === "string" && KEYS.has(key);
}

export const pictureUrl = (key: string) => `/bloom/pics/${key}.svg`;

export const PICTURE_CREDIT = "Pictures: OpenMoji (openmoji.org), CC BY-SA 4.0";
