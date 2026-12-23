import { zonedDay } from "@/lib/crm-params";

/*
 * The two machine-readable lines at the foot of a passport's picture page (ICAO Doc 9303 part 4,
 * TD3): 44 signs each, `<` for an empty place, and check digits over the number, the birth date and
 * the expiry date. Those digits decide what is accepted here. Names and nationality have none, so
 * they are taken only when both lines name the same country, and a person checks every field.
 */

/** What the lines said; "" for a detail that could not be confirmed. */
export interface PassportDetails {
  firstName: string;
  familyName: string;
  birthDate: string;
  /** Two letters, as the country list holds it. */
  nationality: string;
  passportNumber: string;
  passportExpiry: string;
}

/** Every ISO 3166-1 country, its three letters and then its two. */
const ISO = `
  ABWAW AFGAF AGOAO AIAAI ALAAX ALBAL ANDAD AREAE ARGAR ARMAM ASMAS ATAAQ ATFTF ATGAG AUSAU AUTAT AZEAZ BDIBI
  BELBE BENBJ BESBQ BFABF BGDBD BGRBG BHRBH BHSBS BIHBA BLMBL BLRBY BLZBZ BMUBM BOLBO BRABR BRBBB BRNBN BTNBT
  BVTBV BWABW CAFCF CANCA CCKCC CHECH CHLCL CHNCN CIVCI CMRCM CODCD COGCG COKCK COLCO COMKM CPVCV CRICR CUBCU
  CUWCW CXRCX CYMKY CYPCY CZECZ DEUDE DJIDJ DMADM DNKDK DOMDO DZADZ ECUEC EGYEG ERIER ESHEH ESPES ESTEE ETHET
  FINFI FJIFJ FLKFK FRAFR FROFO FSMFM GABGA GBRGB GEOGE GGYGG GHAGH GIBGI GINGN GLPGP GMBGM GNBGW GNQGQ GRCGR
  GRDGD GRLGL GTMGT GUFGF GUMGU GUYGY HKGHK HMDHM HNDHN HRVHR HTIHT HUNHU IDNID IMNIM INDIN IOTIO IRLIE IRNIR
  IRQIQ ISLIS ISRIL ITAIT JAMJM JEYJE JORJO JPNJP KAZKZ KENKE KGZKG KHMKH KIRKI KNAKN KORKR KWTKW LAOLA LBNLB
  LBRLR LBYLY LCALC LIELI LKALK LSOLS LTULT LUXLU LVALV MACMO MAFMF MARMA MCOMC MDAMD MDGMG MDVMV MEXMX MHLMH
  MKDMK MLIML MLTMT MMRMM MNEME MNGMN MNPMP MOZMZ MRTMR MSRMS MTQMQ MUSMU MWIMW MYSMY MYTYT NAMNA NCLNC NERNE
  NFKNF NGANG NICNI NIUNU NLDNL NORNO NPLNP NRUNR NZLNZ OMNOM PAKPK PANPA PCNPN PERPE PHLPH PLWPW PNGPG POLPL
  PRIPR PRKKP PRTPT PRYPY PSEPS PYFPF QATQA REURE ROURO RUSRU RWARW SAUSA SDNSD SENSN SGPSG SGSGS SHNSH SJMSJ
  SLBSB SLESL SLVSV SMRSM SOMSO SPMPM SRBRS SSDSS STPST SURSR SVKSK SVNSI SWESE SWZSZ SXMSX SYCSC SYRSY TCATC
  TCDTD TGOTG THATH TJKTJ TKLTK TKMTM TLSTL TONTO TTOTT TUNTN TURTR TUVTV TWNTW TZATZ UGAUG UKRUA UMIUM URYUY
  USAUS UZBUZ VATVA VCTVC VENVE VGBVG VIRVI VNMVN VUTVU WLFWF WSMWS XKKXK YEMYE ZAFZA ZMBZM ZWEZW
`;

/** The passport codes that are not ISO's: Germany's one letter, the kinds of British national, Kosovo. */
const OTHERS = "D:DE GBD:GB GBN:GB GBO:GB GBP:GB GBS:GB RKS:XK";

/** Codes a passport may carry that name no country: organisations, refugees, stateless persons. */
const NO_COUNTRY = "EUE UNA UNK UNO XOM XPO XXA XXB XXC XXX";

