// The seo-audit crawl: fetches a fixed set of site files and pages from one origin, in a fixed order, with plain fetch,
// and checks the agent-SEO list; it overlaps with the site-core e2e specs. See ../seo-audit.ts for the command line.
import { MARKDOWN_TYPE, createFetcher, type CrawlOptions, type Fetched, type Fetcher } from "./http-fetch";
import { parseHtml } from "./seo-html";
import { canonicalItem, descriptionItem, h1Item, imagesItem, jsonLdItem, langItem, openGraphItem, pageFacts, readJsonLd, titleItem, twitterItem, type PageContext, type PageFacts } from "./seo-page-checks";
import { describeFetch, llmsItems, resumeJsonItem, robotsItems, rssItem, safeOrigin, securityHeadersItem, sitemapChildItem, sitemapItems } from "./seo-site-checks";
import { SITE_SCOPE, item, judge, pass, summarize, type AuditItem, type AuditReport } from "./seo-types";
import { locs } from "./seo-xml";
import { trimSlash } from "./seo-page-checks";

export type { AuditItem, AuditReport, Status } from "./seo-types";

export const MAX_PAGES = 50;
const MAX_SITEMAP_FILES = 5;

const HTML_ACCEPT = "text/html,application/xhtml+xml";
const HOME = "/";
const OFF_ORIGIN = "another origin";
const RESUME = "/resume";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export interface AuditOptions extends CrawlOptions {
  /** Origin to audit: `https://example.com` or `http://localhost:3000`. */
  url: string;
  /** Page paths to audit instead of the sitemap listing. */
  pages?: string[];
  maxPages?: number;
}

export const isLocalHost = (hostname: string): boolean => LOCAL_HOSTS.has(hostname) || hostname.endsWith(".localhost");

interface Visited {
  path: string;
  facts: PageFacts;
}

export async function auditSite(options: AuditOptions): Promise<AuditReport> {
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
  const pageItems: AuditItem[] = [];
  const visited: Visited[] = [];
  for (const path of pages) {
    const result = await auditPage(fetcher, path, { path, isHome: path === HOME, siteOrigin }, origin, allowed);
    pageItems.push(...result.items);
    if (result.visited) visited.push(result.visited);
  }

  const resumeJson = resumeJsonItem(await fetcher("/resume.json", "application/json"));
  const feed = visited.flatMap((v) => v.facts.feedHrefs)[0];
  const feedPath = mapPath(feed, origin, allowed);
  const rss = rssItem(feedPath ? await fetcher(feedPath) : undefined, feedPath ?? undefined);
  const items = [...robots.items, ...sitemap.items, ...llms, ...llmsFull, ...pageItems, resumeJson, rss, profilePageItem(visited), securityHeadersItem(home, new URL(origin).protocol === "https:")];
  const summary = summarize(items);
  return { ok: summary.fail === 0, url: origin, siteOrigin, pages, summary, items };
}

