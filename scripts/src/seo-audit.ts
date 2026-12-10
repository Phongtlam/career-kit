// Usage: seo-audit --url <origin> [--pages /a,/b] [--timeout-ms 10000] [--max-bytes 2000000] [--deadline-ms 120000]
// Audits a site's SEO and agent-SEO files and pages with plain fetch (no JavaScript is run) and prints a JSON report:
// { ok, url, siteOrigin, pages, summary: {pass, warn, fail}, items: [{ id, scope, status, message, evidence, fix }] }.
// The checks overlap with the site-core e2e specs (llms.txt format is one shared rule): robots.txt (sitemap line, AI crawler policy), sitemap.xml, llms.txt and llms-full.txt,
// per page title, description, canonical, Open Graph and Twitter tags, one h1, lang, JSON-LD, markdown twin and image alt text,
// plus /resume.json, the RSS feed and security headers (those only warn).
// The crawl is deterministic: fixed order, one request at a time, a timeout (spanning redirects) and a byte limit per response, one overall deadline (--deadline-ms) for the whole crawl, same origin only
// (a redirect to another origin is refused). Without --pages the pages come from /sitemap.xml (home first, sorted, at most 50).
// Exit codes: 0 no failures (warnings allowed), 1 at least one failed item, 2 usage (bad --url, --pages or flags), 3 I/O error.
import { EXIT, UsageError, isMain, parseArgs, parseHttpOrigin, parsePositiveInt, runMain } from "./lib/cli";
import { DEFAULT_DEADLINE_MS, DEFAULT_MAX_BYTES, DEFAULT_TIMEOUT_MS } from "./lib/http-fetch";
import { MAX_PAGES, auditSite } from "./lib/seo-run";

const USAGE = "usage: seo-audit --url <http(s)://origin> [--pages /a,/b] [--timeout-ms <ms>] [--max-bytes <n>] [--deadline-ms <ms>]";

function parsePages(value: string | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  const pages = value.split(",").map((p) => p.trim()).filter(Boolean);
  const bad = pages.find((p) => !p.startsWith("/") || p.startsWith("//"));
  if (bad || pages.length === 0) throw new UsageError(`--pages takes comma-separated paths that start with /, got "${bad ?? value}"`);
  return pages;
}

export async function main(argv: string[]): Promise<number> {
  const { strings } = parseArgs(argv, { string: ["url", "pages", "timeout-ms", "max-bytes", "deadline-ms"], positionals: { max: 0 }, usage: USAGE });
  if (!strings["url"]) throw new UsageError(`--url is required\n${USAGE}`);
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