const COUNTRIES = new Map<string, string>([
  ...ISO.trim().split(/\s+/).map((pair): [string, string] => [pair.slice(0, 3), pair.slice(3)]),
  ...OTHERS.split(" ").map((pair) => pair.split(":") as [string, string]),
  ...NO_COUNTRY.split(" ").map((code): [string, string] => [code, ""]),
]);

/** What a reader takes for a letter where only a digit can stand, and the other way round. */
const DIGITS: Record<string, string> = {
  O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", B: "8", G: "6", A: "4", T: "7",
};
const LETTERS: Record<string, string> = { 0: "O", 1: "I", 2: "Z", 4: "A", 5: "S", 6: "G", 8: "B" };

const swap = (text: string, signs: Record<string, string>) =>
  [...text].map((sign) => signs[sign] ?? sign).join("");
const digits = (text: string) => swap(text, DIGITS);
const letters = (text: string) => swap(text, LETTERS);
const trimmed = (text: string) => text.replace(/<+$/, "");

/** The check digit of a run of signs: weights 7, 3, 1; A is 10; an empty place is 0. */
export function checkDigit(text: string): string {
  const sum = [...text].reduce((total, sign, at) => {
    const value = sign === "<" ? 0 : /\d/.test(sign) ? Number(sign) : sign.charCodeAt(0) - 55;
    return total + value * [7, 3, 1][at % 3];
  }, 0);
  return String(sum % 10);
}

/**
 * The document number: as read when its check digit agrees, otherwise the one reading of its O and 0
 * signs that does. "" when several would, or when it keeps a letter O: issuers avoid that letter, and
 * two of them can cancel out another sign's misreading. null when none does.
 */
function documentNumber(read: string, check: string): string | null {
  const agrees = (text: string) => /^[A-Z0-9]+<*$/.test(text) && checkDigit(text) === check;
  // One sign too many is a doubled O or 0: the reader gave both.
  const texts =
    read.length === 9
      ? [read]
      : [...read].flatMap((_, at) =>
          /^[O0]{2}$/.test(read.slice(at, at + 2)) ? [read.slice(0, at) + read.slice(at + 1)] : [],
        );
  if (read.length === 9 && agrees(read) && !read.includes("O")) return trimmed(read);

  const found = new Set<string>();
  for (const text of texts) {
    const spots = [...text].flatMap((sign, at) => (/[O0]/.test(sign) ? [at] : []));
    if (spots.length > 5) continue;
    for (let choice = 0; choice < 1 << spots.length; choice++) {
      const signs = [...text];
      spots.forEach((at, bit) => (signs[at] = (choice >> bit) & 1 ? "O" : "0"));
      if (agrees(signs.join(""))) found.add(trimmed(signs.join("")));
    }
  }
  if (found.size === 0) return null;
  const [number] = found;
  return found.size === 1 && !number.includes("O") ? number : "";
}

/** Six digits as a day, or null when there is no such day. A birth is never in the future. */
function day(text: string, today: string, birth: boolean): string | null {
  const rest = `${text.slice(0, 2)}-${text.slice(2, 4)}-${text.slice(4)}`;
  const date = birth && `20${rest}` > today ? `19${rest}` : `20${rest}`;
  const time = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(time.getTime()) && time.toISOString().startsWith(date) ? date : null;
}

type Second = Pick<PassportDetails, "birthDate" | "passportNumber" | "passportExpiry"> & {
  country: string;
  /** What the last check digit covers, up to the expiry date, and what this line shows after it. */
  covered: string;
  rest: string;
};

/** Whether the last check digit agrees, over the number, both dates and `rest`, the holder's own number. */
const agreesOverall = (covered: string, rest: string) =>
  /^[A-Z0-9<]{15}[A-Z0-9]/.test(rest) && checkDigit(covered + rest.slice(0, 15)) === digits(rest[15]);

