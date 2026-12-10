import type { NextConfig } from "next";
import { securityHeaders } from "./lib/csp";
import { mapSettings } from "./modules/options";
import { siteConfig } from "./site.config";

const development = process.env.NODE_ENV !== "production";
// "1" only when the map module has a style URL: gates the dynamic import of maplibre-gl so other sites ship none of it.
const maplibreEnabled = siteConfig.modules.map && mapSettings(siteConfig).style !== undefined;

const config: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_CK_MAPLIBRE: maplibreEnabled ? "1" : "0" },
  // Route handlers cannot sit in a "[slug].md" folder, so the markdown twin of a post is served from /md/writing/[slug].
  async rewrites() {
    return [{ source: "/writing/:slug.md", destination: "/md/writing/:slug" }];
  },
  // Strict by default; each enabled module adds only the hosts it needs (see lib/csp.ts).
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders(siteConfig, { development }) }];
  },
};

export default config;
