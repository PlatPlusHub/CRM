/*
 * A money amount in words, as an Egyptian quotation, invoice or receipt ends ("Only ... " / "فقط ... لا غير"). The
 * Arabic follows the counted noun: one and two carry no number, 3 to 10 take the plural, 11 to 99 the accusative
 * singular, a round hundred or thousand the singular.
 */

const EN_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const EN_TENS = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const EN_SCALES = ["", "thousand", "million", "billion"];

/** 0 to 999 billion and more: anything the scales cannot name is not written in words. */
const LIMIT = 1e12;

/** The number's groups of three digits, lowest first. */
function groups(value: number) {
  const parts: number[] = [];
  for (let rest = value; rest > 0; rest = Math.floor(rest / 1000)) parts.push(rest % 1000);
  return parts;
}

function englishGroup(value: number): string {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  const tail = rest < 20 ? EN_ONES[rest] : EN_TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${EN_ONES[rest % 10]}` : "");
  return [hundreds ? `${EN_ONES[hundreds]} hundred` : "", rest ? tail : ""].filter(Boolean).join(" and ");
}

function english(value: number) {
  if (value === 0) return EN_ONES[0];
  return groups(value)
    .map((part, scale) => (part ? `${englishGroup(part)} ${EN_SCALES[scale]}`.trim() : ""))
    .filter(Boolean)
    .reverse()
    .join(" ");
}

/** An Arabic noun as it is counted: one, two, three to ten, eleven to ninety-nine; and whether it is feminine. */
type Noun = { one: string; two: string; few: string; many: string; feminine?: true };

const AR_MASCULINE = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
const AR_FEMININE = ["", "واحدة", "اثنتان", "ثلاث", "أربع", "خمس", "ست", "سبع", "ثمان", "تسع", "عشر"];
const AR_TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const AR_HUNDREDS = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
const AR_SCALES: Noun[] = [
  { one: "ألف", two: "ألفان", few: "آلاف", many: "ألفًا" },
  { one: "مليون", two: "مليونان", few: "ملايين", many: "مليونًا" },
  { one: "مليار", two: "ملياران", few: "مليارات", many: "مليارًا" },
];

function arabicBelowHundred(value: number, feminine = false) {
  const ones = feminine ? AR_FEMININE : AR_MASCULINE;
  if (value <= 10) return ones[value];
  if (value === 11) return feminine ? "إحدى عشرة" : "أحد عشر";
  if (value === 12) return feminine ? "اثنتا عشرة" : "اثنا عشر";
  if (value < 20) return `${ones[value - 10]} ${feminine ? "عشرة" : "عشر"}`;
  const unit = value % 10;
  const first = unit === 1 && feminine ? "إحدى" : ones[unit];
  return [first, AR_TENS[Math.floor(value / 10)]].filter(Boolean).join(" و");
}

/** A dual followed straight by its noun loses its last letter: "مائتا جنيه", not "مائتان جنيه". */
const beforeNoun = (words: string) => words.replace(/(مائت|ألف|مليون|مليار)ان$/, "$1ا");

/** A whole number and its noun: "ثلاثة آلاف وخمسمائة جنيه مصري". */
function arabic(value: number, noun: Noun): string {
  if (value === 0) return `صفر ${noun.one}`;
  if (value === 1) return `${noun.one} ${noun.feminine ? "واحدة" : "واحد"}`;
  if (value === 2) return noun.two;
  const parts = groups(value)
    .map((part, scale) => {
      if (part === 0) return "";
      if (scale === 0) return arabicGroup(part, noun.feminine);
      const name = AR_SCALES[scale - 1];
      return part === 1 ? name.one : part === 2 ? name.two : `${beforeNoun(arabicGroup(part))} ${counted(part, name)}`;
    })
    .filter(Boolean)
    .reverse();
  return `${beforeNoun(parts.join(" و"))} ${counted(value, noun)}`;
}

function arabicGroup(value: number, feminine?: boolean) {
  return [AR_HUNDREDS[Math.floor(value / 100)], arabicBelowHundred(value % 100, feminine)].filter(Boolean).join(" و");
}

/** The form a noun takes after its number: the last two digits decide. */
function counted(value: number, noun: Noun) {
  const last = value % 100;
  return last >= 3 && last <= 10 ? noun.few : last >= 11 ? noun.many : noun.one;
}

/** A masculine Arabic noun with its nationality: "جنيه مصري", "جنيهان مصريان", "جنيهات مصرية", "جنيهًا مصريًا". */
const masculine = (one: string, few: string, of = ""): Noun => ({
  one: of ? `${one} ${of}` : one,
  two: of ? `${one}ان ${of}ان` : `${one}ان`,
  few: of ? `${few} ${of}ة` : few,
  many: of ? `${one}ًا ${of}ًا` : `${one}ًا`,
});

/** A feminine one, given without its last letter: "لير" and "تركي" make "ليرة تركية", "ليرتان تركيتان". */
const feminine = (stem: string, of = ""): Noun => ({
  one: of ? `${stem}ة ${of}ة` : `${stem}ة`,
  two: of ? `${stem}تان ${of}تان` : `${stem}تان`,
  few: of ? `${stem}ات ${of}ة` : `${stem}ات`,
  many: of ? `${stem}ة ${of}ة` : `${stem}ة`,
  feminine: true,
});

type Currency = { en: [one: string, many: string]; enMinor: [one: string, many: string]; ar: Noun; arMinor: Noun; decimals?: 0 | 3 };

const dollar = (en: string, ar: string): Currency => ({
  en: [`${en} dollar`, `${en} dollars`],
  enMinor: ["cent", "cents"],
  ar: masculine("دولار", "دولارات", ar),
  arMinor: masculine("سنت", "سنتات"),
});
const fils = masculine("فلس", "فلوس");
const dinar = (en: string, ar: string): Currency => ({
  en: [`${en} dinar`, `${en} dinars`],
  enMinor: ["fils", "fils"],
  ar: masculine("دينار", "دنانير", ar),
  arMinor: fils,
  decimals: 3,
});
const piastre = masculine("قرش", "قروش");

/** Every currency the database's list holds (public.currencies). */
const CURRENCIES: Record<string, Currency> = {
  EGP: { en: ["Egyptian pound", "Egyptian pounds"], enMinor: ["piastre", "piastres"], ar: masculine("جنيه", "جنيهات", "مصري"), arMinor: piastre },
  SAR: { en: ["Saudi riyal", "Saudi riyals"], enMinor: ["halala", "halalas"], ar: masculine("ريال", "ريالات", "سعودي"), arMinor: feminine("هلل") },
  AED: { en: ["UAE dirham", "UAE dirhams"], enMinor: ["fils", "fils"], ar: masculine("درهم", "دراهم", "إماراتي"), arMinor: fils },
  QAR: { en: ["Qatari riyal", "Qatari riyals"], enMinor: ["dirham", "dirhams"], ar: masculine("ريال", "ريالات", "قطري"), arMinor: masculine("درهم", "دراهم") },
  OMR: { en: ["Omani rial", "Omani rials"], enMinor: ["baisa", "baisas"], ar: masculine("ريال", "ريالات", "عماني"), arMinor: feminine("بيس"), decimals: 3 },
  KWD: dinar("Kuwaiti", "كويتي"),
  BHD: dinar("Bahraini", "بحريني"),
  JOD: dinar("Jordanian", "أردني"),
  USD: dollar("US", "أمريكي"),
  AUD: dollar("Australian", "أسترالي"),
  CAD: dollar("Canadian", "كندي"),
  EUR: {
    en: ["euro", "euros"],
    enMinor: ["cent", "cents"],
    ar: { one: "يورو", two: "اثنان يورو", few: "يورو", many: "يورو" },
    arMinor: masculine("سنت", "سنتات"),
  },
  GBP: { en: ["pound sterling", "pounds sterling"], enMinor: ["penny", "pence"], ar: masculine("جنيه", "جنيهات", "إسترليني"), arMinor: masculine("بنس", "بنسات") },
  CHF: { en: ["Swiss franc", "Swiss francs"], enMinor: ["centime", "centimes"], ar: masculine("فرنك", "فرنكات", "سويسري"), arMinor: masculine("سنتيم", "سنتيمات") },
  CNY: { en: ["Chinese yuan", "Chinese yuan"], enMinor: ["fen", "fen"], ar: masculine("يوان", "يوانات", "صيني"), arMinor: masculine("فن", "فنات") },
  INR: { en: ["Indian rupee", "Indian rupees"], enMinor: ["paisa", "paise"], ar: feminine("روبي", "هندي"), arMinor: feminine("بيس") },
  JPY: { en: ["Japanese yen", "Japanese yen"], enMinor: ["sen", "sen"], ar: masculine("ين", "ينات", "ياباني"), arMinor: masculine("سن", "سنات"), decimals: 0 },
  TRY: { en: ["Turkish lira", "Turkish liras"], enMinor: ["kurus", "kurus"], ar: feminine("لير", "تركي"), arMinor: piastre },
};

/**
 * The amount in words in both languages, or null for a currency this list does not name, a negative amount or one past
 * the scales: the printed figure then stands alone, never beside wrong words.
 */
export function amountInWords(amount: number, code: string | null | undefined): { en: string; ar: string } | null {
  const currency = code ? CURRENCIES[code] : undefined;
  if (!currency || !Number.isFinite(amount) || amount < 0 || amount >= LIMIT) return null;
  const unit = 10 ** (currency.decimals ?? 2);
  const total = Math.round(amount * unit);
  const major = Math.floor(total / unit);
  const minor = total % unit;
  const [first, ...rest] = [
    ...(major || !minor ? [`${english(major)} ${currency.en[major === 1 ? 0 : 1]}`] : []),
    ...(minor ? [`${english(minor)} ${currency.enMinor[minor === 1 ? 0 : 1]}`] : []),
  ].join(" and ");
  return {
    en: `${first.toUpperCase()}${rest.join("")} only`,
    ar: `فقط ${[...(major || !minor ? [arabic(major, currency.ar)] : []), ...(minor ? [arabic(minor, currency.arMinor)] : [])].join(" و")} لا غير`,
  };
}
