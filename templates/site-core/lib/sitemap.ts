import type { MetadataRoute } from "next";
import { postModified, type Post } from "./posts";
import type { SiteConfig } from "./site-config-types";
import { absoluteUrl, postPath } from "./urls";

const latest = (dates: string[]) => dates.sort().at(-1);

/** Every page and post with a real lastModified date; the field is left out when no date is known. Never uses the build time or file mtimes. */
export function buildSitemap(config: SiteConfig, posts: Post[]): MetadataRoute.Sitemap {
  const newestPost = latest(posts.map(postModified));
  const profileDate = config.lastUpdated;
  const home = latest([...(profileDate ? [profileDate] : []), ...(newestPost ? [newestPost] : [])]);
  const dated = (date: string | undefined) => (date ? { lastModified: date } : {});
  return [
    { url: absoluteUrl(config, "/"), ...dated(home), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl(config, "/resume"), ...dated(profileDate), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl(config, "/projects"), ...dated(profileDate), changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl(config, "/writing"), ...dated(newestPost ?? profileDate), changeFrequency: "weekly", priority: 0.7 },
    ...posts.map((p) => ({ url: absoluteUrl(config, postPath(p.slug)), lastModified: postModified(p), changeFrequency: "yearly" as const, priority: 0.6 })),
  ];
}
