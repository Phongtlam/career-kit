// Parses an RSS 2.0 or Atom feed into plain, safe items. Plain JavaScript on purpose: the same file runs under Node in
// `pnpm feed:refresh` (no TypeScript loader needed) and is imported by the unit tests. Nothing here touches the network.
import { XMLParser } from "fast-xml-parser";

const DEFAULT_MAX_ITEMS = 20;
const DESCRIPTION_MAX = 280;
const TITLE_MAX = 200;
const ELLIPSIS = "…";
// The XML five, nbsp, and the HTML entities that show up in blog titles and summaries (accents, punctuation, symbols).
const NAMED_ENTITIES = {
  amp: "&", quot: '"', apos: "'", nbsp: " ", lt: "<", gt: ">",
  hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", sbquo: "‚", bdquo: "„", laquo: "«", raquo: "»",
  bull: "•", middot: "·", copy: "©", reg: "®", trade: "™", deg: "°", plusmn: "±", times: "×", divide: "÷", euro: "€", pound: "£", yen: "¥", cent: "¢",
  sect: "§", para: "¶", dagger: "†", larr: "←", rarr: "→", uarr: "↑", darr: "↓", hearts: "♥", frac12: "½", frac14: "¼", frac34: "¾", shy: "",
  iexcl: "¡", iquest: "¿", szlig: "ß", ntilde: "ñ", Ntilde: "Ñ", ccedil: "ç", Ccedil: "Ç", oslash: "ø", Oslash: "Ø", aring: "å", Aring: "Å", aelig: "æ", AElig: "Æ",
  agrave: "à", aacute: "á", acirc: "â", atilde: "ã", auml: "ä", egrave: "è", eacute: "é", ecirc: "ê", euml: "ë", igrave: "ì", iacute: "í", icirc: "î", iuml: "ï",
  ograve: "ò", oacute: "ó", ocirc: "ô", otilde: "õ", ouml: "ö", ugrave: "ù", uacute: "ú", ucirc: "û", uuml: "ü", yacute: "ý", yuml: "ÿ",
  Agrave: "À", Aacute: "Á", Acirc: "Â", Atilde: "Ã", Auml: "Ä", Egrave: "È", Eacute: "É", Ecirc: "Ê", Euml: "Ë", Igrave: "Ì", Iacute: "Í", Icirc: "Î", Iuml: "Ï",
  Ograve: "Ò", Oacute: "Ó", Ocirc: "Ô", Otilde: "Õ", Ouml: "Ö", Ugrave: "Ù", Uacute: "Ú", Ucirc: "Û", Uuml: "Ü", Yacute: "Ý",
};
const ENTITY_LOOKUP = new Map(Object.entries(NAMED_ENTITIES));

/** Only absolute http(s) links survive; everything else (javascript:, data:, mailto:, relative) is dropped. */
export function safeHttpUrl(value) {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const decodeEntities = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body) => {
    if (body[0] === "#") {
      const code = body[1].toLowerCase() === "x" ? Number.parseInt(body.slice(2), 16) : Number.parseInt(body.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : " ";
    }
    return ENTITY_LOOKUP.get(body) ?? ENTITY_LOOKUP.get(body.toLowerCase()) ?? match;
  });

const stripBlocks = (html) => html.replace(/<(script|style)\b[^>]*>[\s\S]*?(<\/\1\s*>|$)/gi, " ").replace(/<!--[\s\S]*?(-->|$)/g, " ");
const stripTags = (html) => html.replace(/<\/?[a-z!][^>]*>?/gi, " ");

/** Plain text from possibly HTML (or entity-escaped HTML) input: no tags, no angle brackets, collapsed whitespace, optionally truncated. */
export function sanitizeText(input, max = Infinity) {
  let text = String(input ?? "");
  // Two passes: the first removes real markup, the second removes markup that was entity-escaped (&lt;script&gt;).
  for (let pass = 0; pass < 2; pass += 1) text = stripTags(stripBlocks(decodeEntities(text)));
  text = decodeEntities(text).replace(/[<>]/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - ELLIPSIS.length);
  const space = cut.lastIndexOf(" ");
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s,;:.-]+$/, "")}${ELLIPSIS}`;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ISO_DATE = /^\s*(\d{4})-(\d{2})-(\d{2})/;
const RFC822_DATE = /(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})/;
const pad = (n) => String(n).padStart(2, "0");
const isRealDate = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(y, m, 0)).getUTCDate();

/** YYYY-MM-DD exactly as the feed wrote it (in the date's own UTC offset); no conversion to UTC, so a late-evening post keeps its day. */
function toDate(value) {
  const text = typeof value === "string" ? value : "";
  const iso = ISO_DATE.exec(text);
  if (iso && isRealDate(+iso[1], +iso[2], +iso[3])) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const rfc = RFC822_DATE.exec(text);
  const month = rfc ? MONTHS.indexOf(rfc[2].toLowerCase()) + 1 : 0;
  if (rfc && month && isRealDate(+rfc[3], month, +rfc[1])) return `${rfc[3]}-${pad(month)}-${pad(+rfc[1])}`;
  return undefined;
}

/** fast-xml-parser gives a string, an object with #text, or an array; reduce to text. */
function textOf(node) {
  if (node === undefined || node === null) return "";
  if (Array.isArray(node)) return textOf(node[0]);
  if (typeof node === "object") return textOf(node["#text"]);
  return String(node);
}

function atomLink(links) {
  const list = [links].flat().filter(Boolean);
  const alternate = list.find((l) => typeof l === "object" && (!l["@_rel"] || l["@_rel"] === "alternate"));
  return typeof alternate === "object" ? alternate["@_href"] : undefined;
}

function rssItem(item) {
  return {
    title: item.title,
    url: textOf(item.link) || textOf(item.guid),
    date: item.pubDate ?? item["dc:date"],
    description: item.description ?? item["content:encoded"],
  };
}

function atomEntry(entry) {
  return { title: entry.title, url: atomLink(entry.link), date: entry.published ?? entry.updated, description: entry.summary ?? entry.content };
}

function normalise(raw) {
  const url = safeHttpUrl(raw.url);
  const date = toDate(textOf(raw.date));
  const title = sanitizeText(textOf(raw.title), TITLE_MAX);
  if (!url || !date || !title) return undefined;
  return { title, url, date, description: sanitizeText(textOf(raw.description), DESCRIPTION_MAX) };
}

const asList = (value) => (value === undefined ? [] : [value].flat());

/** Items of an RSS 2.0 or Atom document, newest first, at most `max`. Returns [] for anything that is not a feed. */
export function parseFeed(xml, { max = DEFAULT_MAX_ITEMS } = {}) {
  let doc;
  try {
    doc = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", processEntities: true, trimValues: true, parseTagValue: false, parseAttributeValue: false }).parse(String(xml ?? ""));
  } catch {
    return [];
  }
  const raws = [...asList(doc?.rss?.channel?.item).map(rssItem), ...asList(doc?.feed?.entry).map(atomEntry)];
  return raws
    .map(normalise)
    .filter((item) => item !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    .slice(0, max);
}
