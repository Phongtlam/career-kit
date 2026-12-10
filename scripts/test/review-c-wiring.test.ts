import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const TEMPLATES = join(__dirname, "..", "..", "templates");
const read = (path: string) => readFileSync(join(TEMPLATES, path), "utf8");
const THEMES = ["professional", "playful", "product"];
const VIEWS = [...THEMES.map((t) => `site-themes/${t}/ResumeView.tsx`), "site-themes/fallback/ResumeView.tsx"];
const HIGHLIGHT_LISTS = [
  ...THEMES.flatMap((t) => [`site-themes/${t}/Projects.tsx`]),
  "site-themes/professional/Experience.tsx",
  "site-themes/playful/Experience.tsx",
  "site-themes/product/Experience.tsx",
  "site-themes/fallback/Experience.tsx",
  "site-themes/fallback/Projects.tsx",
];

describe("review fixes C wiring", () => {
  it("K7: the root <html> suppresses hydration warnings for the pre-paint theme attribute", () => {
    expect(read("site-core/app/layout.tsx")).toContain("<html lang={siteConfig.locale} suppressHydrationWarning>");
  });
  it.each(VIEWS)("K6: %s builds the education line without a leading comma", (file) => {
    const source = read(file);
    expect(source).toContain("degreeLabel");
    expect(source).not.toMatch(/\.filter\(Boolean\)\.join\(" in "\)\}[^\n]*institution/);
  });
  it.each(HIGHLIGHT_LISTS)("K12: %s keys highlights by index and text", (file) => {
    expect(read(file)).toMatch(/key=\{`\$\{index\}-\$\{[a-z.]+\}`\}/);
  });
  it.each(THEMES)("P4: the %s theme uses the shared pre-paint script from site-core", (theme) => {
    const layout = read(`site-themes/${theme}/Layout.tsx`);
    expect(layout).toContain('from "@/lib/theme-init"');
    expect(layout).not.toContain("localStorage.getItem");
  });
  it("P8: site-core no longer depends on @lhci/cli", () => {
    expect(read("site-core/package.json")).not.toMatch(/"@lhci\/cli": "\^/);
  });
});
