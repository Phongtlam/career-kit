// Per-page checks for seo-audit: metadata, headings, language, structured data, images. Pure functions over a parsed page.
import { MARKDOWN_TYPE } from "./http-fetch";
import { metaContent, type ParsedPage } from "./seo-html";
import { item, judge, pass, type AuditItem } from "./seo-types";

export const TITLE_MAX = 70;
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 170;

const RSS_TYPES = new Set(["application/rss+xml", "application/atom+xml"]);
const ARTICLE = "article";

export interface PageContext {
  /** Path of the page, no query. */
  path: string;
  isHome: boolean;
  /** The origin pages must declare in their canonical URL. */
  siteOrigin: string;
}
export interface PageFacts {
  /** `@type` values found in JSON-LD, flattened across `@graph`. */
  types: Set<string>;
  isArticle: boolean;
  markdownHrefs: string[];
  feedHrefs: string[];
}

export const trimSlash = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

export function pageFacts(page: ParsedPage, jsonLd: JsonLdResult): PageFacts {
  const alternates = page.links.filter((l) => l.rel.split(/\s+/).includes("alternate"));
  return {
    types: jsonLd.types,
    isArticle: metaContent(page, "og:type") === ARTICLE,
    markdownHrefs: alternates.filter((l) => l.type === MARKDOWN_TYPE && l.href).map((l) => l.href),
    feedHrefs: alternates.filter((l) => l.type && RSS_TYPES.has(l.type) && l.href).map((l) => l.href),
  };
}

export function titleItem(page: ParsedPage, scope: string): AuditItem {
  const fix = "Set a unique title in the page's Next.js metadata (export const metadata = { title }).";
  if (!page.title) return item("page.title", scope, "fail", "page has no <title>", undefined, fix);
  return judge(page.title.length <= TITLE_MAX, "warn", "page.title", scope, `<title> is present and at most ${TITLE_MAX} characters`, `"${page.title}" (${page.title.length})`, `Shorten the title to ${TITLE_MAX} characters or fewer.`);
}

export function descriptionItem(page: ParsedPage, scope: string): AuditItem {
  const text = metaContent(page, "description")?.trim();
  const fix = `Add a meta description of ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters in the page metadata.`;
  if (!text) return item("page.description", scope, "fail", "page has no meta description", undefined, fix);
  const fits = text.length >= DESCRIPTION_MIN && text.length <= DESCRIPTION_MAX;
  return judge(fits, "warn", "page.description", scope, `meta description is ${DESCRIPTION_MIN}-${DESCRIPTION_MAX} characters`, `${text.length} characters`, fix);
}

export function canonicalItem(page: ParsedPage, ctx: PageContext): AuditItem {
  const id = "page.canonical";
  const fix = "Set alternates.canonical in the page metadata and metadataBase in the root layout so the canonical is an absolute URL of this very page.";
  const href = page.links.find((l) => l.rel.split(/\s+/).includes("canonical"))?.href;
  if (!href) return item(id, ctx.path, "fail", "page has no canonical link", undefined, fix);
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return item(id, ctx.path, "fail", "canonical URL is not absolute", href, fix);
  }
  const selfPath = trimSlash(url.pathname) === trimSlash(new URL(ctx.path, ctx.siteOrigin).pathname);
  const evidence = `${href} (page ${ctx.path}, site ${ctx.siteOrigin})`;
  if (!selfPath) return item(id, ctx.path, "fail", "canonical points at a different page", evidence, fix);
  if (url.origin !== ctx.siteOrigin) return item(id, ctx.path, "fail", "canonical is on a different origin than the rest of the site", evidence, fix);
  return pass(id, ctx.path, "canonical is absolute and points at this page", href);
}

const isAbsolute = (value: string | undefined) => /^https?:\/\//i.test(value ?? "");

export function openGraphItem(page: ParsedPage, scope: string): AuditItem {
  const fix = "Set openGraph (title, description, images with absolute URLs, type) in the page metadata; with metadataBase set, relative image paths become absolute.";
  const missing = ["og:title", "og:description", "og:image"].filter((key) => !metaContent(page, key));
  if (missing.length === 0 && !isAbsolute(metaContent(page, "og:image"))) missing.push("absolute og:image");
  if (missing.length > 0) return item("page.og", scope, "fail", "Open Graph tags are incomplete", `missing: ${missing.join(", ")}`, fix);
  return judge(Boolean(metaContent(page, "og:type")), "warn", "page.og", scope, "Open Graph title, description, image and type are present", metaContent(page, "og:type") ? undefined : "missing: og:type", fix);
}

