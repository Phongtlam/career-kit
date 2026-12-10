import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MODULE_NAMES } from "../src/lib/modules";
import { themeManifestProblems } from "../src/lib/theme-manifest";

const TEMPLATES = join(__dirname, "..", "..", "templates");
const THEMES_DIR = join(TEMPLATES, "site-themes");
const themes = readdirSync(THEMES_DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(THEMES_DIR, d.name, "theme.json"))).map((d) => d.name);
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() && e.name !== "node_modules" ? files(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : []));

describe("themes", () => {
  it("includes the fallback theme next to the shipped ones", () => {
    expect(themes).toEqual(expect.arrayContaining(["fallback", "professional", "playful", "product"]));
  });

  describe.each(themes)("%s", (name) => {
    const dir = join(THEMES_DIR, name);
    const manifest = JSON.parse(readFileSync(join(dir, "theme.json"), "utf8"));

    it("has a valid theme.json", () => {
      expect(themeManifestProblems(manifest, dir, name)).toEqual([]);
    });

    it("supports only known modules", () => {
      expect((manifest.supportedModules as string[]).every((m) => (MODULE_NAMES as readonly string[]).includes(m))).toBe(true);
    });

    it("exports SectionHeading and sectionClassName in its theme object", () => {
      const index = readFileSync(join(dir, "index.tsx"), "utf8");
      expect(index).toMatch(/theme: Theme = \{[^}]*\bSectionHeading\b[^}]*\bsectionClassName\b/);
      expect(readFileSync(join(dir, "Heading.tsx"), "utf8")).toMatch(/export function SectionHeading\b/);
    });

    it("does no file or network I/O (core computes hasResumePdf and passes it as a prop)", () => {
      for (const file of files(dir).filter((f) => /\.(tsx?|mjs)$/.test(f))) {
        expect(readFileSync(file, "utf8"), file).not.toMatch(/node:fs|node:path|process\.cwd|\bfetch\(/);
      }
    });

    it("has no per-theme copy of a module wrapper or a shared helper", () => {
      for (const gone of ["Timeline.tsx", "Map.tsx", "Scheduling.tsx", "Nav.tsx", "ThemeToggle.tsx", "metrics.ts", "files.ts"]) expect(existsSync(join(dir, gone)), gone).toBe(false);
    });
  });

  it("only modules in theme.json that core can render are listed (core renders every module through ModuleSection)", () => {
    const page = readFileSync(join(TEMPLATES, "site-core", "app", "page.tsx"), "utf8");
    for (const id of ["timeline", "places", "scheduling"]) expect(page).toContain(`<ModuleSection id="${id}"`);
  });
});

describe("themeManifestProblems", () => {
  const dir = join(THEMES_DIR, "professional");
  const ok = { name: "professional", description: "x", supportedModules: [] };

  it("rejects a name that differs from the folder", () => {
    expect(themeManifestProblems({ ...ok, name: "other" }, dir, "professional")[0]).toMatch(/name/);
  });
  it("rejects an unknown module", () => {
    expect(themeManifestProblems({ ...ok, supportedModules: ["hologram"] }, dir, "professional")[0]).toMatch(/hologram/);
  });
  it("rejects a missing preview file", () => {
    expect(themeManifestProblems({ ...ok, preview: "nope.png" }, dir, "professional")[0]).toMatch(/preview/);
  });
  it("rejects a missing description and non-object manifests", () => {
    expect(themeManifestProblems({ name: "professional", supportedModules: [] }, dir, "professional")[0]).toMatch(/description/);
    expect(themeManifestProblems([], dir, "professional")).toHaveLength(1);
  });
  it("rejects a repeated module", () => {
    expect(themeManifestProblems({ ...ok, supportedModules: ["map", "map"] }, dir, "professional")[0]).toMatch(/twice/);
  });
});
