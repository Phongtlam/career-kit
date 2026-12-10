// Keeps Open Graph and icon images offline. next/og draws text with one built-in Latin font; for any other script or an emoji it
// downloads a font (or emoji image) from Google Fonts or a CDN at build time, which needs the network and tells that host the
// visitor's name. So text outside the Latin range never reaches next/og: the image shows the site's hostname instead.
import type { SiteConfig } from "./site-config-types";

// Basic Latin, Latin-1 Supplement, Latin Extended-A/B, general punctuation and the euro sign.
const FONT_SAFE = /^[ -~ -ɏ‐-‧‰-⁞€]*$/;

export const isFontSafe = (text: string): boolean => FONT_SAFE.test(text);

/** Headline and subline for a card; when either has characters the built-in font cannot draw, the site hostname alone. */
export function ogLines(config: Pick<SiteConfig, "url">, headline: string, subline: string): { headline: string; subline: string } {
  if (isFontSafe(headline) && isFontSafe(subline)) return { headline, subline };
  return { headline: new URL(config.url).hostname, subline: "" };
}

/** The favicon letter, or undefined when the first character is not drawable by the built-in font. */
export function iconInitial(name: string): string | undefined {
  const initial = name.trim().charAt(0).toUpperCase();
  return initial && isFontSafe(initial) ? initial : undefined;
}
