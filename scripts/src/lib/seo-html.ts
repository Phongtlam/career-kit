// A small, forgiving HTML reader for seo-audit: no DOM, no JavaScript execution. It extracts only what the checks need
// (title, lang, meta and link tags, h1 count, images, JSON-LD bodies) and ignores script and style bodies and comments,
// so text inside a framework's inline payload is never mistaken for page content.

export interface MetaTag {
  /** `name` or `property`, lower-cased. */
  key: string;
  content: string;
}
export interface LinkTag {
  rel: string;
  type: string | undefined;
  href: string;
}
export interface ImageTag {
  src: string | undefined;
  /** undefined when the attribute is absent; an empty string is a valid decorative alt. */
  alt: string | undefined;
}
export interface ParsedPage {
  lang: string | undefined;
  title: string | undefined;
  metas: MetaTag[];
  links: LinkTag[];
  h1Count: number;
  images: ImageTag[];
  /** Raw text of every `<script type="application/ld+json">`. */
  jsonLd: string[];
}

const ATTRIBUTE = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const LD_JSON = /type\s*=\s*["']?application\/ld\+json/i;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const ENTITY = /&(?:(amp|lt|gt|quot|apos|nbsp)|#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6}));/g;
/** A tag longer than this is not a tag (it is skipped, not scanned to the end of the document). */
export const MAX_TAG_LENGTH = 4096;
/** At most this many tag candidates are examined per document. */
export const MAX_TAGS = 100_000;
const RAW_TEXT = new Set(["script", "style", "textarea", "title"]);
const TAG_NAME = /[a-zA-Z][a-zA-Z0-9:-]*/y;

function codePoint(value: number): string {
  return value > 0 && value <= 0x10ffff && !(value >= 0xd800 && value <= 0xdfff) ? String.fromCodePoint(value) : "\ufffd";
}

export const decodeEntities = (text: string): string =>
  text.replace(ENTITY, (_all, name?: string, dec?: string, hex?: string) => (name ? ENTITIES[name]! : codePoint(dec ? Number(dec) : parseInt(hex!, 16))));

/**
 * Index of the `>` that ends the tag starting at `start` (a `<`), honouring quoted attribute values, or -1 when the tag is
 * longer than MAX_TAG_LENGTH, hits another `<` outside quotes, or never ends. Cost is bounded by MAX_TAG_LENGTH per call.
 */
export function tagEnd(text: string, start: number): number {
  const limit = Math.min(text.length, start + MAX_TAG_LENGTH);
  let quote = "";
  for (let i = start + 1; i < limit; i += 1) {
    const c = text[i]!;
    if (quote) {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === ">") return i;
    else if (c === "<") return -1;
  }
  return -1;
}

function attributesOf(raw: string): Map<string, string | undefined> {
  const attributes = new Map<string, string | undefined>();
  for (const match of raw.matchAll(ATTRIBUTE)) {
    const name = match[1]!.toLowerCase();
    if (!attributes.has(name)) attributes.set(name, decodeEntities(match[2] ?? match[3] ?? match[4] ?? ""));
  }
  return attributes;
}

/** Position after the end of a raw-text element's body (its closing tag), and the body text. An unclosed element runs to the end. */
function rawTextBody(html: string, from: number, name: string): { body: string; next: number } {
  const closer = new RegExp(`</${name}[\\s/>]`, "gi");
  closer.lastIndex = from;
  const match = closer.exec(html);
  if (!match) return { body: html.slice(from), next: html.length };
  const close = html.indexOf(">", match.index);
  return { body: html.slice(from, match.index), next: close === -1 ? html.length : close + 1 };
}

interface Cursor {
  html: string;
  pos: number;
  noscript: number;
  tags: number;
}

function skipComment(c: Cursor, lt: number): void {
  const end = c.html.indexOf("-->", lt + 4);
  c.pos = end === -1 ? c.html.length : end + 3;
}

function skipDeclaration(c: Cursor, lt: number): void {
  const end = c.html.indexOf(">", lt);
  c.pos = end === -1 ? c.html.length : end + 1;
}

function handleTag(page: ParsedPage, c: Cursor, name: string, attributes: Map<string, string | undefined>): void {
  if (name === "html") page.lang ??= attributes.get("lang");
  else if (name === "h1") page.h1Count += 1;
  else if (name === "img" && c.noscript === 0) page.images.push({ src: attributes.get("src"), alt: attributes.get("alt") });
  else if (name === "meta") collectMeta(page, attributes);
  else if (name === "link") page.links.push({ rel: (attributes.get("rel") ?? "").toLowerCase(), type: attributes.get("type")?.toLowerCase(), href: attributes.get("href") ?? "" });
}

function openTag(page: ParsedPage, c: Cursor, lt: number): void {
  TAG_NAME.lastIndex = lt + 1;
  const nameMatch = TAG_NAME.exec(c.html);
  const end = tagEnd(c.html, lt);
  if (!nameMatch || end === -1) {
    c.pos = lt + 1;
    return;
  }
  const name = nameMatch[0].toLowerCase();
  const attributeText = c.html.slice(lt + 1 + nameMatch[0].length, end);
  const selfClosing = attributeText.endsWith("/");
  c.pos = end + 1;
  if (name === "noscript" && !selfClosing) c.noscript += 1;
  if (RAW_TEXT.has(name) && !selfClosing) {
    const { body, next } = rawTextBody(c.html, c.pos, name);
    c.pos = next;
    if (name === "script" && LD_JSON.test(attributeText)) page.jsonLd.push(body.trim());
    if (name === "title" && page.title === undefined) page.title = decodeEntities(body).replace(/\s+/g, " ").trim();
    return;
  }
  handleTag(page, c, name, attributesOf(attributeText));
}

/** Reads the document once, left to right; every construct is skipped by its own terminator in document order. */
export function parseHtml(html: string): ParsedPage {
  const page: ParsedPage = { lang: undefined, title: undefined, metas: [], links: [], h1Count: 0, images: [], jsonLd: [] };
  const c: Cursor = { html, pos: 0, noscript: 0, tags: 0 };
  while (c.tags < MAX_TAGS) {
    const lt = html.indexOf("<", c.pos);
    if (lt === -1) break;
    c.tags += 1;
    const next = html[lt + 1];
    if (html.startsWith("<!--", lt)) skipComment(c, lt);
    else if (next === "!" || next === "?") skipDeclaration(c, lt);
    else if (next === "/") {
      if (/^<\/noscript[\s>]/i.test(html.slice(lt, lt + 12)) && c.noscript > 0) c.noscript -= 1;
      c.pos = lt + 2;
    } else if (next !== undefined && /[a-zA-Z]/.test(next)) openTag(page, c, lt);
    else c.pos = lt + 1;
  }
  return page;
}

function collectMeta(page: ParsedPage, attributes: Map<string, string | undefined>): void {
  const key = (attributes.get("property") ?? attributes.get("name"))?.toLowerCase();
  if (key) page.metas.push({ key, content: attributes.get("content") ?? "" });
}

/** The first content of a meta tag, or undefined. */
export const metaContent = (page: ParsedPage, key: string): string | undefined => page.metas.find((m) => m.key === key)?.content;
