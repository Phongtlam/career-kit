// Whole-site checks for seo-audit: robots.txt, sitemap.xml, llms.txt, llms-full.txt, /resume.json, the RSS feed and security headers.
// Each function takes already fetched responses and returns items; none of them does I/O.
import { SEARCH_AND_ANSWER, TRAINING } from "../../../templates/site-core/lib/ai-crawlers";
import { llmsFormat } from "../../../templates/site-core/lib/seo-rules";
import type { Fetched } from "./http-fetch";
import { allowsEverything, blocksEverything, parseRobots, type Robots } from "./seo-robots";
import { SITE_SCOPE, item, judge, pass, type AuditItem } from "./seo-types";
import { locs, xmlProblem } from "./seo-xml";

const AI_CRAWLERS = new Map([...TRAINING, ...SEARCH_AND_ANSWER].map((name) => [name.toLowerCase(), name]));
const SEARCH_NAMES = new Set(SEARCH_AND_ANSWER.map((name) => name.toLowerCase()));
const MAX_SHOWN = 5;
const MIN_SECURITY_HEADERS: readonly { header: string; label: string }[] = [
  { header: "x-content-type-options", label: "X-Content-Type-Options" },
  { header: "referrer-policy", label: "Referrer-Policy" },
  { header: "content-security-policy", label: "Content-Security-Policy" },
];

const found = (res: Fetched) => res.status === 200;
const shown = (values: string[]) => values.slice(0, MAX_SHOWN).join(", ") + (values.length > MAX_SHOWN ? `, and ${values.length - MAX_SHOWN} more` : "");
export const describeFetch = (res: Fetched) => res.error ?? `HTTP ${res.status}`;

// ---- robots.txt ----

