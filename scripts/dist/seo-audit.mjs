#!/usr/bin/env node
import { createRequire as __createRequire } from "node:module";
const require = __createRequire(import.meta.url);

// src/lib/cli.ts
import { realpathSync } from "node:fs";
import { parseArgs as nodeParseArgs } from "node:util";
import { fileURLToPath } from "node:url";
var EXIT = { ok: 0, rejected: 1, usage: 2, runtime: 3 };
function isMain(metaUrl) {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
var UsageError = class extends Error {
};
var withUsage = (message, usage) => new UsageError(usage ? `${message}
${usage}` : message);
function parseArgs(argv, spec = {}) {
  const options = {};
  for (const name of spec.string ?? []) options[name] = { type: "string" };
  for (const name of spec.boolean ?? []) options[name] = { type: "boolean" };
  for (const name of spec.multiple ?? []) options[name] = { type: "string", multiple: true };
  let parsed;
  try {
    parsed = nodeParseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (err) {
    throw withUsage(err.message, spec.usage);
  }
  const { min = 0, max = Number.POSITIVE_INFINITY } = spec.positionals ?? {};
  if (parsed.positionals.length < min || parsed.positionals.length > max) throw withUsage("wrong number of arguments", spec.usage);
  const result = { strings: {}, flags: {}, lists: {}, positionals: parsed.positionals };
  for (const [name, value] of Object.entries(parsed.values)) {
    if (Array.isArray(value)) result.lists[name] = value;
    else if (typeof value === "string") result.strings[name] = value;
    else if (value === true) result.flags[name] = true;
  }
  return result;
}
async function execute(body) {
  try {
    return await body();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(err instanceof UsageError ? message : `\u2718 ${message}`);
    return err instanceof UsageError ? EXIT.usage : EXIT.runtime;
  }
}
async function runMain(main2) {
  process.exitCode = await execute(() => main2(process.argv.slice(2)));
}
var HTTP_PROTOCOLS = /* @__PURE__ */ new Set(["http:", "https:"]);
function parseHttpOrigin(value, flag) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new UsageError(`--${flag} must be an http or https URL, got "${value}"`);
  }
  if (!HTTP_PROTOCOLS.has(url.protocol)) throw new UsageError(`--${flag} must be http or https, got "${url.protocol}//"`);
  return url.origin;
}
function parsePositiveInt(value, flag, fallback) {
  if (value === void 0) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number <= 0) throw new UsageError(`--${flag} must be a positive integer, got "${value}"`);
  return number;
}

// src/lib/http-fetch.ts
var DEFAULT_TIMEOUT_MS = 1e4;
var DEFAULT_MAX_BYTES = 2e6;
var DEFAULT_DEADLINE_MS = 12e4;
var MARKDOWN_TYPE = "text/markdown";
var MAX_REDIRECTS = 3;
var REDIRECT_STATUSES = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
var USER_AGENT = "career-kit-seo-audit";
var failed = (path, error) => ({ path, status: 0, contentType: "", headers: {}, body: "", truncated: false, error });
async function readLimited(response, maxBytes) {
  const reader = response.body?.getReader();
  if (!reader) return { body: "", truncated: false };
  const chunks = [];
  let size = 0;
  while (size <= maxBytes) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  const truncated = size > maxBytes;
  if (truncated) await reader.cancel().catch(() => void 0);
  return { body: Buffer.concat(chunks).subarray(0, maxBytes).toString("utf8"), truncated };
}
function createFetcher(origin, options = {}) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, maxBytes = DEFAULT_MAX_BYTES, deadlineMs = DEFAULT_DEADLINE_MS, fetchImpl = fetch } = options;
  const deadline = AbortSignal.timeout(deadlineMs);
  const cache = /* @__PURE__ */ new Map();
  async function get(path, accept) {
    let url = new URL(path, origin);
    const signal = AbortSignal.any([AbortSignal.timeout(timeoutMs), deadline]);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      if (url.origin !== origin) return failed(path, `redirected to another origin (${url.origin}); only ${origin} is audited`);
      const response = await fetchImpl(url, { redirect: "manual", headers: { accept, "user-agent": USER_AGENT }, signal });
      const location = response.headers.get("location");
      if (!REDIRECT_STATUSES.has(response.status) || !location) return finish(path, response);
      await response.body?.cancel().catch(() => void 0);
      url = new URL(location, url);
    }
    return failed(path, `more than ${MAX_REDIRECTS} redirects`);
  }
  async function finish(path, response) {
    const headers = {};
    response.headers.forEach((value, name) => headers[name.toLowerCase()] = value);
    const { body, truncated } = await readLimited(response, maxBytes);
    return { path, status: response.status, contentType: headers["content-type"] ?? "", headers, body, truncated, error: void 0 };
  }
  return (path, accept = "*/*") => {
    const key = `${accept}
${path}`;
    let result = cache.get(key);
    if (!result) {
      result = deadline.aborted ? Promise.resolve(failed(path, `crawl deadline of ${deadlineMs}ms reached`)) : get(path, accept).catch((err) => failed(path, describeError(err, timeoutMs, deadline.aborted ? deadlineMs : void 0)));
      cache.set(key, result);
    }
    return result;
  };
}
function describeError(err, timeoutMs, deadlineMs) {
  if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) return deadlineMs ? `crawl deadline of ${deadlineMs}ms reached` : `timed out after ${timeoutMs}ms`;
  const cause = err instanceof Error && err.cause instanceof Error ? `: ${err.cause.message}` : "";
  return `${err instanceof Error ? err.message : String(err)}${cause}`;
}

