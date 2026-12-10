import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildCsp, securityHeaders, themeScriptHash } from "@/lib/csp";
import { THEME_SCRIPT } from "@/lib/theme-init";
import { siteConfig } from "@/site.config";

const headerMap = () => Object.fromEntries(securityHeaders(siteConfig).map((h) => [h.key, h.value]));

describe("security headers (P4)", () => {
  it("sends nosniff, a strict referrer policy, a locked-down permissions policy and HSTS", () => {
    const headers = headerMap();
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=(), interest-cohort=()");
    expect(headers["Strict-Transport-Security"]).toBe("max-age=63072000; includeSubDomains");
  });
  it("includes the Content-Security-Policy built from the config", () => {
    expect(headerMap()["Content-Security-Policy"]).toBe(buildCsp(siteConfig));
  });
  it("hashes the shared pre-paint theme script", () => {
    expect(themeScriptHash()).toBe(`'sha256-${createHash("sha256").update(THEME_SCRIPT).digest("base64")}'`);
  });
  it("does not add the hash to script-src: next's inline bootstrap needs 'unsafe-inline', which a hash would disable", () => {
    expect(buildCsp(siteConfig)).toContain("script-src 'self' 'unsafe-inline'");
    expect(buildCsp(siteConfig)).not.toContain("sha256-");
  });
});
