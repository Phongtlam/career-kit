import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { execute } from "../src/lib/cli";
import { main, scaffoldSite, slugify, updateSite } from "../src/scaffold-site";

const ROOT = join(__dirname, "..", "..");
const PROFILE = join(ROOT, "fixtures", "jane-doe", "profile.json");
const tmp = () => mkdtempSync(join(tmpdir(), "ck-scaffold-"));
const read = (dir: string, file: string) => readFileSync(join(dir, file), "utf8");
const quiet = async (argv: string[]) => {
  const err = console.error;
  console.error = () => {};
  try {
    return await execute(() => main(argv));
  } finally {
    console.error = err;
  }
};
const scaffold = (theme: string, extra: string[] = []) => {
  const out = join(tmp(), "site");
  expect(main(["--profile", PROFILE, "--theme", theme, "--out", out, ...extra])).toBe(0);
  return out;
};
const allFiles = (dir: string, base = dir): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? allFiles(full, base) : [full.slice(base.length + 1)];
  });

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Jane  Q. Doe")).toBe("jane-q-doe");
  });
  it("falls back to a default for an empty name", () => {
    expect(slugify("!!!")).toBe("my");
  });
});

describe("scaffold-site (fallback theme)", () => {
  const out = scaffold("fallback");

  it("copies the core app, lib and theme-kit folders", () => {
    for (const file of ["app/page.tsx", "lib/site.ts", "components/theme-kit/Nav.tsx", "theme/contract.ts", "next.config.ts"]) {
      expect(existsSync(join(out, file)), file).toBe(true);
    }
  });

  it("copies the fallback theme like any other and points @theme at it", () => {
    const paths = JSON.parse(read(out, "tsconfig.json")).compilerOptions.paths;
    expect(paths["@theme"]).toEqual(["./theme-fallback"]);
    expect(existsSync(join(out, "theme-fallback", "index.tsx"))).toBe(true);
  });

  it("writes the generated config and data from the profile", () => {
    expect(read(out, "site.config.ts")).toContain('"theme": "fallback"');
    expect(JSON.parse(read(out, "data/profile.public.json")).basics.name).toBe("Jane Doe");
  });

  it("leaves build output, caches and monorepo-only files behind", () => {
    const files = allFiles(out);
    expect(files.filter((f) => /(^|\/)(node_modules|\.next|test-results|playwright-report|\.lighthouseci)\//.test(f))).toEqual([]);
    for (const skipped of ["tsconfig.tsbuildinfo", "next-env.d.ts", "test-leak.mjs", "vitest.config.ts"]) expect(files).not.toContain(skipped);
  });

  it("writes a standalone package.json with no workspace links", () => {
    const text = read(out, "package.json");
    expect(text).not.toContain("workspace:");
    const pkg = JSON.parse(text);
    expect(pkg.name).toBe("jane-doe-site");
    expect(pkg.scripts["test:leak"]).toBeUndefined();
    expect(pkg.scripts["test"]).toBeUndefined();
    expect(pkg.dependencies.next).toBeDefined();
  });

  it("makes tsconfig standalone (no extends outside the project)", () => {
    const tsconfig = JSON.parse(read(out, "tsconfig.json"));
    expect(tsconfig.extends).toBeUndefined();
    expect(tsconfig.compilerOptions.strict).toBe(true);
  });

  it("references no monorepo paths in any copied file", () => {
    for (const file of allFiles(out).filter((f) => /\.(tsx?|mjs|json|md)$/.test(f))) {
      expect(read(out, file), file).not.toMatch(/\.\.\/\.\.\/(scripts|tsconfig)/);
    }
  });

  it("ships an empty writing folder with a README instead of the sample posts", () => {
    expect(readdirSync(join(out, "content", "writing"))).toEqual(["README.md"]);
  });

  it("ships a project README and .gitignore", () => {
    expect(read(out, "README.md")).toContain("pnpm dev");
    expect(read(out, ".gitignore")).toContain("node_modules");
  });

  it("does not copy the committed sample profile data", () => {
    expect(read(out, "data/profile.public.json")).not.toContain("0100199");
  });
});

describe("scaffold-site options", () => {
  it("keeps the sample posts with --with-samples", () => {
    const out = scaffold("fallback", ["--with-samples"]);
    expect(readdirSync(join(out, "content", "writing")).some((f) => f.endsWith(".mdx"))).toBe(true);
  });

  it("applies --url to the site config", () => {
    const out = scaffold("fallback", ["--url", "https://jane.example.org"]);
    expect(read(out, "site.config.ts")).toContain('"url": "https://jane.example.org"');
  });

  it("copies only the chosen theme", () => {
    const out = scaffold("professional");
    expect(existsSync(join(out, "theme-fallback"))).toBe(false);
    expect(existsSync(join(out, "theme-professional", "index.tsx"))).toBe(true);
    expect(existsSync(join(out, "theme-professional", "preview.png"))).toBe(false);
    expect(JSON.parse(read(out, "tsconfig.json")).compilerOptions.paths["@theme/*"]).toEqual(["./theme-professional/*"]);
    expect(read(out, "site.config.ts")).toContain('"theme": "professional"');
  });

  it("turns on a module the theme supports", () => {
    const out = scaffold("professional", ["--modules", "timeline,map"]);
    const config = read(out, "site.config.ts");
    expect(config).toMatch(/"timeline": true/);
    expect(config).toMatch(/"map": true/);
    expect(config).toMatch(/"scheduling": false/);
  });
});

describe("scaffold-site modules", () => {
  const withModules = (modules: unknown) => {
    const dir = tmp();
    const profile = JSON.parse(readFileSync(PROFILE, "utf8"));
    profile["x-careerkit"].site.modules = modules;
    const file = join(dir, "profile.json");
    writeFileSync(file, JSON.stringify(profile));
    const out = join(dir, "site");
    expect(main(["--profile", file, "--theme", "professional", "--out", out])).toBe(0);
    return out;
  };

  it("keeps the module options from the profile when the theme supports the module", () => {
    const out = withModules({ map: { places: [{ name: "Lisbon", lat: 38.72, lng: -9.14 }] }, scheduling: { url: "https://cal.com/jane" } });
    const config = read(out, "site.config.ts");
    expect(config).toContain('"Lisbon"');
    expect(config).toContain('"https://cal.com/jane"');
  });

  it("writes an empty feed cache when feedImport is on, and none when it is off", () => {
    const on = withModules({ feedImport: { url: "https://medium.example/feed" } });
    expect(JSON.parse(read(on, "data/feed-cache.json"))).toMatchObject({ items: [] });
    expect(existsSync(join(scaffold("professional"), "data", "feed-cache.json"))).toBe(false);
  });

  it("does not overwrite an existing feed cache on --force regeneration", () => {
    const out = withModules({ feedImport: { url: "https://medium.example/feed" } });
    writeFileSync(join(out, "data", "feed-cache.json"), '{"items":[{"title":"keep"}]}');
    const profile = join(out, "..", "profile.json");
    expect(main(["--profile", profile, "--theme", "professional", "--out", out, "--force"])).toBe(0);
    expect(read(out, "data/feed-cache.json")).toContain("keep");
  });

  it("ships the module sources and the refresh script with every scaffold", () => {
    const out = scaffold("professional");
    for (const file of ["modules/timeline/Timeline.tsx", "modules/map/world-path.ts", "modules/feed-import/refresh.mjs", "modules/scheduling/BookButton.tsx", "lib/csp.ts"]) {
      expect(existsSync(join(out, file)), file).toBe(true);
    }
    expect(JSON.parse(read(out, "package.json")).scripts["feed:refresh"]).toBe("node modules/feed-import/refresh.mjs");
  });

  it("lists fast-xml-parser and maplibre-gl as regular dependencies", () => {
    const deps = JSON.parse(read(scaffold("professional"), "package.json")).dependencies;
    expect(Object.keys(deps)).toEqual(expect.arrayContaining(["fast-xml-parser", "maplibre-gl"]));
  });
});

describe("scaffold-site refusals", () => {
  it("exits 2 for a non-empty --out without --force", async () => {
    const out = tmp();
    writeFileSync(join(out, "keep.txt"), "x");
    expect(await quiet(["--profile", PROFILE, "--theme", "fallback", "--out", out])).toBe(2);
    expect(existsSync(join(out, "app"))).toBe(false);
  });

  it("overwrites a non-empty --out with --force", async () => {
    const out = tmp();
    writeFileSync(join(out, "keep.txt"), "x");
    expect(await quiet(["--profile", PROFILE, "--theme", "fallback", "--out", out, "--force"])).toBe(0);
    expect(existsSync(join(out, "app", "page.tsx"))).toBe(true);
  });

  it("accepts an existing empty --out", async () => {
    const out = tmp();
    mkdirSync(join(out, "empty"));
    expect(await quiet(["--profile", PROFILE, "--theme", "fallback", "--out", join(out, "empty")])).toBe(0);
  });

  it("exits 2 for an unknown theme", async () => {
    expect(await quiet(["--profile", PROFILE, "--theme", "neon", "--out", join(tmp(), "s")])).toBe(2);
  });

  it("exits 2 for a module the theme does not support", async () => {
    expect(await quiet(["--profile", PROFILE, "--theme", "fallback", "--modules", "map", "--out", join(tmp(), "s")])).toBe(2);
  });

  it("exits 2 for an unknown module name", async () => {
    expect(await quiet(["--profile", PROFILE, "--theme", "professional", "--modules", "hologram", "--out", join(tmp(), "s")])).toBe(2);
  });

  it("exits 2 when required flags are missing", async () => {
    expect(await quiet(["--theme", "fallback", "--out", join(tmp(), "s")])).toBe(2);
  });
});

// Slow: installs dependencies and builds the scaffolded site. Run with CK_INTEGRATION=1.
describe.skipIf(!process.env["CK_INTEGRATION"])("scaffold-site integration", () => {
  it("installs and builds a scaffolded Professional site", () => {
    const out = scaffold("professional", ["--with-samples"]);
    const run = (args: string[]) => spawnSync("pnpm", args, { cwd: out, encoding: "utf8" });
    const install = run(["i", "--ignore-workspace"]);
    expect(install.status, install.stderr).toBe(0);
    const build = run(["build"]);
    expect(build.status, `${build.stdout}\n${build.stderr}`).toBe(0);
  }, 600_000);
});

describe("scaffold-site --force never destroys user files (P5)", () => {
  const regenerate = (out: string) => {
    const lines: string[] = [];
    const log = console.error;
    console.error = (m: string) => lines.push(String(m));
    try {
      expect(main(["--profile", PROFILE, "--theme", "fallback", "--out", out, "--force"])).toBe(0);
    } finally {
      console.error = log;
    }
    return lines.join("\n");
  };

  it.each(["README.md", ".gitignore", "content/writing/my-post.mdx", "public/resume.pdf", "content/writing/README.md"])("keeps an edited %s and writes a .new next to it when the scaffold would overwrite", (file) => {
    const out = scaffold("fallback", ["--with-samples"]);
    mkdirSync(join(out, file, ".."), { recursive: true });
    writeFileSync(join(out, file), "USER EDIT");
    const report = regenerate(out);
    expect(read(out, file)).toBe("USER EDIT");
    if (file !== "content/writing/my-post.mdx" && file !== "public/resume.pdf") {
      expect(existsSync(join(out, `${file}.new`)), file).toBe(true);
      expect(report).toContain(`${file}.new`);
    }
  });

  it("reports the template files it overwrote", () => {
    const out = scaffold("fallback");
    writeFileSync(join(out, "app", "page.tsx"), "locally modified");
    expect(regenerate(out)).toContain("app/page.tsx");
    expect(read(out, "app/page.tsx")).not.toBe("locally modified");
  });
});

describe("scaffold-site template copy (P7)", () => {
  const fakePaths = () => {
    const root = tmp();
    const core = join(root, "templates", "site-core");
    mkdirSync(join(core, "app"), { recursive: true });
    mkdirSync(join(root, "templates", "site-themes", "fallback"), { recursive: true });
    writeFileSync(join(core, "app", "page.tsx"), "export default 1");
    writeFileSync(join(root, "templates", "site-themes", "fallback", "theme.json"), JSON.stringify({ name: "fallback", description: "x", supportedModules: [] }));
    writeFileSync(join(core, "package.json"), JSON.stringify({ scripts: {}, dependencies: {}, devDependencies: {} }));
    writeFileSync(join(core, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: {} } }));
    writeFileSync(join(root, "tsconfig.base.json"), JSON.stringify({ compilerOptions: {} }));
    return { root, core, themes: join(root, "templates", "site-themes") };
  };
  const run = (paths: ReturnType<typeof fakePaths>) => scaffoldSite({ profilePath: PROFILE, theme: "fallback", out: join(tmp(), "site"), paths });

  it("does not copy unlisted root files such as .env or notes", () => {
    const paths = fakePaths();
    writeFileSync(join(paths.core, ".env.local"), "SECRET=1");
    writeFileSync(join(paths.core, "notes.txt"), "x");
    const { out } = run(paths);
    expect(existsSync(join(out, ".env.local"))).toBe(false);
    expect(existsSync(join(out, "notes.txt"))).toBe(false);
    expect(existsSync(join(out, "app", "page.tsx"))).toBe(true);
  });

  it("refuses a symlink inside the template", () => {
    const paths = fakePaths();
    symlinkSync("/etc/hosts", join(paths.core, "app", "link.txt"));
    expect(() => run(paths)).toThrow(/symlink/i);
  });
});