export function robotsItems(res: Fetched): { items: AuditItem[]; robots: Robots } {
  const fix = "Add app/robots.ts (Next.js) that returns rules and a sitemap URL, or serve a robots.txt at the site root.";
  if (!found(res)) {
    const missing = describeFetch(res);
    return {
      robots: { groups: [], sitemaps: [] },
      items: [
        item("robots.present", SITE_SCOPE, "fail", "robots.txt is missing", missing, fix),
        item("robots.sitemap", SITE_SCOPE, "fail", "robots.txt does not point at a sitemap (no robots.txt)", missing, fix),
        item("robots.ai-policy", SITE_SCOPE, "fail", "no AI crawler policy (no robots.txt)", missing, fix),
      ],
    };
  }
  const robots = parseRobots(res.body);
  const absolute = robots.sitemaps.filter((url) => /^https?:\/\//i.test(url));
  return {
    robots,
    items: [
      pass("robots.present", SITE_SCOPE, "robots.txt is served", `${robots.groups.length} user-agent group(s)`),
      judge(absolute.length > 0, "fail", "robots.sitemap", SITE_SCOPE, "robots.txt has an absolute Sitemap line", absolute[0] ?? "no Sitemap: line", "Add `Sitemap: https://your-domain/sitemap.xml` (the sitemap field of Next.js robots.ts)."),
      aiPolicyItem(robots),
    ],
  };
}

function aiPolicyItem(robots: Robots): AuditItem {
  const id = "robots.ai-policy";
  const everyone = robots.groups.filter((g) => g.agents.includes("*"));
  if (everyone.some(blocksEverything)) {
    return item(id, SITE_SCOPE, "fail", "robots.txt blocks every crawler", "User-agent: * has Disallow: /", "Allow search and answer crawlers: use Allow: / for `*` and block only training crawlers if you want to opt out of training.");
  }
  const named = robots.groups.flatMap((g) => g.agents.filter((a) => AI_CRAWLERS.has(a)).map((a) => ({ agent: a, blocked: blocksEverything(g) })));
  if (named.length > 0) {
    const blockedAnswerBots = named.filter((n) => n.blocked && SEARCH_NAMES.has(n.agent)).map((n) => AI_CRAWLERS.get(n.agent)!);
    const names = shown(named.map((n) => AI_CRAWLERS.get(n.agent)!));
    if (blockedAnswerBots.length > 0) {
      return item(id, SITE_SCOPE, "warn", "robots.txt blocks AI search and answer crawlers", `blocked: ${shown(blockedAnswerBots)}`, "Keep search and answer crawlers allowed so the site can appear in AI answers; block only training crawlers.");
    }
    return pass(id, SITE_SCOPE, "robots.txt states an AI crawler policy", `names AI crawlers: ${names}`);
  }
  if (everyone.some(allowsEverything)) return pass(id, SITE_SCOPE, "robots.txt allows all crawlers, AI crawlers included", "User-agent: * Allow: / (allow-all policy)");
  return item(id, SITE_SCOPE, "warn", "robots.txt does not state an AI crawler policy", "no Allow: / for `*` and no AI crawler is named", "State a policy: `User-agent: *` with `Allow: /`, or name GPTBot, ClaudeBot and the others explicitly (see lib/ai-crawlers in the career-kit site).");
}

// ---- sitemap.xml ----

export function sitemapItems(res: Fetched, allowedOrigins: Set<string>): { items: AuditItem[]; urls: string[] } {
  const fix = "Add app/sitemap.ts (Next.js) listing every public page with absolute URLs on your site origin.";
  if (!found(res)) return { urls: [], items: [item("sitemap.valid", SITE_SCOPE, "fail", "sitemap.xml is missing", describeFetch(res), fix)] };
  const urls = locs(res.body);
  const problem = !/<(urlset|sitemapindex)[\s>]/.test(res.body) ? "no <urlset> element" : xmlProblem(res.body) ?? (urls.length === 0 ? "no <loc> entries" : undefined);
  const items = [judge(problem === undefined, "fail", "sitemap.valid", SITE_SCOPE, "sitemap.xml is a valid urlset with URLs", problem ?? `${urls.length} URL(s)`, fix)];
  const offOrigin = urls.filter((url) => !allowedOrigins.has(safeOrigin(url)));
  items.push(judge(offOrigin.length === 0, "fail", "sitemap.same-origin", SITE_SCOPE, "every sitemap URL is on the site origin", offOrigin.length ? `off-origin: ${shown(offOrigin)}` : `origin ${[...allowedOrigins][0]}`, "Build sitemap URLs from one site URL setting so they all share the canonical origin."));
  return { urls, items };
}

/** One child of a sitemap index: it must load, be well-formed, be a urlset and list URLs on the site origin. */
export function sitemapChildItem(child: string, res: Fetched | undefined, allowedOrigins: Set<string>): AuditItem {
  const id = "sitemap.child";
  const fix = "Make every child sitemap listed in the index load as a well-formed <urlset> of same-origin URLs.";
  if (!res) return item(id, child, "fail", "the child sitemap is on another origin and was not fetched", child, fix);
  if (!found(res)) return item(id, child, "fail", "the child sitemap does not load", describeFetch(res), fix);
  const urls = locs(res.body);
  const problem = !/<urlset[\s>]/.test(res.body) ? "no <urlset> element" : xmlProblem(res.body) ?? (urls.length === 0 ? "no <loc> entries" : undefined);
  if (problem) return item(id, child, "fail", "the child sitemap is not a valid urlset", problem, fix);
  const offOrigin = urls.filter((url) => !allowedOrigins.has(safeOrigin(url)));
  return judge(offOrigin.length === 0, "fail", id, child, "the child sitemap is a valid same-origin urlset", offOrigin.length ? `off-origin: ${shown(offOrigin)}` : `${urls.length} URL(s)`, fix);
}

export function safeOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return `invalid:${url}`;
  }
}

// ---- llms.txt ----

