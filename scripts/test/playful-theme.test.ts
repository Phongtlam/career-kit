import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { firstName, topSkills } from "../../templates/site-themes/playful/greeting";
import { splitMetrics } from "../../templates/site-core/components/theme-kit/metrics";

const THEME = join(__dirname, "..", "..", "templates", "site-themes", "playful");

describe("playful theme: greeting helpers", () => {
  it("takes the first name from the full name", () => {
    expect(firstName("Jane Doe")).toBe("Jane");
  });

  it("falls back to the whole name when it is a single word", () => {
    expect(firstName("  Prince ")).toBe("Prince");
  });

  it.each([["Dr. Jane Doe", "Jane"], ["Prof Jane Doe", "Jane"], ["Mx. Sam Lee", "Sam"], ["Sir Ian Doe", "Ian"], ["Dame Joan Doe", "Joan"], ["Dr", "Dr"]])(
    "skips honorifics: %s",
    (name, expected) => expect(firstName(name)).toBe(expected),
  );

  it("flattens skill keywords and caps them at six", () => {
    const skills = [
      { keywords: ["a1", "a2", "a3", "a4"] },
      { keywords: ["b1", "b2", "b3"] },
    ];
    expect(topSkills(skills)).toEqual(["a1", "a2", "a3", "a4", "b1", "b2"]);
  });

  it("drops duplicates and groups without keywords", () => {
    expect(topSkills([{}, { keywords: ["x", "x", "y"] }])).toEqual(["x", "y"]);
  });
});

describe("playful theme: splitMetrics", () => {
  it("marks percentages and magnitudes", () => {
    const metrics = splitMetrics("cut load time 42% and served 1.2M requests").filter((p) => p.metric).map((p) => p.text);
    expect(metrics).toEqual(["42%", "1.2M"]);
  });

  it("keeps identifiers like ES2022 out", () => {
    expect(splitMetrics("Moved to ES2022").some((p) => p.metric)).toBe(false);
  });
});

describe("playful theme: manifest", () => {
  const manifest = JSON.parse(readFileSync(join(THEME, "theme.json"), "utf8"));

  it("declares the name, title and preview", () => {
    expect(manifest).toMatchObject({ name: "playful", title: "Playful", preview: "preview.png" });
  });

  it("is recommended for creative and early-career roles", () => {
    expect(manifest.bestFor).toEqual(["creative", "front-end", "design", "early-career", "indie"]);
  });

  it("declares support for every optional module", () => {
    expect(manifest.supportedModules).toEqual(["timeline", "map", "feedImport", "scheduling"]);
  });

  it("ships its preview image and implements every required component", () => {
    expect(existsSync(join(THEME, manifest.preview))).toBe(true);
    for (const file of ["index.tsx", "Layout.tsx", "Hero.tsx", "Experience.tsx", "Projects.tsx", "WritingList.tsx", "PostLayout.tsx", "ResumeView.tsx", "Contact.tsx", "NotFound.tsx", "theme.css"]) {
      expect(existsSync(join(THEME, file)), file).toBe(true);
    }
  });
});

describe("playful theme: stylesheet", () => {
  const css = readFileSync(join(THEME, "theme.css"), "utf8");

  it("turns motion off for readers who prefer reduced motion", () => {
    expect(css).toContain("prefers-reduced-motion: reduce");
  });

  it("fetches no external fonts or assets", () => {
    expect(css).not.toMatch(/@import|url\(\s*["']?https?:/);
  });
});
