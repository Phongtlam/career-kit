import type { ModuleOptions, SiteModuleFlags } from "../modules/options";
// Shape of the generated site.config.ts (written by scripts/src/profile-to-site.ts).
export type AiCrawlerMode = "allow" | "block-training";

// The module names, flags and options are defined once, in modules/options.ts.
export type { MapPlace, ModuleOptions, SiteModuleFlags } from "../modules/options";

export interface Social {
  network: string;
  url: string;
}

export interface OgImageColors {
  background: string;
  foreground: string;
}

export interface SiteConfig {
  /** Absolute site origin without a trailing slash. */
  url: string;
  name: string;
  /** Headline shown next to the name (the profile label). */
  title: string;
  description: string;
  locale: string;
  /** Twitter/X handle without the leading @. */
  twitter?: string;
  socials: Social[];
  theme: string;
  modules: SiteModuleFlags;
  moduleOptions?: ModuleOptions;
  aiCrawlers: AiCrawlerMode;
  ogImage?: OgImageColors;
  /** YYYY-MM-DD: `x-careerkit.site.updated`, else the latest date in the profile. Drives sitemap lastmod; absent when the profile has no dates. */
  lastUpdated?: string;
}