export function llmsItems(res: Fetched, full: boolean): AuditItem[] {
  const id = full ? "llms-full" : "llms";
  const file = full ? "llms-full.txt" : "llms.txt";
  const status = full ? "warn" : "fail";
  if (!found(res)) return [item(`${id}.present`, SITE_SCOPE, status, `${file} is missing`, describeFetch(res), `Serve ${file} at the site root (a Next.js route handler at app/${file}/route.ts). Format: https://llmstxt.org`)];
  const { firstLine, hasSummary, ok } = llmsFormat(res.body, !full);
  const needsSummary = !full;
  const evidence = `first line: ${firstLine.slice(0, 60) || "(empty)"}; summary line: ${hasSummary ? "yes" : "no"}`;
  return [pass(`${id}.present`, SITE_SCOPE, `${file} is served`, `${res.body.length} bytes`), judge(ok, status, `${id}.format`, SITE_SCOPE, `${file} starts with an H1${needsSummary ? " and a > summary" : ""}`, evidence, `Start ${file} with "# Your Name", then a blank line and "> one-sentence summary" (llmstxt.org format).`)];
}

// ---- /resume.json ----

export function resumeJsonItem(res: Fetched): AuditItem {
  const id = "resume-json.shape";
  const fix = "Serve your JSON Resume at /resume.json (a route handler returning application/json with basics.name and a work array). Schema: https://jsonresume.org/schema";
  if (!found(res)) return item(id, SITE_SCOPE, "fail", "/resume.json is missing", describeFetch(res), fix);
  let data: unknown;
  try {
    data = JSON.parse(res.body);
  } catch {
    return item(id, SITE_SCOPE, "fail", "/resume.json is not valid JSON", res.body.slice(0, 40), fix);
  }
  const basics = (data as { basics?: { name?: unknown } } | null)?.basics;
  if (typeof basics?.name !== "string" || basics.name === "") return item(id, SITE_SCOPE, "fail", "/resume.json is not JSON Resume shaped", "basics.name is missing", fix);
  const work = (data as { work?: unknown }).work;
  if (!Array.isArray(work) || work.length === 0) return item(id, SITE_SCOPE, "warn", "/resume.json has no work entries", "work is missing or empty", fix);
  return pass(id, SITE_SCOPE, "/resume.json is JSON Resume shaped", `basics.name and ${work.length} work entr${work.length === 1 ? "y" : "ies"}`);
}

// ---- RSS ----

export function rssItem(res: Fetched | undefined, href: string | undefined): AuditItem {
  const id = "rss.valid";
  if (!res || !href) return pass(id, SITE_SCOPE, "no RSS feed is linked, nothing to check");
  const fix = "Serve a well-formed RSS 2.0 or Atom feed at the linked URL, or remove the <link rel=\"alternate\" type=\"application/rss+xml\"> tag.";
  if (!found(res)) return item(id, SITE_SCOPE, "fail", "the linked RSS feed does not load", `${href}: ${describeFetch(res)}`, fix);
  const problem = !/<(rss|feed)[\s>]/.test(res.body) ? "no <rss> or <feed> element" : xmlProblem(res.body);
  return judge(problem === undefined, "fail", id, SITE_SCOPE, "the RSS feed is well-formed XML", problem ?? href, fix);
}

// ---- security headers (never a failure) ----

export function securityHeadersItem(res: Fetched, secure: boolean): AuditItem {
  const id = "headers.security";
  const missing = MIN_SECURITY_HEADERS.filter((h) => !res.headers[h.header]).map((h) => h.label);
  const framing = res.headers["x-frame-options"] || /frame-ancestors/i.test(res.headers["content-security-policy"] ?? "");
  if (!framing) missing.push("X-Frame-Options or CSP frame-ancestors");
  if (secure && !res.headers["strict-transport-security"]) missing.push("Strict-Transport-Security");
  return judge(missing.length === 0, "warn", id, SITE_SCOPE, "the home page sends the basic security headers", missing.length ? `missing: ${missing.join(", ")}` : "all present", "Add them in next.config headers() (or your host's header config): nosniff, a strict Referrer-Policy, a Content-Security-Policy, framing protection, and HSTS on https.");
}
