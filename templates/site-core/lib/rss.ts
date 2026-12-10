import type { Post } from "./posts";
import { postModified } from "./posts";
import type { SiteConfig } from "./site-config-types";
import { RSS_PATH, absoluteUrl, postPath } from "./urls";

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
/** RFC 822 date at midnight UTC. */
const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString();

export function buildRss(config: SiteConfig, posts: Post[]): string {
  const newest = posts.map(postModified).sort().at(-1) ?? config.lastUpdated;
  const items = posts.map((post) => {
    const url = escapeXml(absoluteUrl(config, postPath(post.slug)));
    return [
      "    <item>",
      `      <title>${escapeXml(post.title)}</title>`,
      `      <link>${url}</link>`,
      `      <guid isPermaLink="true">${url}</guid>`,
      `      <pubDate>${rfc822(post.date)}</pubDate>`,
      `      <description>${escapeXml(post.description)}</description>`,
      ...post.tags.map((t) => `      <category>${escapeXml(t)}</category>`),
      "    </item>",
    ].join("\n");
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escapeXml(config.name)}: writing</title>`,
    `    <link>${escapeXml(absoluteUrl(config, "/writing"))}</link>`,
    `    <description>${escapeXml(config.description)}</description>`,
    `    <language>${escapeXml(config.locale)}</language>`,
    ...(newest ? [`    <lastBuildDate>${rfc822(newest)}</lastBuildDate>`] : []),
    `    <atom:link href="${escapeXml(absoluteUrl(config, RSS_PATH))}" rel="self" type="application/rss+xml" />`,
    ...items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
