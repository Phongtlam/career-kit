import type { SiteConfig } from "./site-config-types";

export const OG_SIZE = { width: 1200, height: 630 } as const;
export const OG_CONTENT_TYPE = "image/png";
export const DEFAULT_OG_COLORS = { background: "#111827", foreground: "#f9fafb" } as const;

export const ogColors = (config: Pick<SiteConfig, "ogImage">) => config.ogImage ?? DEFAULT_OG_COLORS;
