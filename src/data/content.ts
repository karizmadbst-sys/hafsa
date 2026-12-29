import type { BookPageData } from "../types";

export const SCENE_ASSETS = {
  coverGarden: "/src/assets/images/cover_sakura_garden_1798405751911.jpg",
  roseRoom: "/src/assets/images/rose_room_backdrop_1798405751476.jpg",
  pageOne: "/src/assets/images/book_page_one_1798405752235.jpg",
  pageTwo: "/src/assets/images/book_page_two_1798405751979.jpg",
  pageThree: "/src/assets/images/book_page_three_1798405753505.jpg",
  pageFour: "/src/assets/images/book_page_four_1798405753677.jpg",
} as const;

export const BOOK_PAGES: BookPageData[] = [
  {
    id: 1,
    chapterLabelEn: "Page I",
    chapterLabelAr: "الصفحة الأولى",
    titleEn: "Before the Day Arrives",
    titleAr: "قبل أن يحين اليوم المنتظر",
    bodyEn:
      "Dear Hafsa,\nI know your birthday hasn't arrived yet, but I couldn't wait to make you smile. So I prepared something special just for you.",
    bodyAr:
      "عزيزتي حفصة،\nأعلم أن عيد ميلادكِ لم يحن بعد، لكنني لم أستطع الانتظار لأرى ابتسامتكِ. لذلك أعددتُ لكِ شيئاً خاصاً لكِ وحدكِ.",
    footnoteEn: "Written beneath the first blossoms",
    footnoteAr: "كُتبت تحت أول أزهار الكرز",
    imageUrl: SCENE_ASSETS.pageOne,
    imageAlt: "Anime young man in ivory and blush-pink suit beside sunlit sakura branch and ribbon gift box",
  },
  {
    id: 2,
    chapterLabelEn: "Page II",
    chapterLabelAr: "الصفحة الثانية",
    titleEn: "Quiet Magic",
    titleAr: "سحرٌ هادئ",
    bodyEn:
      "Some people make ordinary days feel magical. And today, I just wanted to remind you how special you are. ❤️",
    bodyAr:
      "بعض الناس يجعلون الأيام العادية تبدو ساحرة. واليوم، أردتُ فقط أن أذكّركِ كم أنتِ مميزة. ❤️",
    footnoteEn: "Every moment brightened by your grace",
    footnoteAr: "كل لحظة تشرق بلطفكِ",
    imageUrl: SCENE_ASSETS.pageTwo,
    imageAlt: "Anime girl Hafsa with long black hair in pink and white dress smiling under falling cherry blossoms",
  },
  {
    id: 3,
    chapterLabelEn: "Page III",
    chapterLabelAr: "الصفحة الثالثة",
    titleEn: "A New Year of Light",
    titleAr: "عامٌ جديد مليء بالنور",
    bodyEn:
      "May your new year be filled with happiness, beautiful surprises, endless smiles, and dreams coming true.",
    bodyAr:
      "أتمنى أن يكون عامكِ الجديد مليئاً بالسعادة، والمفاجآت الجميلة، والابتسامات التي لا تنتهي، والأحلام التي تتحقق.",
    footnoteEn: "Released with lanterns into the twilight sky",
    footnoteAr: "أُطلقت مع الفوانيس في سماء الغسق",
    imageUrl: SCENE_ASSETS.pageThree,
    imageAlt: "Starry twilight sky filled with glowing lanterns above a balcony of red and white roses",
  },
  {
    id: 4,
    chapterLabelEn: "Page IV",
    chapterLabelAr: "الصفحة الرابعة",
    titleEn: "Made From the Heart",
    titleAr: "هديةٌ من القلب",
    bodyEn:
      "Before your birthday arrives, I wanted to give you a little gift made with love, care, and a special place in my heart.",
    bodyAr:
      "قبل أن يصل عيد ميلادكِ، أردتُ أن أهديكِ هديةً صغيرة صُنعت بحبٍّ وعناية ومكانةٍ خاصة في قلبي.",
    footnoteEn: "Sealed with crimson roses and warmth",
    footnoteAr: "مختومةٌ بالورود الحمراء والدفء",
    imageUrl: SCENE_ASSETS.pageFour,
    imageAlt: "Crimson red rose bouquet wrapped in ivory lace beside a champagne-gold wax sealed envelope",
  },
];

