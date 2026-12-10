// Usage: node modules/feed-import/refresh.mjs [--url <feed url>]     (pnpm feed:refresh)
// Fetches the RSS or Atom feed named in site.config.ts (moduleOptions.feedImport.url) and writes data/feed-cache.json. `next build`
// reads only that file, so builds never need the network. On any fetch or parse problem the existing cache is kept and the
// script still exits 0 (a failed refresh must not break a deploy); exit 2 means usage (no feed URL configured).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseFeed, safeHttpUrl } from "./parse.mjs";

export const FETCH_TIMEOUT_MS = 5000;
const MAX_FEED_BYTES = 2_000_000;
const CONFIG_PATTERN = /siteConfig\s*:\s*SiteConfig\s*=\s*(\{[\s\S]*\})\s*;?\s*$/;

/** The site.config.ts object. The file is generated JSON, so it can be read without a TypeScript loader. */
export function readSiteConfig(source) {
  const match = CONFIG_PATTERN.exec(source);
  if (!match) throw new Error("site.config.ts is not in the generated format");
  return JSON.parse(match[1]);
}

export function feedUrlFrom(config, override) {
  return safeHttpUrl(override ?? config?.moduleOptions?.feedImport?.url);
}

async function fetchFeed(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" }, redirect: "follow" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return readCapped(response, MAX_FEED_BYTES);
}

/** Reads a response body as text, aborting as soon as it passes `maxBytes` instead of buffering a huge download. */
export async function readCapped(response, maxBytes) {
  const tooLarge = () => new Error(`feed is larger than ${maxBytes / 1_000_000} MB`);
  if (!response.body) {
    const text = await response.text();
    if (Buffer.byteLength(text) > maxBytes) throw tooLarge();
    return text;
  }
  const decoder = new TextDecoder();
  let received = 0;
  let text = "";
  for await (const chunk of response.body) {
    received += chunk.byteLength;
    if (received > maxBytes) {
      await response.body.cancel().catch(() => {});
      throw tooLarge();
    }
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

export async function refresh({ cwd = process.cwd(), url: override, fetchText = fetchFeed, now = () => new Date() } = {}) {
  const config = readSiteConfig(readFileSync(join(cwd, "site.config.ts"), "utf8"));
  const url = feedUrlFrom(config, override);
  if (!url) return { status: 2, message: "no feed url: set x-careerkit.site.modules.feedImport.url in the profile (then regenerate) or pass --url <https://...>" };
  const cacheFile = join(cwd, "data", "feed-cache.json");
  try {
    const items = parseFeed(await fetchText(url));
    if (items.length === 0) return { status: 0, message: `warning: ${url} returned no usable items; kept the existing cache` };
    mkdirSync(dirname(cacheFile), { recursive: true });
    writeFileSync(cacheFile, `${JSON.stringify({ url, fetchedAt: now().toISOString(), items }, null, 2)}\n`);
    return { status: 0, message: `wrote ${items.length} item(s) to data/feed-cache.json` };
  } catch (error) {
    const kept = existsSync(cacheFile) ? "kept the existing cache" : "no cache yet; the site builds without external posts";
    return { status: 0, message: `warning: could not refresh ${url} (${error.message}); ${kept}` };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const flag = process.argv.indexOf("--url");
  const { status, message } = await refresh({ url: flag > 0 ? process.argv[flag + 1] : undefined });
  (status === 0 ? console.log : console.error)(message);
  process.exitCode = status;
}
