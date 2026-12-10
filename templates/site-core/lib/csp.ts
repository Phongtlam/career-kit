// Content-Security-Policy for the site. Strict by default; each optional module adds only the hosts it needs, and only when
// it is enabled. Used by next.config.ts, so imports are relative (no "@/" alias).
import { createHash } from "node:crypto";
import { THEME_SCRIPT } from "./theme-init";
import { mapSettings, mapStyleOrigin, schedulingUrl } from "../modules/options";
import type { SiteConfig } from "./site-config-types";

export interface CspOptions {
  /** Next's dev server needs eval for hot reload. */
  development?: boolean;
}

type Directives = Record<string, string[]>;

function baseDirectives(development: boolean): Directives {
  return {
    "default-src": ["'self'"],
    // 'unsafe-inline' stays for scripts. Next.js statically generates every page, and each page carries inline bootstrap and
    // flight-data scripts (self.__next_f.push(...)) whose text differs per page, so they cannot be hashed at config time; nonces
    // need per-request rendering, and Next's hash-based SRI only covers external files. Adding the theme script's hash here would make
    // browsers ignore 'unsafe-inline' and break those scripts. XSS is controlled at the source instead: post MDX is sanitized
    // (lib/mdx.tsx), JSON-LD is escaped, and the policy below forbids frames, objects, foreign hosts and base/form hijacking.
    "script-src": ["'self'", "'unsafe-inline'", ...(development ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'self'"],
  };
}

function withMap(directives: Directives, config: SiteConfig): void {
  if (!config.modules.map) return;
  const { style, hosts } = mapSettings(config);
  if (!style) return;
  const origins = [...new Set([mapStyleOrigin(style), ...hosts].flatMap((origin) => origin ?? []))];
  directives["connect-src"]!.push(...origins);
  directives["img-src"]!.push("blob:", ...origins);
  directives["worker-src"] = ["blob:"];
}

function withScheduling(directives: Directives, config: SiteConfig): void {
  const url = config.modules.scheduling ? schedulingUrl(config) : undefined;
  if (url) directives["frame-src"] = [url.origin];
}

export function buildCsp(config: SiteConfig, { development = false }: CspOptions = {}): string {
  const directives = baseDirectives(development);
  withMap(directives, config);
  withScheduling(directives, config);
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

/** CSP source expression for the theme's pre-paint script. Ready for a stricter policy if Next ever allows hashing its bootstrap. */
export const themeScriptHash = (): string => `'sha256-${createHash("sha256").update(THEME_SCRIPT).digest("base64")}'`;

const HSTS_MAX_AGE_SECONDS = 63_072_000;

/** Every response header the site sets. Strict-Transport-Security only takes effect over https. */
export function securityHeaders(config: SiteConfig, options: CspOptions = {}): { key: string; value: string }[] {
  return [
    { key: "Content-Security-Policy", value: buildCsp(config, options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
    { key: "Strict-Transport-Security", value: `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains` },
  ];
}
