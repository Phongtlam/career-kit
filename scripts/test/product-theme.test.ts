import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { deriveKpis } from "../../templates/site-themes/product/kpis";
import { orderOutcomes } from "../../templates/site-themes/product/outcomes";

const THEME = join(__dirname, "..", "..", "templates", "site-themes", "product");
const NOW = new Date("2026-06-15T00:00:00Z");

const profile = {
  work: [
    { startDate: "2019-03", endDate: "2022-01", highlights: ["Cut onboarding time 42% for 3 teams", "Shipped a new editor"] },
    { startDate: "2022-02", highlights: ["Grew revenue to $3.4M and 1.2M weekly users", "Led 6 engineers"] },
  ],
  projects: [{ highlights: ["Reached 99% test coverage"] }, {}],
};

describe("product theme: deriveKpis", () => {
  it("derives years of experience from the earliest start to now", () => {
    const years = deriveKpis(profile, NOW).find((k) => k.id === "years");
    expect(years?.value).toBe("7");
  });

  it("counts shipped projects", () => {
    expect(deriveKpis(profile, NOW).find((k) => k.id === "projects")?.value).toBe("2");
  });

  it("takes the first two unit metrics from highlights, in order, and keeps the source text", () => {
    const metrics = deriveKpis(profile, NOW).filter((k) => k.id.startsWith("metric"));
    expect(metrics.map((k) => k.value)).toEqual(["42%", "$3.4M"]);
    expect(metrics[0]?.caption).toBe("Cut onboarding time 42% for 3 teams");
  });

  it("returns at most four tiles", () => {
    expect(deriveKpis(profile, NOW).length).toBeLessThanOrEqual(4);
  });

  it("returns only numbers that appear in the data", () => {
    const source = JSON.stringify(profile);
    for (const tile of deriveKpis(profile, NOW).filter((k) => k.id.startsWith("metric"))) expect(source).toContain(tile.value);
  });

  it("returns no tiles for an empty profile", () => {
    expect(deriveKpis({}, NOW)).toEqual([]);
    expect(deriveKpis({ work: [], projects: [] }, NOW)).toEqual([]);
  });

  it("does not invent metrics when highlights have no unit numbers", () => {
    const tiles = deriveKpis({ work: [{ startDate: "2020", highlights: ["Led 6 engineers"] }] }, NOW);
    expect(tiles.some((k) => k.id.startsWith("metric"))).toBe(false);
  });

  it("falls back to a roles count when experience spans under a year", () => {
    const tiles = deriveKpis({ work: [{ startDate: "2026-02" }] }, NOW);
    expect(tiles.map((k) => k.id)).toEqual(["roles"]);
  });

  it("ignores unparseable dates", () => {
    expect(deriveKpis({ work: [{ startDate: "soon" }] }, NOW).some((k) => k.id === "years")).toBe(false);
  });
});

