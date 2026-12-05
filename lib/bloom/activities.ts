/**
 * Bloom home activity library for Growth Plans.
 *
 * These are everyday, play-based home activities written by Bloom. They are
 * NOT therapy and do not replace any programme a therapist has prescribed.
 * Before adding Growth Plans for pilot or public families, have a qualified
 * professional (e.g. an OT or speech and language therapist) review this list.
 */
import type { BloomLang } from "./i18n";

export const FOCUS_AREAS = ["attention", "instructions", "schedules", "communication", "regulation", "social", "daily_living", "confidence"] as const;
export type Focus = (typeof FOCUS_AREAS)[number];

type T = Record<BloomLang, string>;
type L = Record<BloomLang, string[]>;

export type Activity = {
  key: string;
  focus: Focus;
  title: T;
  objective: T;
  ages: [number, number]; // years, inclusive
  materials: L;
  steps: L;
  minutes: number;
  difficulty: 1 | 2 | 3;
  guidance: T;
  record: T; // what to note in the progress note
};

export const FOCUS_LABEL: Record<Focus, T> = {
  attention: { en: "Attention", ar: "الانتباه" },
  instructions: { en: "Following instructions", ar: "اتباع التعليمات" },
  schedules: { en: "Visual schedules", ar: "الجداول المصوّرة" },
  communication: { en: "Communication", ar: "التواصل" },
  regulation: { en: "Calming and emotions", ar: "التهدئة والمشاعر" },
  social: { en: "Playing with others", ar: "اللعب مع الآخرين" },
  daily_living: { en: "Daily living skills", ar: "مهارات الحياة اليومية" },
  confidence: { en: "Independence and confidence", ar: "الاستقلالية والثقة" },
};