describe("scaffold-site dependencies (P8)", () => {
  it("does not inherit @lhci/cli and runs a pinned one through npx", () => {
    const pkg = JSON.parse(read(scaffold("fallback", ["--with-tests"]), "package.json"));
    expect(Object.keys(pkg.devDependencies)).not.toContain("@lhci/cli");
    expect(pkg.scripts.lhci).toMatch(/^npx -y @lhci\/cli@\d+\.\d+\.\d+ autorun/);
  });

  it("refuses a workspace range, which has no meaning outside the monorepo", () => {
    const root = tmp();
    const core = join(root, "templates", "site-core");
    mkdirSync(join(core, "app"), { recursive: true });
    mkdirSync(join(root, "templates", "site-themes", "fallback"), { recursive: true });
    writeFileSync(join(root, "templates", "site-themes", "fallback", "theme.json"), JSON.stringify({ name: "fallback", description: "x", supportedModules: [] }));
    writeFileSync(join(core, "package.json"), JSON.stringify({ scripts: {}, dependencies: { "@x/y": "workspace:^" } }));
    writeFileSync(join(core, "tsconfig.json"), JSON.stringify({ compilerOptions: { paths: {} } }));
    writeFileSync(join(root, "tsconfig.base.json"), JSON.stringify({ compilerOptions: {} }));
    expect(() => scaffoldSite({ profilePath: PROFILE, theme: "fallback", out: join(tmp(), "site"), paths: { root, core, themes: join(root, "templates", "site-themes") } })).toThrow(/workspace/);
  });

});

