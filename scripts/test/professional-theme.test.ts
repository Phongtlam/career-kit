import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { splitMetrics } from "../../templates/site-core/components/theme-kit/metrics";

const THEME = join(__dirname, "..", "..", "templates", "site-themes", "professional");
const metricsIn = (text: string) => splitMetrics(text).filter((part) => part.metric).map((part) => part.text);

describe("professional theme: splitMetrics", () => {
  it("marks percentages, magnitudes and durations", () => {
    expect(metricsIn("cut load time 42% and served 1.2M requests at 99.95% uptime, p95 from 820ms")).toEqual(["42%", "1.2M", "99.95%", "820ms"]);
  });

  it("marks plain counts and plus signs", () => {
    expect(metricsIn("Led 6 engineers and 10+ teams")).toEqual(["6", "10+"]);
  });

  it("keeps digits inside words and identifiers out", () => {
    expect(metricsIn("Moved to ES2022 and p95 dashboards")).toEqual([]);
  });

  it("marks money with its symbol", () => {
    expect(metricsIn("saved $3.4M a year")).toEqual(["$3.4M"]);
  });

  it("reassembles to the original text", () => {
    const text = "Raised conversion 12% across 3 storefronts (from 48 to 91).";
    expect(splitMetrics(text).map((p) => p.text).join("")).toBe(text);
  });

  it("returns one plain part for text without numbers", () => {
    expect(splitMetrics("No numbers here")).toEqual([{ text: "No numbers here", metric: false }]);
  });
});

describe("professional theme: manifest", () => {
  const manifest = JSON.parse(readFileSync(join(THEME, "theme.json"), "utf8"));

  it("declares the name, title and preview", () => {
    expect(manifest).toMatchObject({ name: "professional", title: "Professional", preview: "preview.png" });
  });

  it("is recommended for senior and corporate roles", () => {
    expect(manifest.bestFor).toEqual(["corporate", "senior", "engineering leadership", "finance", "consulting"]);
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
