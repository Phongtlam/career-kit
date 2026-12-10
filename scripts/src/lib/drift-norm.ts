// Tolerant comparison helpers for drift: text, company names, dates, phones and urls reduced to comparable keys.

// Month names of English, German, French, Spanish, Portuguese, Dutch and Italian, keyed by their first four (then three)
// letters with accents removed: "Sept.", "Mär", "Mai", "juin", "dic" all resolve.
const MONTH_KEYS: Record<string, number> = {
  jan: 1, gen: 1, ene: 1, feb: 2, fev: 2, mar: 3, mrt: 3, mars: 3, maar: 3, apr: 4, avr: 4, abr: 4,
  may: 5, mai: 5, mei: 5, mag: 5, mayo: 5, maio: 5, jun: 6, juin: 6, juni: 6, giu: 6, jul: 7, juil: 7, juli: 7, lug: 7,
  aug: 8, ago: 8, aou: 8, sep: 9, sept: 9, set: 9, oct: 10, okt: 10, ott: 10, out: 10, nov: 11, dec: 12, dez: 12, dic: 12,
};
const OPEN_END = "open";
/** Words for a role that has not ended, accents removed (English, German, French, Spanish, Portuguese, Dutch, Italian). */
export const OPEN_WORD_LIST = ["present", "current", "now", "ongoing", "today", "heute", "aktuell", "actuel", "actualidad", "actual", "atual", "presente", "heden", "oggi"];
export const OPEN_WORDS = new Set(OPEN_WORD_LIST);
/** Regex alternation of the open-end words (with the accented French spelling). */
export const OPEN_WORDS_PATTERN = [...OPEN_WORD_LIST, "présent"].join("|");
const COMPANY_SUFFIXES = new Set(["inc", "incorporated", "llc", "ltd", "limited", "corp", "corporation", "co", "company", "gmbh", "plc", "ag", "sa", "bv", "pty", "llp", "lp"]);
const MIN_PHONE_DIGITS = 6;

/** Lower case, accents and punctuation removed, "+" and "#" kept as words (C++ is not C), whitespace collapsed. */
export function normText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\+/g, " plus ")
    .replace(/#/g, " sharp ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Like normText with the spaces removed, so "Front-End" and "Frontend" agree. */
export const compactKey = (value: string): string => normText(value).replace(/ /g, "");

/** A company name without legal suffixes (Inc, LLC, GmbH...) and a leading "the". */
export function companyKey(value: string): string {
  const words = normText(value).split(" ").filter(Boolean);
  while (words.length > 1 && COMPANY_SUFFIXES.has(words.at(-1)!)) words.pop();
  if (words.length > 1 && words[0] === "the") words.shift();
  return words.join("");
}

const plain = (value: string): string => value.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase();
const monthNumber = (name: string): number | undefined => {
  const key = plain(name).replace(/\.$/, "");
  return MONTH_KEYS[key.slice(0, 4)] ?? MONTH_KEYS[key.slice(0, 3)];
};
const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM", "YYYY", "open" (present, current...) or undefined when empty or unreadable. Days are ignored. */
export function normalizeDate(raw: string | undefined): string | undefined {
  const text = raw?.trim();
  if (!text) return undefined;
  if (OPEN_WORDS.has(plain(text))) return OPEN_END;
  const iso = /^(\d{4})(?:-(\d{1,2}))?(?:-\d{1,2})?$/.exec(text);
  if (iso) return iso[2] ? `${iso[1]}-${pad(Number(iso[2]))}` : iso[1];
  const slash = /^(\d{1,2})\/(\d{4})$/.exec(text);
  if (slash) return `${slash[2]}-${pad(Number(slash[1]))}`;
  const named = /^(\p{L}{3,10})\.?,?\s+(\d{4})$/u.exec(text);
  const month = named ? monthNumber(named[1]!) : undefined;
  return named && month ? `${named[2]}-${pad(month)}` : undefined;
}

/** Equal when both are open or both unknown, or the year (and the month when both have one) agree. */
export function sameDate(a: string | undefined, b: string | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  if (a === OPEN_END || b === OPEN_END) return a === b;
  return a.slice(0, 4) === b.slice(0, 4) && (a.length < 7 || b.length < 7 || a === b);
}

/** An end date that is empty means the role is still open. */
export const normalizeEnd = (raw: string | undefined): string => normalizeDate(raw) ?? OPEN_END;

export const digitsOf = (value: string): string => value.replace(/\D/g, "");

/** Phones agree when their digits are equal or one is the other with a country code. */
export function samePhone(a: string, b: string): boolean {
  const [x, y] = [digitsOf(a), digitsOf(b)];
  if (x.length < MIN_PHONE_DIGITS || y.length < MIN_PHONE_DIGITS) return x === y;
  return x === y || x.endsWith(y) || y.endsWith(x);
}

/** A url without scheme, "www.", query-free trailing slash and case. */
export const urlKey = (value: string): string =>
  value.trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");
