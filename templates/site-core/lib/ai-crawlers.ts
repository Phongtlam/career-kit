// The one place that lists AI crawlers. robots.txt is built from these lists and the aiCrawlers setting.
import type { MetadataRoute } from "next";
import type { SiteConfig } from "./site-config-types";

/** Crawlers that collect content to train models. Blocked in "block-training" mode. */
export const TRAINING: readonly string[] = [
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
  "Omgilibot",
];

/** Crawlers and agents that fetch pages to answer a user or power search. Always allowed. */
export const SEARCH_AND_ANSWER: readonly string[] = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Googlebot",
  "Bingbot",
  "DuckAssistBot",
];

const EVERYONE = "*";

export function buildRobots(config: Pick<SiteConfig, "url" | "aiCrawlers">): MetadataRoute.Robots {
  const sitemap = `${config.url}/sitemap.xml`;
  if (config.aiCrawlers === "allow") return { rules: [{ userAgent: EVERYONE, allow: "/" }], sitemap };
  return {
    rules: [
      { userAgent: EVERYONE, allow: "/" },
      { userAgent: [...SEARCH_AND_ANSWER], allow: "/" },
      { userAgent: [...TRAINING], disallow: "/" },
    ],
    sitemap,
  };
}
