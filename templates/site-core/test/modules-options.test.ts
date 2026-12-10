import { describe, expect, it } from "vitest";
import { buildCsp } from "../lib/csp";
import type { SiteConfig } from "../lib/site-config-types";
import { mapStyleOrigin, parseMapStyle, parseSchedulingUrl } from "../modules/options";

const base: SiteConfig = {
  url: "https://example.com",
  name: "Jane Doe",
  title: "Engineer",
  description: "Builds things.",
  locale: "en",
  socials: [],
  theme: "fallback",
  modules: { timeline: false, map: false, feedImport: false, scheduling: false },
  aiCrawlers: "allow",
  lastUpdated: "2024-01-01",
};
const withModules = (modules: Partial<SiteConfig["modules"]>, moduleOptions: SiteConfig["moduleOptions"] = {}): SiteConfig => ({
  ...base,
  modules: { ...base.modules, ...modules },
  moduleOptions,
});
const directive = (csp: string, name: string) => csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${name} `) || d === name);

describe("parseSchedulingUrl", () => {
  it.each(["https://calendly.com/jane/30min", "https://www.calendly.com/jane", "https://cal.com/jane/intro", "https://app.cal.com/jane"])("accepts %s", (url) => {
    expect(parseSchedulingUrl(url)?.href).toBe(new URL(url).href);
  });
  it.each([
    "http://calendly.com/jane",
    "https://evil.example/calendly.com",
    "https://calendly.com.evil.example/jane",
    "https://notcalendly.com/jane",
    "javascript:alert(1)",
    "not a url",
    "",
    undefined,
  ])("rejects %s", (url) => {
    expect(parseSchedulingUrl(url)).toBeUndefined();
  });
});

describe("parseMapStyle", () => {
  it("accepts an https style url and a root-relative path", () => {
    expect(parseMapStyle("https://tiles.example.org/style.json")).toBe("https://tiles.example.org/style.json");
    expect(parseMapStyle("/map-style.json")).toBe("/map-style.json");
  });
  it.each(["http://tiles.example.org/style.json", "//evil.example/style.json", "javascript:alert(1)", "data:application/json,{}", "", undefined])("rejects %s", (style) => {
    expect(parseMapStyle(style)).toBeUndefined();
  });
  it("has no origin for a same-origin path", () => {
    expect(mapStyleOrigin("/map-style.json")).toBeUndefined();
    expect(mapStyleOrigin("https://tiles.example.org/a/style.json")).toBe("https://tiles.example.org");
  });
});

describe("buildCsp", () => {
  it("is strict by default and allows no frames or third-party hosts", () => {
    const csp = buildCsp(base);
    expect(directive(csp, "default-src")).toBe("default-src 'self'");
    expect(directive(csp, "frame-src")).toBe("frame-src 'none'");
    expect(directive(csp, "img-src")).toBe("img-src 'self' data:");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(csp).not.toContain("http");
    expect(csp).not.toContain("blob:");
  });
  it("allows unsafe-eval only in development", () => {
    expect(directive(buildCsp(base), "script-src")).not.toContain("unsafe-eval");
    expect(directive(buildCsp(base, { development: true }), "script-src")).toContain("'unsafe-eval'");
  });
  it("adds the scheduling origin to frame-src only when scheduling is enabled with a valid url", () => {
    const on = withModules({ scheduling: true }, { scheduling: { url: "https://calendly.com/jane/30min" } });
    expect(directive(buildCsp(on), "frame-src")).toBe("frame-src https://calendly.com");
    expect(directive(buildCsp(withModules({ scheduling: false }, { scheduling: { url: "https://calendly.com/jane" } })), "frame-src")).toBe("frame-src 'none'");
    expect(directive(buildCsp(withModules({ scheduling: true }, { scheduling: { url: "https://evil.example/x" } })), "frame-src")).toBe("frame-src 'none'");
  });
  it("adds the map style host only when map.style is configured", () => {
    const noStyle = buildCsp(withModules({ map: true }, { map: { places: [] } }));
    expect(noStyle).not.toContain("blob:");
    const styled = buildCsp(withModules({ map: true }, { map: { style: "https://tiles.example.org/style.json", hosts: ["https://cdn.example.org"] } }));
    expect(directive(styled, "connect-src")).toBe("connect-src 'self' https://tiles.example.org https://cdn.example.org");
    expect(directive(styled, "img-src")).toBe("img-src 'self' data: blob: https://tiles.example.org https://cdn.example.org");
    expect(directive(styled, "worker-src")).toBe("worker-src blob:");
  });
  it("ignores extra map hosts that are not https origins", () => {
    const csp = buildCsp(withModules({ map: true }, { map: { style: "/s.json", hosts: ["http://plain.example", "https://ok.example", "https://bad.example/path", "*", "https://a.example; script-src *"] } }));
    expect(csp).not.toContain("plain.example");
    expect(csp).not.toContain("*");
    expect(csp).not.toContain("script-src *");
    expect(directive(csp, "connect-src")).toBe("connect-src 'self' https://ok.example");
  });
});