// src/lib/seo-html.ts
var ATTRIBUTE = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
var LD_JSON = /type\s*=\s*["']?application\/ld\+json/i;
var ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
var ENTITY = /&(?:(amp|lt|gt|quot|apos|nbsp)|#(\d{1,7})|#[xX]([0-9a-fA-F]{1,6}));/g;
var MAX_TAG_LENGTH = 4096;
var MAX_TAGS = 1e5;
var RAW_TEXT = /* @__PURE__ */ new Set(["script", "style", "textarea", "title"]);
var TAG_NAME = /[a-zA-Z][a-zA-Z0-9:-]*/y;
function codePoint(value) {
  return value > 0 && value <= 1114111 && !(value >= 55296 && value <= 57343) ? String.fromCodePoint(value) : "\uFFFD";
}
var decodeEntities = (text) => text.replace(ENTITY, (_all, name, dec, hex) => name ? ENTITIES[name] : codePoint(dec ? Number(dec) : parseInt(hex, 16)));
function tagEnd(text, start) {
  const limit = Math.min(text.length, start + MAX_TAG_LENGTH);
  let quote = "";
  for (let i = start + 1; i < limit; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = "";
    } else if (c === '"' || c === "'") quote = c;
    else if (c === ">") return i;
    else if (c === "<") return -1;
  }
  return -1;
}
function attributesOf(raw) {
  const attributes = /* @__PURE__ */ new Map();
  for (const match of raw.matchAll(ATTRIBUTE)) {
    const name = match[1].toLowerCase();
    if (!attributes.has(name)) attributes.set(name, decodeEntities(match[2] ?? match[3] ?? match[4] ?? ""));
  }
  return attributes;
}
function rawTextBody(html, from, name) {
  const closer = new RegExp(`</${name}[\\s/>]`, "gi");
  closer.lastIndex = from;
  const match = closer.exec(html);
  if (!match) return { body: html.slice(from), next: html.length };
  const close = html.indexOf(">", match.index);
  return { body: html.slice(from, match.index), next: close === -1 ? html.length : close + 1 };
}
function skipComment(c, lt) {
  const end = c.html.indexOf("-->", lt + 4);
  c.pos = end === -1 ? c.html.length : end + 3;
}
function skipDeclaration(c, lt) {
  const end = c.html.indexOf(">", lt);
  c.pos = end === -1 ? c.html.length : end + 1;
}
function handleTag(page, c, name, attributes) {
  if (name === "html") page.lang ??= attributes.get("lang");
  else if (name === "h1") page.h1Count += 1;
  else if (name === "img" && c.noscript === 0) page.images.push({ src: attributes.get("src"), alt: attributes.get("alt") });
  else if (name === "meta") collectMeta(page, attributes);
  else if (name === "link") page.links.push({ rel: (attributes.get("rel") ?? "").toLowerCase(), type: attributes.get("type")?.toLowerCase(), href: attributes.get("href") ?? "" });
}
function openTag(page, c, lt) {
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
    if (name === "title" && page.title === void 0) page.title = decodeEntities(body).replace(/\s+/g, " ").trim();
    return;
  }
  handleTag(page, c, name, attributesOf(attributeText));
}
function parseHtml(html) {
  const page = { lang: void 0, title: void 0, metas: [], links: [], h1Count: 0, images: [], jsonLd: [] };
  const c = { html, pos: 0, noscript: 0, tags: 0 };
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
    } else if (next !== void 0 && /[a-zA-Z]/.test(next)) openTag(page, c, lt);
    else c.pos = lt + 1;
  }
  return page;
}
function collectMeta(page, attributes) {
  const key = (attributes.get("property") ?? attributes.get("name"))?.toLowerCase();
  if (key) page.metas.push({ key, content: attributes.get("content") ?? "" });
}
var metaContent = (page, key) => page.metas.find((m) => m.key === key)?.content;

// src/lib/seo-types.ts
var SITE_SCOPE = "site";
var MAX_EVIDENCE = 200;
var CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g;
function sanitizeEvidence(text) {
  const flat = text.replace(CONTROL_CHARS, " ").trim();
  return flat.length > MAX_EVIDENCE ? `${flat.slice(0, MAX_EVIDENCE)}...` : flat;
}
function item(id, scope, status, message, evidence, fix) {
  return { id, scope, status, message, ...evidence === void 0 ? {} : { evidence: sanitizeEvidence(evidence) }, ...status === "pass" || fix === void 0 ? {} : { fix } };
}
var pass = (id, scope, message, evidence) => item(id, scope, "pass", message, evidence);
var judge = (ok, failStatus, id, scope, message, evidence, fix) => item(id, scope, ok ? "pass" : failStatus, message, evidence, fix);
var summarize = (items) => {
  const summary = { pass: 0, warn: 0, fail: 0 };
  for (const i of items) summary[i.status] += 1;
  return summary;
};