export const ACTIVITIES: Activity[] = [
  {
    key: "spot-the-change", focus: "attention", minutes: 5, difficulty: 1, ages: [3, 10],
    title: { en: "Spot the change", ar: "اكتشف التغيير" },
    objective: { en: "Practise looking closely and noticing details.", ar: "التدرّب على النظر بتمعّن وملاحظة التفاصيل." },
    materials: { en: ["5 small objects", "A tray or table"], ar: ["5 أغراض صغيرة", "صينية أو طاولة"] },
    steps: {
      en: ["Lay out 3 to 5 objects and look at them together.", "Ask your child to close their eyes while you move or remove one.", "Your child opens their eyes and finds what changed. Swap roles."],
      ar: ["ضع من 3 إلى 5 أغراض وانظرا إليها معًا.", "اطلب من طفلك إغماض عينيه بينما تحرّك غرضًا أو تزيله.", "يفتح طفلك عينيه ويكتشف ما تغيّر. ثم تبادلا الأدوار."],
    },
    guidance: { en: "Start with 3 objects. Add one more only when it feels easy.", ar: "ابدأ بثلاثة أغراض، وأضف غرضًا آخر فقط عندما يصبح الأمر سهلًا." },
    record: { en: "How many objects, and how many tries it took.", ar: "عدد الأغراض وعدد المحاولات." },
  },
  {
    key: "beat-the-timer", focus: "attention", minutes: 10, difficulty: 2, ages: [5, 12],
    title: { en: "Beat the sand timer", ar: "سابق المؤقّت" },
    objective: { en: "Stay with one short task until a timer ends.", ar: "الاستمرار في مهمة قصيرة واحدة حتى ينتهي المؤقّت." },
    materials: { en: ["A visual timer or phone timer", "A short task (puzzle, colouring, sorting)"], ar: ["مؤقّت مرئي أو مؤقّت الهاتف", "مهمة قصيرة (أحجية، تلوين، فرز)"] },
    steps: {
      en: ["Choose a task together and set the timer for 3 minutes.", "Your child works until the timer ends. Praise the effort, not the result.", "Add a minute next time if it went well."],
      ar: ["اختارا مهمة معًا واضبطا المؤقّت على 3 دقائق.", "يعمل طفلك حتى ينتهي المؤقّت. امدح الجهد لا النتيجة.", "أضف دقيقة في المرة التالية إن سار الأمر جيدًا."],
    },
    guidance: { en: "Keep the first goal short enough to succeed.", ar: "اجعل الهدف الأول قصيرًا بما يكفي لينجح فيه." },
    record: { en: "Minutes completed and anything that helped.", ar: "الدقائق المنجزة وما الذي ساعد." },
  },
  {
    key: "simon-says-steps", focus: "instructions", minutes: 5, difficulty: 1, ages: [3, 9],
    title: { en: "One-step, two-step game", ar: "لعبة الخطوة والخطوتين" },
    objective: { en: "Listen to and carry out short instructions in order.", ar: "الاستماع إلى تعليمات قصيرة وتنفيذها بالترتيب." },
    materials: { en: ["None"], ar: ["لا شيء"] },
    steps: {
      en: ["Give one simple instruction (\"touch your nose\").", "When that is easy, give two in a row (\"clap, then jump\").", "Let your child give you instructions too."],
      ar: ["أعطِ تعليمة بسيطة واحدة (\"المس أنفك\").", "عندما يصبح ذلك سهلًا، أعطِ تعليمتين متتاليتين (\"صفّق ثم اقفز\").", "دع طفلك يعطيك التعليمات أيضًا."],
    },
    guidance: { en: "Say it once, calmly, and show a gesture if needed.", ar: "قلها مرة واحدة بهدوء، واستخدم إشارة عند الحاجة." },
    record: { en: "Longest sequence followed without help.", ar: "أطول سلسلة نُفّذت دون مساعدة." },
  },
  {
    key: "tidy-mission", focus: "instructions", minutes: 10, difficulty: 2, ages: [4, 12],
    title: { en: "Tidy-up mission card", ar: "بطاقة مهمة الترتيب" },
    objective: { en: "Follow a short list of steps to finish a real job.", ar: "اتباع قائمة قصيرة من الخطوات لإنهاء مهمة حقيقية." },
    materials: { en: ["Paper card with 3 pictures or words"], ar: ["بطاقة ورقية عليها 3 صور أو كلمات"] },
    steps: {
      en: ["Draw or write 3 steps (\"books on shelf, cars in box, clothes in basket\").", "Your child ticks each step when done.", "Celebrate the finished card together."],
      ar: ["ارسم أو اكتب 3 خطوات (\"الكتب على الرف، السيارات في الصندوق، الملابس في السلة\").", "يضع طفلك علامة عند إنهاء كل خطوة.", "احتفلا معًا بإنهاء البطاقة."],
    },
    guidance: { en: "You can turn this into a Bloom routine with pictures.", ar: "يمكنك تحويلها إلى روتين مصوّر في بلوم." },
    record: { en: "Steps done alone and steps that needed a reminder.", ar: "الخطوات المنجزة باستقلالية والتي احتاجت تذكيرًا." },
  },
  {
    key: "first-then-board", focus: "schedules", minutes: 5, difficulty: 1, ages: [2, 8],
    title: { en: "First, then board", ar: "لوحة أولًا ثم" },
    objective: { en: "Make it easier to start a less-liked task.", ar: "تسهيل البدء بمهمة أقل تفضيلًا." },
    materials: { en: ["Paper folded in two", "Two pictures"], ar: ["ورقة مطوية نصفين", "صورتان"] },
    steps: {
      en: ["Put the task on the \"first\" side and something your child enjoys on the \"then\" side.", "Show the board and say it simply: \"First shoes, then park.\"", "Point to \"then\" as soon as the first part is done, and follow through."],
      ar: ["ضع المهمة في جانب \"أولًا\" وشيئًا يحبه طفلك في جانب \"ثم\".", "اعرض اللوحة وقلها ببساطة: \"أولًا الحذاء، ثم الحديقة\".", "أشر إلى \"ثم\" فور إنهاء الجزء الأول، وأوفِ بوعدك."],
    },
    guidance: { en: "Always keep the promise on the \"then\" side.", ar: "أوفِ دائمًا بما في جانب \"ثم\"." },
    record: { en: "Which tasks it helped with.", ar: "المهام التي ساعدت فيها." },
  },
  {
    key: "picture-day-plan", focus: "schedules", minutes: 10, difficulty: 2, ages: [3, 10],
    title: { en: "Picture plan for the day", ar: "خطة اليوم المصوّرة" },
    objective: { en: "Know what comes next and cope with the day's order.", ar: "معرفة ما يأتي لاحقًا والتعامل مع ترتيب اليوم." },
    materials: { en: ["A Bloom routine or drawn pictures"], ar: ["روتين من بلوم أو صور مرسومة"] },
    steps: {
      en: ["In the morning, look at the plan for the day together.", "Move or tick each picture as it is finished.", "If something changes, change the picture together and explain."],
      ar: ["في الصباح، انظرا معًا إلى خطة اليوم.", "حرّك كل صورة أو ضع عليها علامة عند إنهائها.", "إذا تغيّر شيء، غيّرا الصورة معًا مع الشرح."],
    },
    guidance: { en: "Show changes before they happen whenever you can.", ar: "أظهر التغييرات قبل حدوثها كلما أمكن." },
    record: { en: "How the day went and any changes that were hard.", ar: "كيف مرّ اليوم وأي تغييرات كانت صعبة." },
  },
  {
    key: "choice-time", focus: "communication", minutes: 5, difficulty: 1, ages: [2, 8],
    title: { en: "Two-choice moments", ar: "لحظات الاختيار بين أمرين" },
    objective: { en: "Practise asking for things in any way that works for your child.", ar: "التدرّب على طلب الأشياء بأي طريقة تناسب طفلك." },
    materials: { en: ["Two snacks or toys"], ar: ["وجبتان خفيفتان أو لعبتان"] },
    steps: {
      en: ["Hold up two choices and name them.", "Wait a few seconds for your child to point, look, sign or say which one.", "Give the chosen item straight away and name it again."],
      ar: ["ارفع خيارين وسمِّهما.", "انتظر بضع ثوانٍ ليشير طفلك أو ينظر أو يستخدم إشارة أو يقول ما يريد.", "أعطه ما اختاره فورًا وسمِّه مرة أخرى."],
    },
    guidance: { en: "Every way of communicating counts. Wait patiently.", ar: "كل طريقة للتواصل مهمة. انتظر بصبر." },
    record: { en: "How your child chose (pointing, words, signs).", ar: "كيف اختار طفلك (إشارة، كلمات، إيماءات)." },
  },
  {
    key: "story-in-three", focus: "communication", minutes: 10, difficulty: 2, ages: [4, 12],
    title: { en: "Tell it in three pictures", ar: "احكِها في ثلاث صور" },
    objective: { en: "Put events in order and talk about them.", ar: "ترتيب الأحداث والتحدّث عنها." },
    materials: { en: ["Three photos from your day or drawings"], ar: ["ثلاث صور من يومكما أو رسومات"] },
    steps: {
      en: ["Lay out three pictures of something you did.", "Your child puts them in order: first, next, last.", "Ask them to tell you what happened, using the pictures."],
      ar: ["ضع ثلاث صور لشيء فعلتماه.", "يرتّبها طفلك: أولًا، ثم، أخيرًا.", "اطلب منه أن يحكي ما حدث مستعينًا بالصور."],
    },
    guidance: { en: "Repeat back what they say and add one word.", ar: "ردّد ما يقوله وأضف كلمة واحدة." },
    record: { en: "Words or sentences your child used.", ar: "الكلمات أو الجمل التي استخدمها طفلك." },
  },
  {
    key: "balloon-breathing", focus: "regulation", minutes: 5, difficulty: 1, ages: [3, 12],
    title: { en: "Balloon breathing", ar: "تنفّس البالون" },
    objective: { en: "Learn a calming breath while already calm.", ar: "تعلّم تنفّس مهدّئ في وقت الهدوء." },
    materials: { en: ["None (a real balloon is optional)"], ar: ["لا شيء (البالون الحقيقي اختياري)"] },
    steps: {
      en: ["Sit together. Breathe in slowly through the nose while lifting your arms like a balloon growing.", "Breathe out slowly while lowering your arms.", "Do it three times. Practise daily when your child is calm, so it is familiar when upset."],
      ar: ["اجلسا معًا. خذ نفسًا بطيئًا من الأنف مع رفع الذراعين كبالون يكبر.", "أخرج النفس ببطء مع إنزال الذراعين.", "كرّرا ذلك ثلاث مرات. تدرّبا يوميًا وقت الهدوء ليصبح مألوفًا عند الانزعاج."],
    },
    guidance: { en: "Practise when calm first; do not teach it in the middle of a meltdown.", ar: "تدرّبا في وقت الهدوء أولًا، ولا تعلّمه في وسط نوبة الانزعاج." },
    record: { en: "Whether your child tried it at a hard moment.", ar: "هل جرّبه طفلك في لحظة صعبة." },
  },
  {
    key: "feelings-check", focus: "regulation", minutes: 5, difficulty: 2, ages: [4, 12],
    title: { en: "Feelings check-in", ar: "سؤال المشاعر" },
    objective: { en: "Name feelings and what helps.", ar: "تسمية المشاعر ومعرفة ما يساعد." },
    materials: { en: ["Faces drawn on paper: happy, sad, angry, worried, calm"], ar: ["وجوه مرسومة على ورق: سعيد، حزين، غاضب، قلق، هادئ"] },
    steps: {
      en: ["At a quiet time, ask your child to point to how they feel.", "Share how you feel too.", "Ask: \"What could help?\" and try one idea together."],
      ar: ["في وقت هادئ، اطلب من طفلك الإشارة إلى شعوره.", "شاركه شعورك أنت أيضًا.", "اسأل: \"ما الذي قد يساعد؟\" وجرّبا فكرة معًا."],
    },
    guidance: { en: "Accept every feeling. Help with what to do, not what to feel.", ar: "تقبّل كل شعور. ساعد في ما يمكن فعله، لا في ما يجب الشعور به." },
    record: { en: "Feelings named and ideas that helped.", ar: "المشاعر التي سُمّيت والأفكار التي ساعدت." },
  },
  {
    key: "turn-taking-game", focus: "social", minutes: 10, difficulty: 1, ages: [3, 10],
    title: { en: "My turn, your turn", ar: "دوري، دورك" },
    objective: { en: "Practise waiting and taking turns in play.", ar: "التدرّب على الانتظار وتبادل الأدوار في اللعب." },
    materials: { en: ["Blocks, a ball or a simple board game"], ar: ["مكعّبات أو كرة أو لعبة لوحية بسيطة"] },
    steps: {
      en: ["Say \"my turn\" and take a short turn.", "Hand over and say \"your turn\".", "Keep turns short. Praise waiting."],
      ar: ["قل \"دوري\" وخذ دورًا قصيرًا.", "سلّم الدور وقل \"دورك\".", "اجعل الأدوار قصيرة، وامدح الانتظار."],
    },
    guidance: { en: "Add a sibling or friend when it goes well with you.", ar: "أضف أخًا أو صديقًا عندما ينجح الأمر معك." },
    record: { en: "Number of turns and how waiting went.", ar: "عدد الأدوار وكيف كان الانتظار." },
  },
  {
    key: "greeting-practice", focus: "social", minutes: 5, difficulty: 2, ages: [4, 12],
    title: { en: "Hello practice", ar: "التدرّب على التحية" },
    objective: { en: "Feel ready for greetings with family and visitors.", ar: "الاستعداد للتحية مع العائلة والزوار." },
    materials: { en: ["Toys or family members to role-play"], ar: ["ألعاب أو أفراد من العائلة لتمثيل الأدوار"] },
    steps: {
      en: ["Act out a visitor arriving with toys or family.", "Practise one greeting your child is comfortable with (wave, \"hello\", salam).", "Use it with a real visitor, and praise any try."],
      ar: ["مثّلا وصول زائر باستخدام الألعاب أو العائلة.", "تدرّبا على تحية واحدة يرتاح لها طفلك (تلويح، \"مرحبًا\"، السلام).", "استخدماها مع زائر حقيقي، وامدح أي محاولة."],
    },
    guidance: { en: "A wave counts. Never force eye contact or hugs.", ar: "التلويح يكفي. لا تفرض التواصل البصري أو العناق." },
    record: { en: "Which greeting your child used.", ar: "التحية التي استخدمها طفلك." },
  },
  {
    key: "teeth-routine", focus: "daily_living", minutes: 5, difficulty: 1, ages: [2, 10],
    title: { en: "Toothbrushing with pictures", ar: "تنظيف الأسنان بالصور" },
    objective: { en: "Do more of toothbrushing independently.", ar: "إنجاز جزء أكبر من تنظيف الأسنان باستقلالية." },
    materials: { en: ["Bloom brushing routine", "Toothbrush and paste"], ar: ["روتين تنظيف الأسنان في بلوم", "فرشاة ومعجون"] },
    steps: {
      en: ["Open the Bloom brushing routine on the bathroom shelf.", "Let your child do each step they can; help only with the rest.", "Note which steps needed help in practice notes."],
      ar: ["افتح روتين تنظيف الأسنان في بلوم على رف الحمّام.", "دع طفلك ينفّذ كل خطوة يستطيعها، وساعده في الباقي فقط.", "سجّل الخطوات التي احتاجت مساعدة في ملاحظات التدرّب."],
    },
    guidance: { en: "Use the same steps in the same order every day.", ar: "استخدم الخطوات نفسها بالترتيب نفسه كل يوم." },
    record: { en: "Steps done alone.", ar: "الخطوات المنجزة باستقلالية." },
  },
  {
    key: "snack-helper", focus: "daily_living", minutes: 10, difficulty: 2, ages: [4, 12],
    title: { en: "Make a simple snack", ar: "تحضير وجبة خفيفة" },
    objective: { en: "Practise a real kitchen task safely.", ar: "التدرّب على مهمة حقيقية في المطبخ بأمان." },
    materials: { en: ["Bread, a spread, a blunt knife, a plate"], ar: ["خبز، دهن، سكين غير حادة، صحن"] },
    steps: {
      en: ["Show each step once.", "Your child spreads, folds and puts it on the plate.", "Clean up together."],
      ar: ["اعرض كل خطوة مرة واحدة.", "يدهن طفلك الخبز ويطويه ويضعه في الصحن.", "نظّفا المكان معًا."],
    },
    guidance: { en: "Stay close; use only safe tools.", ar: "ابقَ قريبًا، واستخدم أدوات آمنة فقط." },
    record: { en: "What your child managed alone.", ar: "ما أنجزه طفلك وحده." },
  },
  {
    key: "helper-job", focus: "confidence", minutes: 5, difficulty: 1, ages: [3, 12],
    title: { en: "Family helper job", ar: "مهمة مساعد العائلة" },
    objective: { en: "Feel capable by owning a small daily job.", ar: "الشعور بالقدرة من خلال مهمة يومية صغيرة." },
    materials: { en: ["One small job (setting spoons, feeding a pet, watering a plant)"], ar: ["مهمة صغيرة (وضع الملاعق، إطعام حيوان أليف، سقي نبتة)"] },
    steps: {
      en: ["Choose one job together.", "Do it at the same time each day.", "Thank your child specifically: \"You put every spoon out.\""],
      ar: ["اختارا مهمة واحدة معًا.", "نفّذاها في الوقت نفسه كل يوم.", "اشكر طفلك بشكل محدّد: \"وضعت كل الملاعق\"."],
    },
    guidance: { en: "Specific praise builds confidence more than \"good job\".", ar: "المديح المحدّد يبني الثقة أكثر من \"أحسنت\" العامة." },
    record: { en: "Days the job was done and how it felt.", ar: "الأيام التي أُنجزت فيها المهمة وكيف كان الشعور." },
  },
  {
    key: "i-can-jar", focus: "confidence", minutes: 5, difficulty: 1, ages: [4, 12],
    title: { en: "\"I can\" jar", ar: "برطمان \"أستطيع\"" },
    objective: { en: "Notice and remember things your child can do.", ar: "ملاحظة ما يستطيع طفلك فعله وتذكّره." },
    materials: { en: ["A jar", "Paper slips"], ar: ["برطمان", "قصاصات ورق"] },
    steps: {
      en: ["Each evening, write one thing your child did today.", "Your child adds it to the jar.", "At the end of the week, read them together."],
      ar: ["كل مساء، اكتب شيئًا واحدًا فعله طفلك اليوم.", "يضعه طفلك في البرطمان.", "في نهاية الأسبوع، اقرآها معًا."],
    },
    guidance: { en: "Small things count: trying, sharing, being brave.", ar: "الأشياء الصغيرة مهمة: المحاولة، المشاركة، الشجاعة." },
    record: { en: "Slips added this week.", ar: "القصاصات المضافة هذا الأسبوع." },
  },
];

export function activity(key: string) {
  return ACTIVITIES.find((a) => a.key === key) || null;
}

/** Picks up to 2 activities per chosen focus area that suit the child's age (max 6). */
export function suggestPlan(focus: Focus[], ageYears: number | null): string[] {
  const picks: string[] = [];
  for (const f of focus.slice(0, 3)) {
    const fit = ACTIVITIES.filter((a) => a.focus === f && (ageYears === null || (ageYears >= a.ages[0] && ageYears <= a.ages[1])));
    picks.push(...fit.slice(0, 2).map((a) => a.key));
  }
  return picks.slice(0, 6);
}
