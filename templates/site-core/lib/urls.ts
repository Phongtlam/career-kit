import type { SiteConfig } from "./site-config-types";

/** Absolute url for a site path ("/resume" or "resume"); "/" gives the origin. */
export function absoluteUrl(config: Pick<SiteConfig, "url">, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? config.url : `${config.url}${clean}`;
}

export const postPath = (slug: string) => `/writing/${encodeURI(slug)}`;
export const postMarkdownPath = (slug: string) => `${postPath(slug)}.md`;
export const postOgImagePath = (slug: string) => `${postPath(slug)}/opengraph-image`;
export const HOME_OG_IMAGE_PATH = "/opengraph-image";
export const RESUME_JSON_PATH = "/resume.json";
export const RSS_PATH = "/rss.xml";