// src/lib/seo-page-checks.ts
var TITLE_MAX = 70;
var DESCRIPTION_MIN = 50;
var DESCRIPTION_MAX = 170;
var RSS_TYPES = /* @__PURE__ */ new Set(["application/rss+xml", "application/atom+xml"]);
var ARTICLE = "article";
var trimSlash = (path) => path.length > 1 ? path.replace(/\/+$/, "") : path;
function pageFacts(page, jsonLd) {
  const alternates = page.links.filter((l) => l.rel.split(/\s+/).includes("alternate"));
  return {
    types: jsonLd.types,
    isArticle: metaContent(page, "og:type") === ARTICLE,
    markdownHrefs: alternates.filter((l) => l.type === MARKDOWN_TYPE && l.href).map((l) => l.href),
    feedHrefs: alternates.filter((l) => l.type && RSS_TYPES.has(l.type) && l.href).map((l) => l.href)
  };
}
function titleItem(page, scope) {
  const fix = "Set a unique title in the page's Next.js metadata (export const metadata = { title }).";
  if (!page.title) return item("page.title", scope, "fail", "page has no <title>", void 0, fix);
  return judge(page.title.length <= TITLE_MAX, "warn", "page.title", scope, `<title> is present and at most ${TITLE_MAX} characters`, `"${page.title}" (${page.title.length})`, `Shorten the title to ${TITLE_MAX} characters or fewer.`);
}
function descriptionItem(page, scope) {
  const text = metaContent(page, "description")?.trim();
  const fix = `Add a meta description of ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX} characters in the page metadata.`;
  if (!text) return item("page.description", scope, "fail", "page has no meta description", void 0, fix);
  const fits = text.length >= DESCRIPTION_MIN && text.length <= DESCRIPTION_MAX;
  return judge(fits, "warn", "page.description", scope, `meta description is ${DESCRIPTION_MIN}-${DESCRIPTION_MAX} characters`, `${text.length} characters`, fix);
}
function canonicalItem(page, ctx) {
  const id = "page.canonical";
  const fix = "Set alternates.canonical in the page metadata and metadataBase in the root layout so the canonical is an absolute URL of this very page.";
  const href = page.links.find((l) => l.rel.split(/\s+/).includes("canonical"))?.href;
  if (!href) return item(id, ctx.path, "fail", "page has no canonical link", void 0, fix);
  let url;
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
var isAbsolute = (value) => /^https?:\/\//i.test(value ?? "");
function openGraphItem(page, scope) {
  const fix = "Set openGraph (title, description, images with absolute URLs, type) in the page metadata; with metadataBase set, relative image paths become absolute.";
  const missing = ["og:title", "og:description", "og:image"].filter((key) => !metaContent(page, key));
  if (missing.length === 0 && !isAbsolute(metaContent(page, "og:image"))) missing.push("absolute og:image");
  if (missing.length > 0) return item("page.og", scope, "fail", "Open Graph tags are incomplete", `missing: ${missing.join(", ")}`, fix);
  return judge(Boolean(metaContent(page, "og:type")), "warn", "page.og", scope, "Open Graph title, description, image and type are present", metaContent(page, "og:type") ? void 0 : "missing: og:type", fix);
}
function twitterItem(page, scope) {
  const card = metaContent(page, "twitter:card");
  return judge(Boolean(card), "fail", "page.twitter", scope, "twitter:card is present", card ?? "missing: twitter:card", 'Set twitter: { card: "summary_large_image" } in the page metadata.');
}
function h1Item(page, scope) {
  return judge(page.h1Count === 1, "fail", "page.h1", scope, "page has exactly one <h1>", `${page.h1Count} <h1> element(s)`, "Use one <h1> for the page title; make other headings <h2> or lower.");
}
function langItem(page, scope) {
  return judge(Boolean(page.lang?.trim()), "fail", "page.lang", scope, "<html> has a lang attribute", page.lang ? `lang="${page.lang}"` : "no lang attribute", 'Set <html lang="en"> (your language code) in the root layout.');
}
function imagesItem(page, scope) {
  const missing = page.images.filter((img) => img.alt === void 0).map((img) => img.src ?? "(no src)");
  const fix = 'Give every <img> an alt attribute: a description, or alt="" for purely decorative images.';
  return judge(missing.length === 0, "fail", "page.images-alt", scope, "every image has an alt attribute", missing.length ? `no alt: ${missing.slice(0, 5).join(", ")}` : `${page.images.length} image(s)`, fix);
}
var MAX_JSON_LD_DEPTH = 40;
var SCHEMA_PREFIX = /^(?:https?:\/\/schema\.org\/|schema:)/i;
function collectTypes(node, into, depth = 0) {
  if (depth > MAX_JSON_LD_DEPTH || !node || typeof node !== "object") return;
  if (Array.isArray(node)) return node.forEach((n) => collectTypes(n, into, depth + 1));
  const record = node;
  const type = record["@type"];
  for (const t of Array.isArray(type) ? type : [type]) if (typeof t === "string") into.add(t.replace(SCHEMA_PREFIX, ""));
  for (const value of Object.values(record)) collectTypes(value, into, depth + 1);
}
function readJsonLd(page) {
  const result = { types: /* @__PURE__ */ new Set(), errors: [], blocks: page.jsonLd.length };
  page.jsonLd.forEach((raw, index) => {
    try {
      collectTypes(JSON.parse(raw), result.types);
    } catch (err) {
      result.errors.push(`block ${index + 1}: ${err.message}`);
    }
  });
  return result;
}
function requiredTypes(ctx, facts) {
  if (ctx.isHome) return ["Person", "WebSite"];
  return facts.isArticle ? ["BlogPosting"] : [];
}
function jsonLdItem(result, facts, ctx) {
  const id = "page.jsonld";
  const fix = 'Add JSON-LD with a <script type="application/ld+json"> (Person and WebSite in the root layout, ProfilePage on the home page, BlogPosting on each post).';
  if (result.errors.length > 0) return item(id, ctx.path, "fail", "JSON-LD does not parse", result.errors.join("; "), fix);
  const required = requiredTypes(ctx, facts);
  const missing = required.filter((t) => !facts.types.has(t));
  if (missing.length > 0) return item(id, ctx.path, "fail", `JSON-LD lacks ${missing.join(" and ")}`, `found: ${[...facts.types].join(", ") || "none"}`, fix);
  if (result.blocks === 0) return item(id, ctx.path, "warn", "page has no JSON-LD", void 0, fix);
  return pass(id, ctx.path, "JSON-LD parses and has the expected types", [...facts.types].join(", "));
}

// ../templates/site-core/lib/ai-crawlers.ts
var TRAINING = [
  "GPTBot",
  "CCBot",
  "Google-Extended",
  "anthropic-ai",
  "ClaudeBot",
  "Bytespider",
  "Applebot-Extended",
  "meta-externalagent",
  "cohere-training-data-crawler",
  "Diffbot",
  "Omgilibot"
];
var SEARCH_AND_ANSWER = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Googlebot",
  "Bingbot",
  "DuckAssistBot"
];