export const SCENE_ORDER: Array<{
  id: "intro" | "rose" | "book" | "cinema" | "birthday" | "envelope";
  labelEn: string;
  labelAr: string;
}> = [
  { id: "intro", labelEn: "Cover", labelAr: "الغلاف" },
  { id: "rose", labelEn: "The Rose", labelAr: "تقديم الوردة" },
  { id: "book", labelEn: "Story Book", labelAr: "الكتاب" },
  { id: "cinema", labelEn: "3D Scenes", labelAr: "مشاهد 3D" },
  { id: "birthday", labelEn: "Celebration", labelAr: "الاحتفال" },
  { id: "envelope", labelEn: "Final Letter", labelAr: "المفاجأة الأخيرة" },
];

export const CINEMA_SCENES: import("../types").CinemaSceneMeta[] = [
  {
    id: "sakura",
    index: 1,
    shortEn: "Sakura",
    shortAr: "الكرز",
    titleEn: "Sakura Love Meeting",
    titleAr: "لقاء تحت أزهار الكرز",
    captionEn: "Beneath drifting cherry blossoms, two hearts find each other.",
    captionAr: "تحت أزهار الكرز المتساقطة، تلتقي الخطوات والقلوب بهدوء.",
    lines: [
      { en: "Spring arrives softly with every petal falling around Hafsa.", ar: "يأتي الربيع بهدوء مع كل بتلة تتساقط حول حفصة." },
      { en: "Two footsteps slow down beneath the glowing sakura arch.", ar: "تتباطأ الخطوات تحت قوس أزهار الكرز المضيء." },
      { en: "A warm smile, a gentle wave, and a moment worth keeping forever.", ar: "ابتسامة دافئة، وتلويحة لطيفة، ولحظة تستحق أن تبقى للأبد." },
    ],
    durationSec: 18,
    accentHex: "#F4A4BA",
  },
  {
    id: "moonlight",
    index: 2,
    shortEn: "Moonlight",
    shortAr: "القمر",
    titleEn: "Moonlight Walk",
    titleAr: "نزهة تحت ضوء القمر",
    captionEn: "Hand in hand across a silver bridge mirrored by the moon.",
    captionAr: "يداً بيد فوق جسرٍ رومانسي يعكس ضوء القمر على الماء.",
    lines: [
      { en: "The full moon paints a silver path across the calm river.", ar: "يرسم القمر طريقاً فضياً ناعماً فوق النهر الهادئ." },
      { en: "Walking side by side beneath warm lanterns and quiet stars.", ar: "يمشيان جنباً إلى جنب تحت الفوانيس الدافئة والنجوم." },
      { en: "Every quiet evening feels magical when shared with you, Hafsa.", ar: "كل مساء هادئ يبدو ساحراً بوجودكِ يا حفصة." },
    ],
    durationSec: 20,
    accentHex: "#B8D0FF",
  },
  {
    id: "dance",
    index: 3,
    shortEn: "Italian Dance",
    shortAr: "رقصة إيطالية",
    titleEn: "Romantic Italian Dance",
    titleAr: "رقصة إيطالية رومانسية",
    captionEn: "Warm piazza string lights, Mediterranean arches, and a close Italian waltz.",
    captionAr: "تحت أضواء الساحة الإيطالية والأقواس الدافئة، رقصة رومانسية قريبة.",
    lines: [
      { en: "He bows warmly beneath the Italian arches and extends his hand to Hafsa.", ar: "ينحني بلطف تحت الأقواس الإيطالية ويمد يده نحو حفصة." },
      { en: "Café lights glow above them as their romantic Italian dance begins.", ar: "تتلألأ أضواء الساحة فوقهما مع بداية الرقصة الإيطالية الرومانسية." },
      { en: "A timeless melody suspended in the warm Tuscan twilight.", ar: "لحنٌ إيطالي دافئ معلّق في سماء المساء." },
    ],
    durationSec: 22,
    accentHex: "#E5C88B",
  },
  {
    id: "wish",
    index: 4,
    shortEn: "Wish",
    shortAr: "الأمنية",
    titleEn: "Magical Wish",
    titleAr: "أمنية الفوانيس السحرية",
    captionEn: "Glowing lanterns rise from the serene lake carrying birthday wishes.",
    captionAr: "ترتفع الفوانيس المضيئة من البحيرة الساحرة حاملةً أجمل الأمنيات.",
    lines: [
      { en: "Together beside the lake, he lights their paper lantern with a gentle flame.", ar: "بجانب البحيرة، يشعلان الفانوس معاً بشعلةٍ دافئة وهادئة." },
      { en: "It blooms bright golden yellow, lighting up their smiles in the night.", ar: "يتحوّل الفانوس إلى لونٍ أصفر ذهبي متوهّج يضيء ابتسامتيهما في الليل." },
      { en: "They release their wish into the starry sky, glowing forever for Hafsa.", ar: "يطلقان الفانوس معاً نحو السماء المرصعة بالنجوم حاملاً أجمل أمنية لحفصة." },
    ],
    durationSec: 16,
    accentHex: "#FFD38A",
  },
  {
    id: "umbrella",
    index: 5,
    shortEn: "Umbrella",
    shortAr: "المطر",
    titleEn: "One Umbrella",
    titleAr: "مظلة واحدة تحت المطر",
    captionEn: "Soft evening rain, glowing streets, and warmth beneath one umbrella.",
    captionAr: "مطرٌ مسائي هادئ وأضواء متلألئة ودفء تحت مظلة واحدة.",
    lines: [
      { en: "Raindrops shimmer like pearls along the quiet city lanterns.", ar: "تتلألأ قطرات المطر كاللآلئ على أضواء المدينة الهادئة." },
      { en: "He opens his blush umbrella to shelter Hafsa from the rain.", ar: "يفتح مظلته الوردية ليشاركها مع حفصة ويحميها من المطر." },
      { en: "Even rainy evenings glow brighter when you walk together.", ar: "حتى الأمسيات الممطرة تزداد إشراقاً عند المشي معاً." },
    ],
    durationSec: 20,
    accentHex: "#9EC8F5",
  },
  {
    id: "fireworks",
    index: 6,
    shortEn: "Fireworks",
    shortAr: "الألعاب النارية",
    titleEn: "Birthday Fireworks",
    titleAr: "ألعاب نارية لعيد ميلاد حفصة",
    captionEn: "Candlelight, celebrations, and a blooming sky just for Hafsa.",
    captionAr: "شموع عيد الميلاد واحتفالٌ مضيء وسماء تتفتح بالورود الضوئية لحفصة.",
    lines: [
      { en: "Happy early birthday, Hafsa — the sky itself celebrates you tonight.", ar: "عيد ميلاد سعيد مقدماً يا حفصة — السماء تحتفل بكِ الليلة." },
      { en: "Make a wish by the pink and white cake as golden sparks bloom.", ar: "تمنّي أمنية عند الكعكة الوردية والبيضاء بينما تزهر الأضواء الذهبية." },
      { en: "Here is to a year of endless joy, laughter, and magic.", ar: "إلى عامٍ مليء بالفرح والضحكات والسحر الذي لا ينتهي." },
    ],
    durationSec: 24,
    accentHex: "#F58FB0",
  },
];
