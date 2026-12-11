// Metadata builders shared by every route so each one gets a canonical url, OG, Twitter and the alternates.
import type { Metadata } from "next";
import { postModified, type Post } from "./posts";
import type { SiteConfig } from "./site-config-types";
import { HOME_OG_IMAGE_PATH, RESUME_JSON_PATH, RSS_PATH, absoluteUrl, postMarkdownPath, postOgImagePath, postPath } from "./urls";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
export const MARKDOWN_TYPE = "text/markdown";

const twitterHandle = (config: SiteConfig) => (config.twitter ? `@${config.twitter.replace(/^@/, "")}` : undefined);

interface PageInput {
  /** Path of the route, "/" for home. */
  path: string;
  /** Page title without the site name (the layout template adds it). Omit for the home page. */
  title?: string;
  description?: string;
  /** Markdown twin path, when the route has one. */
  markdownPath?: string;
  type?: "profile" | "article" | "website";
  imagePath?: string;
  imageAlt?: string;
  published?: string;
  modified?: string;
}

function alternates(path: string, markdownPath: string | undefined): NonNullable<Metadata["alternates"]> {
  return {
    canonical: path,
    types: {
      ...(markdownPath ? { [MARKDOWN_TYPE]: markdownPath } : {}),
      "application/rss+xml": RSS_PATH,
      "application/json": RESUME_JSON_PATH,
    },
  };
}

/** Metadata for one route. Next replaces (does not merge) openGraph and twitter, so each page states them fully. */
export function pageMetadata(config: SiteConfig, input: PageInput): Metadata {
  const description = input.description ?? config.description;
  const fullTitle = input.title ? `${input.title} | ${config.name}` : `${config.name}: ${config.title}`;
  const image = { url: input.imagePath ?? HOME_OG_IMAGE_PATH, width: OG_WIDTH, height: OG_HEIGHT, alt: input.imageAlt ?? fullTitle };
  const creator = twitterHandle(config);
  return {
    ...(input.title ? { title: input.title } : {}),
    description,
    alternates: alternates(input.path, input.markdownPath),
    openGraph: {
      title: fullTitle,
      description,
      url: input.path,
      siteName: config.name,
      ...(config.locale.includes("-") ? { locale: config.locale.replace("-", "_") } : {}),
      type: input.type ?? "website",
      images: [image],
      ...(input.type === "article" ? { publishedTime: input.published, modifiedTime: input.modified, authors: [config.name] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image.url],
      ...(creator ? { creator } : {}),
    },
  };
}

export const homeMetadata = (config: SiteConfig): Metadata =>
  pageMetadata(config, { path: "/", markdownPath: "/index.md", type: "profile", description: config.description });

export function postMetadata(config: SiteConfig, post: Post): Metadata {
  return pageMetadata(config, {
    path: postPath(post.slug),
    title: post.title,
    description: post.description,
    markdownPath: postMarkdownPath(post.slug),
    type: "article",
    imagePath: postOgImagePath(post.slug),
    published: post.date,
    modified: postModified(post),
  });
}

/** Root layout metadata: base url, title template, defaults inherited by routes that do not override them. */
export function rootMetadata(config: SiteConfig): Metadata {
  return {
    metadataBase: new URL(absoluteUrl(config, "/")),
    title: { default: `${config.name}: ${config.title}`, template: `%s | ${config.name}` },
    description: config.description,
    authors: [{ name: config.name, url: config.url }],
    creator: config.name,
    alternates: { types: { "application/rss+xml": RSS_PATH } },
    robots: { index: true, follow: true },
  };
}