export function twitterItem(page: ParsedPage, scope: string): AuditItem {
  const card = metaContent(page, "twitter:card");
  return judge(Boolean(card), "fail", "page.twitter", scope, "twitter:card is present", card ?? "missing: twitter:card", "Set twitter: { card: \"summary_large_image\" } in the page metadata.");
}

export function h1Item(page: ParsedPage, scope: string): AuditItem {
  return judge(page.h1Count === 1, "fail", "page.h1", scope, "page has exactly one <h1>", `${page.h1Count} <h1> element(s)`, "Use one <h1> for the page title; make other headings <h2> or lower.");
}

export function langItem(page: ParsedPage, scope: string): AuditItem {
  return judge(Boolean(page.lang?.trim()), "fail", "page.lang", scope, "<html> has a lang attribute", page.lang ? `lang="${page.lang}"` : "no lang attribute", "Set <html lang=\"en\"> (your language code) in the root layout.");
}

export function imagesItem(page: ParsedPage, scope: string): AuditItem {
  const missing = page.images.filter((img) => img.alt === undefined).map((img) => img.src ?? "(no src)");
  const fix = "Give every <img> an alt attribute: a description, or alt=\"\" for purely decorative images.";
  return judge(missing.length === 0, "fail", "page.images-alt", scope, "every image has an alt attribute", missing.length ? `no alt: ${missing.slice(0, 5).join(", ")}` : `${page.images.length} image(s)`, fix);
}

// ---- JSON-LD ----

export interface JsonLdResult {
  types: Set<string>;
  errors: string[];
  blocks: number;
}

const MAX_JSON_LD_DEPTH = 40;
const SCHEMA_PREFIX = /^(?:https?:\/\/schema\.org\/|schema:)/i;

/** Collects every `@type` anywhere in the JSON-LD (nested nodes, arrays, @graph), as the bare schema.org name. */
function collectTypes(node: unknown, into: Set<string>, depth = 0): void {
  if (depth > MAX_JSON_LD_DEPTH || !node || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach((n) => collectTypes(n, into, depth + 1));
  const record = node as Record<string, unknown>;
  const type = record["@type"];
  for (const t of Array.isArray(type) ? type : [type]) if (typeof t === "string") into.add(t.replace(SCHEMA_PREFIX, ""));
  for (const value of Object.values(record)) collectTypes(value, into, depth + 1);
}

export function readJsonLd(page: ParsedPage): JsonLdResult {
  const result: JsonLdResult = { types: new Set(), errors: [], blocks: page.jsonLd.length };
  page.jsonLd.forEach((raw, index) => {
    try {
      collectTypes(JSON.parse(raw), result.types);
    } catch (err) {
      result.errors.push(`block ${index + 1}: ${(err as Error).message}`);
    }
  });
  return result;
}

function requiredTypes(ctx: PageContext, facts: PageFacts): string[] {
  if (ctx.isHome) return ["Person", "WebSite"];
  return facts.isArticle ? ["BlogPosting"] : [];
}

export function jsonLdItem(result: JsonLdResult, facts: PageFacts, ctx: PageContext): AuditItem {
  const id = "page.jsonld";
  const fix = "Add JSON-LD with a <script type=\"application/ld+json\"> (Person and WebSite in the root layout, ProfilePage on the home page, BlogPosting on each post).";
  if (result.errors.length > 0) return item(id, ctx.path, "fail", "JSON-LD does not parse", result.errors.join("; "), fix);
  const required = requiredTypes(ctx, facts);
  const missing = required.filter((t) => !facts.types.has(t));
  if (missing.length > 0) return item(id, ctx.path, "fail", `JSON-LD lacks ${missing.join(" and ")}`, `found: ${[...facts.types].join(", ") || "none"}`, fix);
  if (result.blocks === 0) return item(id, ctx.path, "warn", "page has no JSON-LD", undefined, fix);
  return pass(id, ctx.path, "JSON-LD parses and has the expected types", [...facts.types].join(", "));
}