/** A local build declares its production URL in its canonical links (else its sitemap); a deployed site must declare the origin it is served from. */
function declaredOrigin(home: Fetched, firstSitemapUrl: string | undefined, origin: string, local: boolean): string {
  if (!local) return origin;
  const canonical = home.status === 200 ? parseHtml(home.body).links.find((l) => l.rel.split(/\s+/).includes("canonical"))?.href : undefined;
  for (const candidate of [canonical, firstSitemapUrl]) {
    if (candidate && /^https?:\/\//i.test(candidate) && !safeOrigin(candidate).startsWith("invalid:")) return safeOrigin(candidate);
  }
  return origin;
}

/** The path of a URL that may sit on any origin when auditing locally, else only on the audited origin. */
function pathOf(href: string | undefined, origin: string, local: boolean): string | null {
  if (!href) return null;
  try {
    const url = new URL(href, origin);
    return local || url.origin === origin ? `${url.pathname}${url.search}` : null;
  } catch {
    return null;
  }
}

/** Maps a URL or path on an allowed origin to a path on the audited origin; null for anything else (never fetched). */
function mapPath(href: string | undefined, origin: string, allowed: Set<string>, base = HOME): string | null {
  if (!href) return null;
  try {
    const url = new URL(href, new URL(base, origin));
    return allowed.has(url.origin) ? `${url.pathname}${url.search}` : null;
  } catch {
    return null;
  }
}

async function readSitemap(fetcher: Fetcher, res: Fetched, allowed: Set<string>): Promise<{ items: AuditItem[]; urls: string[] }> {
  const first = sitemapItems(res, allowed);
  if (!(res.status === 200 && /<sitemapindex[\s>]/.test(res.body))) return first;
  const children = first.urls.slice(0, MAX_SITEMAP_FILES);
  const items = [...first.items];
  const urls: string[] = [];
  for (const child of children) {
    const childPath = mapPath(child, [...allowed][0]!, allowed);
    const childRes = childPath ? await fetcher(childPath, "application/xml") : undefined;
    items.push(sitemapChildItem(child, childRes, allowed));
    if (childRes?.status === 200) urls.push(...locs(childRes.body));
  }
  const skipped = first.urls.length - children.length;
  if (skipped > 0) items.push(item("sitemap.child", SITE_SCOPE, "warn", `${skipped} more child sitemap(s) were not read`, `only the first ${MAX_SITEMAP_FILES} are crawled`, "Audit the remaining pages with --pages."));
  return { items, urls };
}

/** Page paths from the user or the sitemap in one spelling: dot segments resolved, characters encoded, fragment dropped. */
function normalizePath(value: string): string {
  const url = new URL(value, "http://normalize.invalid");
  return `${url.pathname}${url.search}`;
}

/** `--pages` wins; otherwise the home page then the sitemap URLs on this site, sorted, capped. */
function choosePages(options: AuditOptions, sitemapUrls: string[], origin: string, allowed: Set<string>): string[] {
  const cap = options.maxPages ?? MAX_PAGES;
  if (options.pages?.length) return [...new Set(options.pages.map(normalizePath))].slice(0, cap);
  const discovered = sitemapUrls.map((u) => mapPath(u, origin, allowed)).filter((p): p is string => p !== null && p !== HOME);
  return [HOME, ...[...new Set(discovered)].sort()].slice(0, cap);
}

async function auditPage(fetcher: Fetcher, path: string, ctx: PageContext, origin: string, allowed: Set<string>): Promise<{ items: AuditItem[]; visited?: Visited }> {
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
    imagesItem(page, path),
  ];
  const twin = await markdownTwinItem(fetcher, facts, ctx, origin, allowed);
  return { items: twin ? [...checks, twin] : checks, visited: { path, facts } };
}

const isMarkdown = (res: Fetched) => res.status === 200 && res.contentType.toLowerCase().includes(MARKDOWN_TYPE);

/** An advertised twin must load as markdown; with none advertised, the home page may negotiate it with Accept. */
async function markdownTwinItem(fetcher: Fetcher, facts: PageFacts, ctx: PageContext, origin: string, allowed: Set<string>): Promise<AuditItem | null> {
  const id = "page.markdown-twin";
  const fix = "Serve a markdown twin of the page (for example /index.md) with Content-Type text/markdown and advertise it with <link rel=\"alternate\" type=\"text/markdown\"> (alternates.types in Next.js metadata).";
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

/** The e2e specs put ProfilePage on the home page; a resume page may carry it instead. Not judged when neither page was audited. */
function profilePageItem(visited: Visited[]): AuditItem {
  const id = "jsonld.profilepage";
  const candidates = visited.filter((v) => [HOME, RESUME].includes(trimSlash(v.path.split("?")[0]!)));
  if (candidates.length === 0) return item(id, SITE_SCOPE, "warn", "ProfilePage was not checked: neither the home nor the resume page was audited", undefined, "Include / in --pages to check for the ProfilePage JSON-LD node.");
  const holders = candidates.filter((v) => v.facts.types.has("ProfilePage"));
  return judge(holders.length > 0, "fail", id, SITE_SCOPE, "a ProfilePage JSON-LD node is on the home or resume page", holders.length ? holders.map((h) => h.path).join(", ") : `checked: ${candidates.map((v) => v.path).join(", ")}`, "Add a ProfilePage JSON-LD node whose mainEntity is your Person on the home page.");
}