describe("product theme: deriveKpis correctness (K2)", () => {
  const metricValues = (input: Parameters<typeof deriveKpis>[0]) => deriveKpis(input, NOW).filter((k) => k.id.startsWith("metric")).map((k) => k.value);

  it("does not turn a product name or format into an impact tile (4K video, Windows 10x)", () => {
    expect(metricValues({ work: [{ startDate: "2020", highlights: ["Shipped 4K video playback", "Supported Windows 10x devices"] }] })).toEqual([]);
  });
  it("keeps a K/M/x number that sits next to an outcome cue", () => {
    expect(metricValues({ work: [{ startDate: "2020", highlights: ["Grew weekly users to 1.2M"] }] })).toEqual(["1.2M"]);
    expect(metricValues({ work: [{ startDate: "2020", highlights: ["Made builds 3x faster"] }] })).toEqual(["3x"]);
  });
  it("skips a cue-less number but picks the later one that has a cue", () => {
    expect(metricValues({ work: [{ startDate: "2020", highlights: ["Shipped 4K video, cut costs by 30%"] }] })).toEqual(["30%"]);
  });
  it("counts years over the union of roles, excluding gaps", () => {
    const work = [{ startDate: "2010-01", endDate: "2012-01" }, { startDate: "2020-01", endDate: "2022-01" }];
    expect(deriveKpis({ work }, NOW).find((k) => k.id === "years")?.value).toBe("4");
  });
  it("does not double count overlapping roles", () => {
    const work = [{ startDate: "2018-01", endDate: "2022-01" }, { startDate: "2020-01", endDate: "2022-01" }];
    expect(deriveKpis({ work }, NOW).find((k) => k.id === "years")?.value).toBe("4");
  });
  it("uses each identical highlight once", () => {
    const same = "Cut onboarding time 42%";
    const metrics = deriveKpis({ work: [{ startDate: "2020", highlights: [same] }, { startDate: "2021", highlights: [same] }] }, NOW).filter((k) => k.id.startsWith("metric"));
    expect(metrics).toHaveLength(1);
  });
  it("labels the project count Projects, not Projects shipped", () => {
    expect(deriveKpis({ projects: [{}, {}] }, NOW).find((k) => k.id === "projects")?.label).toBe("Projects");
  });
});

describe("product theme: manifest", () => {
  const manifest = JSON.parse(readFileSync(join(THEME, "theme.json"), "utf8"));

  it("declares name, title and preview", () => {
    expect(manifest).toMatchObject({ name: "product", title: "Product-minded", preview: "preview.png" });
  });

  it("targets product roles", () => {
    expect(manifest.bestFor).toEqual(["product management", "product design", "product engineering", "founder", "growth"]);
  });

  it("supports every optional module", () => {
    expect(manifest.supportedModules).toEqual(["timeline", "map", "feedImport", "scheduling"]);
  });

  it("ships its preview and every required component", () => {
    expect(existsSync(join(THEME, manifest.preview))).toBe(true);
    for (const file of ["index.tsx", "Layout.tsx", "Hero.tsx", "Experience.tsx", "Projects.tsx", "WritingList.tsx", "PostLayout.tsx", "ResumeView.tsx", "Contact.tsx", "NotFound.tsx", "kpis.ts", "theme.css"]) {
      expect(existsSync(join(THEME, file)), file).toBe(true);
    }
  });
});

describe("product theme: orderOutcomes", () => {
  it("lists highlights with numbers first, tagged with their first number, keeping order otherwise", () => {
    expect(orderOutcomes(["Shipped the editor", "Cut churn 12%", "Ran a guild", "Served 1.2M users"])).toEqual([
      { text: "Cut churn 12%", badge: "12%" },
      { text: "Served 1.2M users", badge: "1.2M" },
      { text: "Shipped the editor" },
      { text: "Ran a guild" },
    ]);
  });

  it("returns an empty list for no highlights", () => {
    expect(orderOutcomes([])).toEqual([]);
  });
});

describe("product theme: KPIs never introduce a fact (contract rule for theme-local derivations)", () => {
  const FIXTURE = JSON.parse(readFileSync(join(__dirname, "..", "..", "fixtures", "jane-doe", "profile.json"), "utf8"));
  const sourceText = (source: unknown) => JSON.stringify(source);

  it.each([
    ["the crafted profile", profile],
    ["the Jane Doe fixture", FIXTURE],
  ])("every metric value and caption in %s occurs in the source profile text", (_label, source) => {
    const text = sourceText(source);
    const metrics = deriveKpis(source, NOW).filter((kpi) => kpi.id.startsWith("metric"));
    expect(metrics.length).toBeGreaterThan(0);
    for (const kpi of metrics) {
      expect(text, kpi.value).toContain(kpi.value);
      expect(text, kpi.caption).toContain(JSON.stringify(kpi.caption).slice(1, -1));
    }
  });

  it("count tiles equal counts of the source entries, nothing else", () => {
    const tiles = deriveKpis(profile, NOW);
    expect(tiles.find((k) => k.id === "projects")?.value).toBe(String(profile.projects.length));
  });
});