describe("scaffold-site .career-kit.json", () => {
  const manifestOf = (out: string) => JSON.parse(read(out, ".career-kit.json"));

  it("records plugin version, theme, modules and the generated files, with no timestamp", () => {
    const out = scaffold("professional", ["--modules", "timeline"]);
    const manifest = manifestOf(out);
    expect(manifest.pluginVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(manifest).toMatchObject({ theme: "professional", modules: ["timeline"] });
    expect(manifest.generated).toEqual(expect.arrayContaining(["site.config.ts", "data/profile.public.json", "data/resume.public.json", "tsconfig.json"]));
    expect(JSON.stringify(manifest)).not.toMatch(/generatedAt/);
  });

  it("lists the feed cache as generated only with feedImport", () => {
    expect(manifestOf(scaffold("professional")).generated).not.toContain("data/feed-cache.json");
    expect(manifestOf(scaffold("professional", ["--modules", "feedImport"])).generated).toContain("data/feed-cache.json");
  });

  it("is deterministic: two scaffolds write the same bytes", () => {
    expect(read(scaffold("playful"), ".career-kit.json")).toBe(read(scaffold("playful"), ".career-kit.json"));
  });
});

describe("scaffold-site --update", () => {
  const update = (out: string, extra: string[] = []) => {
    const lines: string[] = [];
    const log = console.log;
    const write = process.stdout.write.bind(process.stdout);
    process.stdout.write = ((chunk: string) => (lines.push(String(chunk)), true)) as typeof process.stdout.write;
    console.log = () => {};
    try {
      expect(main(["--update", "--profile", PROFILE, "--out", out, ...extra])).toBe(0);
    } finally {
      process.stdout.write = write;
      console.log = log;
    }
    return JSON.parse(lines.join(""));
  };

  it("exits 2 when the folder has no .career-kit.json", async () => {
    expect(await quiet(["--update", "--profile", PROFILE, "--out", tmp()])).toBe(2);
  });

  it("keeps a user-edited core file, a post and a public file, and reports no change when nothing changed", () => {
    const out = scaffold("professional", ["--with-samples"]);
    writeFileSync(join(out, "lib", "site.ts"), "// my fork\n");
    writeFileSync(join(out, "content", "writing", "mine.mdx"), "my post");
    writeFileSync(join(out, "public", "resume.pdf"), "pdf");
    writeFileSync(join(out, "theme-professional", "theme.css"), "/* my css */");
    const report = update(out);
    expect(read(out, "lib/site.ts")).toBe("// my fork\n");
    expect(read(out, "content/writing/mine.mdx")).toBe("my post");
    expect(read(out, "public/resume.pdf")).toBe("pdf");
    expect(read(out, "theme-professional/theme.css")).toBe("/* my css */");
    expect(report.changed).toEqual([]);
  });

  it("rewrites generated files from a changed profile and reports them", () => {
    const out = scaffold("professional");
    const profile = JSON.parse(readFileSync(PROFILE, "utf8"));
    profile.basics.label = "Renamed Headline Engineer";
    const file = join(tmp(), "profile.json");
    writeFileSync(file, JSON.stringify(profile));
    expect(main(["--update", "--profile", file, "--out", out])).toBe(0);
    expect(read(out, "site.config.ts")).toContain("Renamed Headline Engineer");
    expect(JSON.parse(read(out, "data/profile.public.json")).basics.label).toBe("Renamed Headline Engineer");
  });

  it("switches theme consistently: site.config, the @theme alias and the new theme folder agree", () => {
    const out = scaffold("professional");
    const report = update(out, ["--theme", "playful"]);
    const paths = JSON.parse(read(out, "tsconfig.json")).compilerOptions.paths;
    expect(paths["@theme"]).toEqual(["./theme-playful"]);
    expect(paths["@theme/*"]).toEqual(["./theme-playful/*"]);
    expect(read(out, "site.config.ts")).toContain('"theme": "playful"');
    expect(existsSync(join(out, "theme-playful", "index.tsx"))).toBe(true);
    expect(JSON.parse(read(out, ".career-kit.json")).theme).toBe("playful");
    expect(report).toMatchObject({ theme: "playful", previousTheme: "professional" });
    expect(report.changed).toEqual(expect.arrayContaining(["site.config.ts", "tsconfig.json", ".career-kit.json", "theme-playful/index.tsx"]));
    expect(existsSync(join(out, "theme-professional", "index.tsx"))).toBe(true);
  });

  it("follows the profile's theme when --theme is not given", () => {
    const out = scaffold("playful");
    const profile = JSON.parse(readFileSync(PROFILE, "utf8"));
    profile["x-careerkit"].site.theme = "product";
    const file = join(tmp(), "profile.json");
    writeFileSync(file, JSON.stringify(profile));
    expect(main(["--update", "--profile", file, "--out", out])).toBe(0);
    expect(JSON.parse(read(out, "tsconfig.json")).compilerOptions.paths["@theme"]).toEqual(["./theme-product"]);
    expect(read(out, "site.config.ts")).toContain('"theme": "product"');
  });

  it("keeps other tsconfig settings the user changed", () => {
    const out = scaffold("professional");
    const tsconfig = JSON.parse(read(out, "tsconfig.json"));
    tsconfig.compilerOptions.noUnusedLocals = true;
    writeFileSync(join(out, "tsconfig.json"), JSON.stringify(tsconfig));
    update(out, ["--theme", "product"]);
    expect(JSON.parse(read(out, "tsconfig.json")).compilerOptions.noUnusedLocals).toBe(true);
  });

  it("refuses to switch onto an existing, different theme folder, and --force writes .new files instead of overwriting", async () => {
    const out = scaffold("professional");
    mkdirSync(join(out, "theme-playful"));
    writeFileSync(join(out, "theme-playful", "theme.css"), "/* mine */");
    expect(await quiet(["--update", "--profile", PROFILE, "--out", out, "--theme", "playful"])).toBe(2);
    expect(read(out, "site.config.ts")).toContain('"theme": "professional"');
    const report = update(out, ["--theme", "playful", "--force"]);
    expect(read(out, "theme-playful/theme.css")).toBe("/* mine */");
    expect(read(out, "theme-playful/theme.css.new")).toContain("pl-");
    expect(report.keptAsNew).toContain("theme-playful/theme.css.new");
  });

  it("writes the feed cache only when it is absent", () => {
    const out = scaffold("professional", ["--modules", "feedImport"]);
    writeFileSync(join(out, "data", "feed-cache.json"), '{"items":[{"title":"keep"}]}');
    update(out);
    expect(read(out, "data/feed-cache.json")).toContain("keep");
  });

  it("keeps the site's modules when the profile says nothing about modules", () => {
    const out = scaffold("professional", ["--modules", "timeline"]);
    const profile = JSON.parse(readFileSync(PROFILE, "utf8"));
    delete profile["x-careerkit"].site.modules;
    const file = join(tmp(), "profile.json");
    writeFileSync(file, JSON.stringify(profile));
    expect(main(["--update", "--profile", file, "--out", out])).toBe(0);
    expect(read(out, "site.config.ts")).toMatch(/"timeline": true/);
  });

  it("updateSite returns the changed files through the API as well", () => {
    const out = scaffold("professional");
    expect(updateSite({ profilePath: PROFILE, out, theme: "product" }).changed).toContain("site.config.ts");
  });
});

describe("scaffold-site browser tests (A7)", () => {
  const TEST_FILES = ["e2e/seo.spec.ts", "playwright.config.ts", "lighthouserc.json"];

  it("omits e2e, playwright and lighthouse files and dev dependencies by default", () => {
    const out = scaffold("professional");
    for (const file of TEST_FILES) expect(existsSync(join(out, file)), file).toBe(false);
    const pkg = JSON.parse(read(out, "package.json"));
    expect(Object.keys(pkg.devDependencies)).not.toEqual(expect.arrayContaining(["@playwright/test"]));
    expect(Object.keys(pkg.devDependencies)).not.toContain("@axe-core/playwright");
    expect(pkg.scripts["test:e2e"]).toBeUndefined();
    expect(pkg.scripts["lhci"]).toBeUndefined();
    expect(read(out, "README.md")).toMatch(/--with-tests/);
  });

  it("copies them with --with-tests", () => {
    const out = scaffold("professional", ["--with-tests"]);
    for (const file of TEST_FILES) expect(existsSync(join(out, file)), file).toBe(true);
    expect(JSON.parse(read(out, "package.json")).devDependencies["@playwright/test"]).toBeDefined();
    expect(JSON.parse(read(out, "package.json")).scripts["test:e2e"]).toBeDefined();
  });

  it("copies them with --with-samples", () => {
    expect(existsSync(join(scaffold("professional", ["--with-samples"]), "e2e", "seo.spec.ts"))).toBe(true);
  });
});

describe("generated site README (A1)", () => {
  const readme = read(scaffold("professional"), "README.md");

  it("names the three kinds of files and points at scaffold-site --update", () => {
    expect(readme).toContain("## Project layout and upgrades");
    expect(readme).toMatch(/### Generated \(do not edit — re-run `scaffold-site --update` or the career-kit `website` skill\)/);
    expect(readme).toMatch(/### Yours \(`content\/`, `public\/`, `theme-professional\/` if customised\)/);
    expect(readme).toMatch(/### Core \(.*forked copy; upgrade by diffing a fresh scaffold\)/);
  });
});

describe("scaffold-site error text and ignore rules (A8)", () => {
  it("does not leak profile-to-site's usage line when the site url is missing", () => {
    const profile = JSON.parse(readFileSync(PROFILE, "utf8"));
    delete profile.basics.url;
    delete profile["x-careerkit"].site.url;
    const file = join(tmp(), "profile.json");
    writeFileSync(file, JSON.stringify(profile));
    const attempt = () => scaffoldSite({ profilePath: file, theme: "fallback", out: join(tmp(), "site") });
    expect(attempt).toThrow(/no site url/);
    expect(attempt).not.toThrow(/profile-to-site/);
  });

  it("ignores build output, caches and test results in the generated site", () => {
    const ignore = read(scaffold("fallback"), ".gitignore").split("\n");
    for (const entry of [".lighthouseci", ".next", "tsconfig.tsbuildinfo", "test-results"]) expect(ignore).toContain(entry);
  });

  it("ignores the same entries in the monorepo (templates/site-core is checked in without build output)", () => {
    const ignore = readFileSync(join(ROOT, ".gitignore"), "utf8").split("\n");
    for (const entry of [".lighthouseci", ".next", "tsconfig.tsbuildinfo", "test-results"]) expect(ignore).toContain(entry);
  });
});