/** The second line: found by a real country code with a birth and an expiry date that check out. */
function secondLine(line: string, today: string): Second | null {
  // A picture's edge can put up to four signs before the number.
  for (let at = 10; at <= 14 && at + 18 <= line.length; at++) {
    const country = trimmed(letters(line.slice(at, at + 3)));
    const birth = digits(line.slice(at + 3, at + 10));
    const expiry = digits(line.slice(at + 11, at + 18));
    const dated = [birth, expiry].every(
      (text) => /^\d{7}$/.test(text) && checkDigit(text.slice(0, 6)) === text[6],
    );
    if (!COUNTRIES.has(country) || !dated) continue;

    const birthDate = day(birth.slice(0, 6), today, true);
    const passportExpiry = day(expiry.slice(0, 6), today, false);
    if (!birthDate || !passportExpiry) continue;

    for (const from of [at - 10, at - 11]) {
      if (from < 0) continue;
      const check = digits(line[at - 1]);
      const passportNumber = documentNumber(line.slice(from, at - 1), check);
      if (passportNumber === null) continue;
      const covered = passportNumber.padEnd(9, "<") + check + birth + expiry;
      return { country, birthDate, passportExpiry, passportNumber, covered, rest: line.slice(at + 18) };
    }
  }
  return null;
}

/**
 * The first line of a passport this country issued: the family name, two empty places and the given
 * names. No check digit covers a name, so one with an unread sign stays empty, and both do when the
 * empty places were not all read as empty: a picture that poor misreads names too.
 */
function firstLine(line: string, country: string) {
  const issued = [...line.matchAll(/(?=[P?][A-Z<?](...))/g)].find(
    ([, code]) => trimmed(letters(code)) === country,
  );
  if (!issued) return null;
  const rest = letters(line.slice(issued.index + 5, issued.index + 44));
  // Three empty places in a row end the names.
  const [names] = rest.split("<<<");
  const clear = rest.includes("<<") && /^<*$/.test(rest.slice(names.length));
  const [family, given = ""] = clear ? trimmed(names).split("<<") : [""];
  const spaced = (text: string) => (text.includes("?") ? "" : text.replace(/</g, " ").trim());
  return { familyName: spaced(family), firstName: spaced(given) };
}

/** The lines in a text: a hardware reader joins the two, and a phone may print the empty places as « or ‹. */
function linesOf(text: string): string[] {
  return text
    .toUpperCase()
    .replace(/«/g, "<<")
    .replace(/‹/g, "<")
    .split(/\r?\n/)
    .map((line) => line.replace(/[^A-Z0-9<?]/g, ""))
    .flatMap((line) => (line.length >= 80 ? [line.slice(0, 44), line.slice(44)] : [line]))
    .filter((line) => line.length > 20)
    .reverse();
}

/**
 * The details in the text of a passport's machine-readable lines, or null when they do not check
 * out. `placed` is a second reading of the same picture, sign by sign on the line's fixed pitch,
 * and the only one trusted for names: in the first, empty places are taken for letters.
 */
export function readPassport(
  text: string,
  placed = "",
  today = zonedDay(new Date().toISOString()),
): PassportDetails | null {
  const read = linesOf(text);
  const onPitch = linesOf(placed);

  const found = (lines: string[]) => lines.flatMap((line) => secondLine(line, today) ?? []);
  const [asText, asPlaced] = [found(read), found(onPitch)];
  const seconds = [...asText, ...asPlaced];
  if (!seconds.length) return null;

  // A number whose signs moved, one lost and another put in, can pass its own check digit. So it is
  // taken only when the line's last check digit agrees too, in either reading as the first often
  // garbles the empty places before it, or when both readings give the same number. Two confirmed
  // numbers that differ settle nothing: no check digit tells an A from a K.
  const confirmed = seconds.filter(
    ({ covered, passportNumber }) =>
      seconds.some(({ rest }) => agreesOverall(covered, rest)) ||
      [asText, asPlaced].every((one) => one.some((other) => other.passportNumber === passportNumber)),
  );
  const sure = confirmed.every((one) => one.passportNumber === confirmed[0].passportNumber)
    ? confirmed[0]
    : undefined;
  const { country, birthDate, passportExpiry } = sure ?? seconds[0];
  const names = (placed ? onPitch : read)
    .map((line) => firstLine(line, country))
    .find((first) => first !== null);
  return {
    birthDate,
    passportExpiry,
    passportNumber: sure?.passportNumber ?? "",
    firstName: names?.firstName ?? "",
    familyName: names?.familyName ?? "",
    nationality: names ? (COUNTRIES.get(country) ?? "") : "",
  };
}
