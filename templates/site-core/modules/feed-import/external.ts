// External posts imported from an RSS or Atom feed. The build reads only data/feed-cache.json (written by `pnpm feed:refresh`),
// so `next build` never touches the network and builds are reproducible offline.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { SiteConfig } from "../../lib/site-config-types";
import { safeHttpUrl, sanitizeText } from "./parse.mjs";

export interface ExternalPost {
  title: string;
  /** Absolute http(s) link to the post on the other site. */
  url: string;
  /** YYYY-MM-DD */
  date: string;
  description: string;
  external: true;
}

export const FEED_CACHE_FILE = "feed-cache.json";
const DATA_DIR = join(/*turbopackIgnore: true*/ process.cwd(), "data");
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TITLE_MAX = 200;
const DESCRIPTION_MAX = 280;

function toPost(raw: unknown): ExternalPost | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const item = raw as Record<string, unknown>;
  const url = safeHttpUrl(item["url"]);
  const title = sanitizeText(item["title"], TITLE_MAX);
  const date = typeof item["date"] === "string" && DATE_ONLY.test(item["date"]) ? item["date"] : undefined;
  if (!url || !title || !date) return undefined;
  return { title, url, date, description: sanitizeText(item["description"], DESCRIPTION_MAX), external: true };
}

/** Items of a feed-cache.json text, re-validated because the file is committed text anyone may have edited. Newest first. */
export function parseFeedCache(text: string): ExternalPost[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  const items = (data as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((raw) => toPost(raw) ?? []).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

/** The imported posts; empty when feedImport is off or there is no cache yet. */
export function loadExternalPosts(config: Pick<SiteConfig, "modules">, dir: string = DATA_DIR): ExternalPost[] {
  if (!config.modules.feedImport) return [];
  try {
    return parseFeedCache(readFileSync(/*turbopackIgnore: true*/ join(dir, FEED_CACHE_FILE), "utf8"));
  } catch {
    return [];
  }
}