// ../templates/site-core/lib/seo-rules.ts
var H1_LINE = /^# \S/;
var SUMMARY_LINE = /^> \S/;
function llmsFormat(text, requireSummary) {
  const lines = text.split(/\r?\n/);
  const firstLine = lines.find((line) => line.trim() !== "") ?? "";
  const hasH1 = H1_LINE.test(firstLine);
  const hasSummary = lines.some((line) => SUMMARY_LINE.test(line));
  return { firstLine, hasH1, hasSummary, ok: hasH1 && (hasSummary || !requireSummary) };
}

// src/lib/seo-robots.ts
function parseRobots(text) {
  const robots = { groups: [], sitemaps: [] };
  let group;
  let collectingAgents = false;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/.exec(raw.replace(/#.*$/, ""));
    if (!match) continue;
    const field = match[1].toLowerCase();
    const value = match[2];
    if (field === "sitemap") robots.sitemaps.push(value);
    else if (field === "user-agent") {
      if (!group || !collectingAgents) robots.groups.push(group = { agents: [], rules: [] });
      group.agents.push(value.toLowerCase());
      collectingAgents = true;
    } else if (group && (field === "allow" || field === "disallow")) {
      group.rules.push({ type: field, path: value });
      collectingAgents = false;
    }
  }
  return robots;
}
var ALL = /* @__PURE__ */ new Set(["/", "/*"]);
function blocksEverything(group) {
  return group.rules.some((r) => r.type === "disallow" && ALL.has(r.path)) && !group.rules.some((r) => r.type === "allow" && ALL.has(r.path));
}
function allowsEverything(group) {
  return group.rules.some((r) => r.type === "allow" && ALL.has(r.path) || r.type === "disallow" && r.path === "");
}

// src/lib/seo-xml.ts
var CDATA_OPEN = "<![CDATA[";
var CDATA_CLOSE = "]]>";
var NAME = /[A-Za-z_][\w:.-]*/y;
function skipNonElement(xml, lt) {
  const closers = [["<!--", "-->"], [CDATA_OPEN, CDATA_CLOSE], ["<?", "?>"], ["<!", ">"]];
  for (const [open, close] of closers) {
    if (!xml.startsWith(open, lt)) continue;
    const end = xml.indexOf(close, lt + open.length);
    return end === -1 ? xml.length : end + close.length;
  }
  return -1;
}
function xmlProblem(xml) {
  const stack = [];
  let pos = 0;
  for (let tags = 0; tags < MAX_TAGS; tags += 1) {
    const lt = xml.indexOf("<", pos);
    if (lt === -1) break;
    const skipped = skipNonElement(xml, lt);
    if (skipped !== -1) {
      pos = skipped;
      continue;
    }
    const closing = xml[lt + 1] === "/";
    NAME.lastIndex = lt + (closing ? 2 : 1);
    const name = NAME.exec(xml)?.[0];
    const end = tagEnd(xml, lt);
    pos = lt + 1;
    if (!name || end === -1) continue;
    pos = end + 1;
    if (xml[end - 1] === "/" && !closing) continue;
    if (!closing) stack.push(name);
    else {
      const open = stack.pop();
      if (open !== name) return `</${name}> closes <${open ?? "nothing"}>`;
    }
  }
  return stack.length ? `<${stack[stack.length - 1]}> is never closed` : void 0;
}
var unwrapCdata = (text) => text.startsWith(CDATA_OPEN) && text.endsWith(CDATA_CLOSE) ? text.slice(CDATA_OPEN.length, -CDATA_CLOSE.length) : decodeEntities(text);
function locs(xml) {
  const found2 = [];
  const open = /<loc>/gi;
  const close = /<\/loc>/gi;
  for (let match = open.exec(xml); match && found2.length < MAX_TAGS; match = open.exec(xml)) {
    close.lastIndex = open.lastIndex;
    const end = close.exec(xml);
    if (!end) break;
    const text = unwrapCdata(xml.slice(open.lastIndex, end.index).trim()).trim();
    if (text) found2.push(text);
    open.lastIndex = close.lastIndex;
  }
  return found2;
}

// src/lib/seo-site-checks.ts
var AI_CRAWLERS = new Map([...TRAINING, ...SEARCH_AND_ANSWER].map((name) => [name.toLowerCase(), name]));
var SEARCH_NAMES = new Set(SEARCH_AND_ANSWER.map((name) => name.toLowerCase()));
var MAX_SHOWN = 5;
var MIN_SECURITY_HEADERS = [
  { header: "x-content-type-options", label: "X-Content-Type-Options" },
  { header: "referrer-policy", label: "Referrer-Policy" },
  { header: "content-security-policy", label: "Content-Security-Policy" }
];
var found = (res) => res.status === 200;
var shown = (values) => values.slice(0, MAX_SHOWN).join(", ") + (values.length > MAX_SHOWN ? `, and ${values.length - MAX_SHOWN} more` : "");
var describeFetch = (res) => res.error ?? `HTTP ${res.status}`;
function robotsItems(res) {
  const fix = "Add app/robots.ts (Next.js) that returns rules and a sitemap URL, or serve a robots.txt at the site root.";
  if (!found(res)) {
    const missing = describeFetch(res);
    return {
      robots: { groups: [], sitemaps: [] },
      items: [
        item("robots.present", SITE_SCOPE, "fail", "robots.txt is missing", missing, fix),
        item("robots.sitemap", SITE_SCOPE, "fail", "robots.txt does not point at a sitemap (no robots.txt)", missing, fix),
        item("robots.ai-policy", SITE_SCOPE, "fail", "no AI crawler policy (no robots.txt)", missing, fix)
      ]
    };
  }
  const robots = parseRobots(res.body);
  const absolute = robots.sitemaps.filter((url) => /^https?:\/\//i.test(url));
  return {
    robots,
    items: [
      pass("robots.present", SITE_SCOPE, "robots.txt is served", `${robots.groups.length} user-agent group(s)`),
      judge(absolute.length > 0, "fail", "robots.sitemap", SITE_SCOPE, "robots.txt has an absolute Sitemap line", absolute[0] ?? "no Sitemap: line", "Add `Sitemap: https://your-domain/sitemap.xml` (the sitemap field of Next.js robots.ts)."),
      aiPolicyItem(robots)
    ]
  };
}
function aiPolicyItem(robots) {
  const id = "robots.ai-policy";
  const everyone = robots.groups.filter((g) => g.agents.includes("*"));
  if (everyone.some(blocksEverything)) {
    return item(id, SITE_SCOPE, "fail", "robots.txt blocks every crawler", "User-agent: * has Disallow: /", "Allow search and answer crawlers: use Allow: / for `*` and block only training crawlers if you want to opt out of training.");
  }
  const named = robots.groups.flatMap((g) => g.agents.filter((a) => AI_CRAWLERS.has(a)).map((a) => ({ agent: a, blocked: blocksEverything(g) })));
  if (named.length > 0) {
    const blockedAnswerBots = named.filter((n) => n.blocked && SEARCH_NAMES.has(n.agent)).map((n) => AI_CRAWLERS.get(n.agent));
    const names = shown(named.map((n) => AI_CRAWLERS.get(n.agent)));
    if (blockedAnswerBots.length > 0) {
      return item(id, SITE_SCOPE, "warn", "robots.txt blocks AI search and answer crawlers", `blocked: ${shown(blockedAnswerBots)}`, "Keep search and answer crawlers allowed so the site can appear in AI answers; block only training crawlers.");
    }
    return pass(id, SITE_SCOPE, "robots.txt states an AI crawler policy", `names AI crawlers: ${names}`);
  }
  if (everyone.some(allowsEverything)) return pass(id, SITE_SCOPE, "robots.txt allows all crawlers, AI crawlers included", "User-agent: * Allow: / (allow-all policy)");
  return item(id, SITE_SCOPE, "warn", "robots.txt does not state an AI crawler policy", "no Allow: / for `*` and no AI crawler is named", "State a policy: `User-agent: *` with `Allow: /`, or name GPTBot, ClaudeBot and the others explicitly (see lib/ai-crawlers in the career-kit site).");
}
function sitemapItems(res, allowedOrigins) {
  const fix = "Add app/sitemap.ts (Next.js) listing every public page with absolute URLs on your site origin.";
  if (!found(res)) return { urls: [], items: [item("sitemap.valid", SITE_SCOPE, "fail", "sitemap.xml is missing", describeFetch(res), fix)] };
  const urls = locs(res.body);
  const problem = !/<(urlset|sitemapindex)[\s>]/.test(res.body) ? "no <urlset> element" : xmlProblem(res.body) ?? (urls.length === 0 ? "no <loc> entries" : void 0);
  const items = [judge(problem === void 0, "fail", "sitemap.valid", SITE_SCOPE, "sitemap.xml is a valid urlset with URLs", problem ?? `${urls.length} URL(s)`, fix)];
  const offOrigin = urls.filter((url) => !allowedOrigins.has(safeOrigin(url)));
  items.push(judge(offOrigin.length === 0, "fail", "sitemap.same-origin", SITE_SCOPE, "every sitemap URL is on the site origin", offOrigin.length ? `off-origin: ${shown(offOrigin)}` : `origin ${[...allowedOrigins][0]}`, "Build sitemap URLs from one site URL setting so they all share the canonical origin."));
  return { urls, items };
}
function sitemapChildItem(child, res, allowedOrigins) {
  const id = "sitemap.child";
  const fix = "Make every child sitemap listed in the index load as a well-formed <urlset> of same-origin URLs.";
  if (!res) return item(id, child, "fail", "the child sitemap is on another origin and was not fetched", child, fix);
  if (!found(res)) return item(id, child, "fail", "the child sitemap does not load", describeFetch(res), fix);
  const urls = locs(res.body);
  const problem = !/<urlset[\s>]/.test(res.body) ? "no <urlset> element" : xmlProblem(res.body) ?? (urls.length === 0 ? "no <loc> entries" : void 0);
  if (problem) return item(id, child, "fail", "the child sitemap is not a valid urlset", problem, fix);
  const offOrigin = urls.filter((url) => !allowedOrigins.has(safeOrigin(url)));
  return judge(offOrigin.length === 0, "fail", id, child, "the child sitemap is a valid same-origin urlset", offOrigin.length ? `off-origin: ${shown(offOrigin)}` : `${urls.length} URL(s)`, fix);
}
function safeOrigin(url) {
  try {
    return new URL(url).origin;
  } catch {
    return `invalid:${url}`;
  }
}
function llmsItems(res, full) {
  const id = full ? "llms-full" : "llms";
  const file = full ? "llms-full.txt" : "llms.txt";
  const status = full ? "warn" : "fail";
  if (!found(res)) return [item(`${id}.present`, SITE_SCOPE, status, `${file} is missing`, describeFetch(res), `Serve ${file} at the site root (a Next.js route handler at app/${file}/route.ts). Format: https://llmstxt.org`)];
  const { firstLine, hasSummary, ok } = llmsFormat(res.body, !full);
  const needsSummary = !full;
  const evidence = `first line: ${firstLine.slice(0, 60) || "(empty)"}; summary line: ${hasSummary ? "yes" : "no"}`;
  return [pass(`${id}.present`, SITE_SCOPE, `${file} is served`, `${res.body.length} bytes`), judge(ok, status, `${id}.format`, SITE_SCOPE, `${file} starts with an H1${needsSummary ? " and a > summary" : ""}`, evidence, `Start ${file} with "# Your Name", then a blank line and "> one-sentence summary" (llmstxt.org format).`)];
}
function resumeJsonItem(res) {
  const id = "resume-json.shape";
  const fix = "Serve your JSON Resume at /resume.json (a route handler returning application/json with basics.name and a work array). Schema: https://jsonresume.org/schema";
  if (!found(res)) return item(id, SITE_SCOPE, "fail", "/resume.json is missing", describeFetch(res), fix);
  let data;
  try {
    data = JSON.parse(res.body);
  } catch {
    return item(id, SITE_SCOPE, "fail", "/resume.json is not valid JSON", res.body.slice(0, 40), fix);
  }
  const basics = data?.basics;
  if (typeof basics?.name !== "string" || basics.name === "") return item(id, SITE_SCOPE, "fail", "/resume.json is not JSON Resume shaped", "basics.name is missing", fix);
  const work = data.work;
  if (!Array.isArray(work) || work.length === 0) return item(id, SITE_SCOPE, "warn", "/resume.json has no work entries", "work is missing or empty", fix);
  return pass(id, SITE_SCOPE, "/resume.json is JSON Resume shaped", `basics.name and ${work.length} work entr${work.length === 1 ? "y" : "ies"}`);
}
function rssItem(res, href) {
  const id = "rss.valid";
  if (!res || !href) return pass(id, SITE_SCOPE, "no RSS feed is linked, nothing to check");
  const fix = 'Serve a well-formed RSS 2.0 or Atom feed at the linked URL, or remove the <link rel="alternate" type="application/rss+xml"> tag.';
  if (!found(res)) return item(id, SITE_SCOPE, "fail", "the linked RSS feed does not load", `${href}: ${describeFetch(res)}`, fix);
  const problem = !/<(rss|feed)[\s>]/.test(res.body) ? "no <rss> or <feed> element" : xmlProblem(res.body);
  return judge(problem === void 0, "fail", id, SITE_SCOPE, "the RSS feed is well-formed XML", problem ?? href, fix);
}
function securityHeadersItem(res, secure) {
  const id = "headers.security";
  const missing = MIN_SECURITY_HEADERS.filter((h) => !res.headers[h.header]).map((h) => h.label);
  const framing = res.headers["x-frame-options"] || /frame-ancestors/i.test(res.headers["content-security-policy"] ?? "");
  if (!framing) missing.push("X-Frame-Options or CSP frame-ancestors");
  if (secure && !res.headers["strict-transport-security"]) missing.push("Strict-Transport-Security");
  return judge(missing.length === 0, "warn", id, SITE_SCOPE, "the home page sends the basic security headers", missing.length ? `missing: ${missing.join(", ")}` : "all present", "Add them in next.config headers() (or your host's header config): nosniff, a strict Referrer-Policy, a Content-Security-Policy, framing protection, and HSTS on https.");
}

// src/lib/seo-run.ts
var MAX_PAGES = 50;
var MAX_SITEMAP_FILES = 5;
var HTML_ACCEPT = "text/html,application/xhtml+xml";
var HOME = "/";
var OFF_ORIGIN = "another origin";
var RESUME = "/resume";
var LOCAL_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
var isLocalHost = (hostname) => LOCAL_HOSTS.has(hostname) || hostname.endsWith(".localhost");
async function auditSite(options) {
  const origin = new URL(options.url).origin;
  const local = isLocalHost(new URL(origin).hostname);
  const fetcher = createFetcher(origin, options);
  const home = await fetcher(HOME, HTML_ACCEPT);
  if (home.error?.includes(OFF_ORIGIN)) throw new Error(`${origin}/ ${home.error}. Run the audit against the address it redirects to.`);
  const robots = robotsItems(await fetcher("/robots.txt"));
  const sitemapPath = pathOf(robots.robots.sitemaps[0], origin, local) ?? "/sitemap.xml";
  const sitemapRes = await fetcher(sitemapPath, "application/xml");
  const siteOrigin = declaredOrigin(home, locs(sitemapRes.body)[0], origin, local);
  const allowed = new Set(local ? [origin, siteOrigin] : [origin]);
  const sitemap = await readSitemap(fetcher, sitemapRes, allowed);
  const llms = llmsItems(await fetcher("/llms.txt"), false);
  const llmsFull = llmsItems(await fetcher("/llms-full.txt"), true);
  const pages = choosePages(options, sitemap.urls, origin, allowed);
  const pageItems = [];
  const visited = [];
  for (const path of pages) {
    const result = await auditPage(fetcher, path, { path, isHome: path === HOME, siteOrigin }, origin, allowed);
    pageItems.push(...result.items);
    if (result.visited) visited.push(result.visited);
  }
  const resumeJson = resumeJsonItem(await fetcher("/resume.json", "application/json"));
  const feed = visited.flatMap((v) => v.facts.feedHrefs)[0];
  const feedPath = mapPath(feed, origin, allowed);
  const rss = rssItem(feedPath ? await fetcher(feedPath) : void 0, feedPath ?? void 0);
  const items = [...robots.items, ...sitemap.items, ...llms, ...llmsFull, ...pageItems, resumeJson, rss, profilePageItem(visited), securityHeadersItem(home, new URL(origin).protocol === "https:")];
  const summary = summarize(items);
  return { ok: summary.fail === 0, url: origin, siteOrigin, pages, summary, items };
}
function declaredOrigin(home, firstSitemapUrl, origin, local) {
  if (!local) return origin;
  const canonical = home.status === 200 ? parseHtml(home.body).links.find((l) => l.rel.split(/\s+/).includes("canonical"))?.href : void 0;
  for (const candidate of [canonical, firstSitemapUrl]) {
    if (candidate && /^https?:\/\//i.test(candidate) && !safeOrigin(candidate).startsWith("invalid:")) return safeOrigin(candidate);
  }
  return origin;
}
function pathOf(href, origin, local) {
  if (!href) return null;
  try {
    const url = new URL(href, origin);
    return local || url.origin === origin ? `${url.pathname}${url.search}` : null;
  } catch {
    return null;
  }
}
function mapPath(href, origin, allowed, base = HOME) {
  if (!href) return null;
  try {
    const url = new URL(href, new URL(base, origin));
    return allowed.has(url.origin) ? `${url.pathname}${url.search}` : null;
  } catch {
    return null;
  }
}
async function readSitemap(fetcher, res, allowed) {
  const first = sitemapItems(res, allowed);
  if (!(res.status === 200 && /<sitemapindex[\s>]/.test(res.body))) return first;
  const children = first.urls.slice(0, MAX_SITEMAP_FILES);
  const items = [...first.items];
  const urls = [];
  for (const child of children) {
    const childPath = mapPath(child, [...allowed][0], allowed);
    const childRes = childPath ? await fetcher(childPath, "application/xml") : void 0;
    items.push(sitemapChildItem(child, childRes, allowed));
    if (childRes?.status === 200) urls.push(...locs(childRes.body));
  }
  const skipped = first.urls.length - children.length;
  if (skipped > 0) items.push(item("sitemap.child", SITE_SCOPE, "warn", `${skipped} more child sitemap(s) were not read`, `only the first ${MAX_SITEMAP_FILES} are crawled`, "Audit the remaining pages with --pages."));
  return { items, urls };
}
function normalizePath(value) {
  const url = new URL(value, "http://normalize.invalid");
  return `${url.pathname}${url.search}`;
}
function choosePages(options, sitemapUrls, origin, allowed) {
  const cap = options.maxPages ?? MAX_PAGES;
  if (options.pages?.length) return [...new Set(options.pages.map(normalizePath))].slice(0, cap);
  const discovered = sitemapUrls.map((u) => mapPath(u, origin, allowed)).filter((p) => p !== null && p !== HOME);
  return [HOME, ...[...new Set(discovered)].sort()].slice(0, cap);
}
async function auditPage(fetcher, path, ctx, origin, allowed) {
  const res = await fetcher(path, HTML_ACCEPT);
  if (res.status !== 200) return { items: [item("page.fetch", path, "fail", "page does not load", describeFetch(res), "Make the page return HTTP 200 on the audited URL, or remove it from the sitemap.")] };
  const fetched = judge(!res.truncated, "warn", "page.fetch", path, res.truncated ? "page response was truncated at the byte limit; later tags may be missed" : "page loads (HTTP 200)", `${res.contentType}, ${res.body.length} bytes`, "Reduce the size of the HTML, or audit with a larger limit.");
  const page = parseHtml(res.body);
  const jsonLd = readJsonLd(page);
  const facts = pageFacts(page, jsonLd);
  const checks = [
    fetched,
    titleItem(page, path),
    descriptionItem(page, path),
    canonicalItem(page, ctx),
    openGraphItem(page, path),
    twitterItem(page, path),
    h1Item(page, path),
    langItem(page, path),
    jsonLdItem(jsonLd, facts, ctx),
    imagesItem(page, path)
  ];
  const twin = await markdownTwinItem(fetcher, facts, ctx, origin, allowed);
  return { items: twin ? [...checks, twin] : checks, visited: { path, facts } };
}
var isMarkdown = (res) => res.status === 200 && res.contentType.toLowerCase().includes(MARKDOWN_TYPE);
async function markdownTwinItem(fetcher, facts, ctx, origin, allowed) {
  const id = "page.markdown-twin";
  const fix = 'Serve a markdown twin of the page (for example /index.md) with Content-Type text/markdown and advertise it with <link rel="alternate" type="text/markdown"> (alternates.types in Next.js metadata).';
  const advertised = facts.markdownHrefs[0];
  if (advertised) {
    const twinPath = mapPath(advertised, origin, allowed, ctx.path);
    if (!twinPath) return item(id, ctx.path, "fail", "the advertised markdown twin is on another origin", advertised, fix);
    const res = await fetcher(twinPath, "text/markdown, text/plain;q=0.8, */*;q=0.1");
    const evidence = `${twinPath}: ${res.error ?? `HTTP ${res.status} ${res.contentType}`}`;
    return judge(isMarkdown(res), "fail", id, ctx.path, "the advertised markdown twin loads as text/markdown", evidence, fix);
  }
  if (!ctx.isHome) return null;
  const negotiated = await fetcher(ctx.path, "text/markdown");
  if (isMarkdown(negotiated)) return pass(id, ctx.path, "the home page answers Accept: text/markdown with markdown");
  return item(id, ctx.path, "warn", "the home page offers no markdown version", "no <link rel=alternate type=text/markdown> and no Accept: text/markdown support", fix);
}
function profilePageItem(visited) {
  const id = "jsonld.profilepage";
  const candidates = visited.filter((v) => [HOME, RESUME].includes(trimSlash(v.path.split("?")[0])));
  if (candidates.length === 0) return item(id, SITE_SCOPE, "warn", "ProfilePage was not checked: neither the home nor the resume page was audited", void 0, "Include / in --pages to check for the ProfilePage JSON-LD node.");
  const holders = candidates.filter((v) => v.facts.types.has("ProfilePage"));
  return judge(holders.length > 0, "fail", id, SITE_SCOPE, "a ProfilePage JSON-LD node is on the home or resume page", holders.length ? holders.map((h) => h.path).join(", ") : `checked: ${candidates.map((v) => v.path).join(", ")}`, "Add a ProfilePage JSON-LD node whose mainEntity is your Person on the home page.");
}

// src/seo-audit.ts
var USAGE = "usage: seo-audit --url <http(s)://origin> [--pages /a,/b] [--timeout-ms <ms>] [--max-bytes <n>] [--deadline-ms <ms>]";
function parsePages(value) {
  if (value === void 0) return void 0;
  const pages = value.split(",").map((p) => p.trim()).filter(Boolean);
  const bad = pages.find((p) => !p.startsWith("/") || p.startsWith("//"));
  if (bad || pages.length === 0) throw new UsageError(`--pages takes comma-separated paths that start with /, got "${bad ?? value}"`);
  return pages;
}
async function main(argv) {
  const { strings } = parseArgs(argv, { string: ["url", "pages", "timeout-ms", "max-bytes", "deadline-ms"], positionals: { max: 0 }, usage: USAGE });
  if (!strings["url"]) throw new UsageError(`--url is required
${USAGE}`);
  const url = parseHttpOrigin(strings["url"], "url");
  const pages = parsePages(strings["pages"]);
  const timeoutMs = parsePositiveInt(strings["timeout-ms"], "timeout-ms", DEFAULT_TIMEOUT_MS);
  const maxBytes = parsePositiveInt(strings["max-bytes"], "max-bytes", DEFAULT_MAX_BYTES);
  const deadlineMs = parsePositiveInt(strings["deadline-ms"], "deadline-ms", DEFAULT_DEADLINE_MS);
  const report = await auditSite({ url, pages, timeoutMs, maxBytes, deadlineMs, maxPages: MAX_PAGES });
  console.log(JSON.stringify(report, null, 2));
  return report.ok ? EXIT.ok : EXIT.rejected;
}
if (isMain(import.meta.url)) await runMain(main);
export {
  main
};
