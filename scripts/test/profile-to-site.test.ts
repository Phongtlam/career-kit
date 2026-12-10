import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it, vi } from "vitest";
import { execute } from "../src/lib/cli";
import { buildSiteFiles, firstSentence, main } from "../src/profile-to-site";
import type { CareerProfile } from "../src/lib/profile";

const ROOT = join(__dirname, "..", "..");
const FIXTURE = join(ROOT, "fixtures", "jane-doe", "profile.json");
const SITE_CORE = join(ROOT, "templates", "site-core");
const PHONE_DIGITS = "0100199";

const jane = (): CareerProfile => JSON.parse(readFileSync(FIXTURE, "utf8")) as CareerProfile;
const tmp = () => mkdtempSync(join(tmpdir(), "ck-site-"));
const read = (dir: string, file: string) => readFileSync(join(dir, file), "utf8");

describe("firstSentence", () => {
  it("returns the first sentence", () => {
    expect(firstSentence("This is one sentence. Two is next.")).toBe("This is one sentence.");
  });
  it("keeps decimals and plus signs inside the sentence", () => {
    expect(firstSentence("Ten+ years, 4.5 stars. More.")).toBe("Ten+ years, 4.5 stars.");
  });
  it("cuts at 160 characters on a word boundary with an ellipsis", () => {
    const out = firstSentence(`${"word ".repeat(60)}end.`);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("firstSentence abbreviations (K4)", () => {
  it.each([
    ["Dr. Jane Doe builds tools for the U.S. market. Second one.", "Dr. Jane Doe builds tools for the U.S. market."],
    ["Engineer, e.g. of web apps and APIs for teams. Another.", "Engineer, e.g. of web apps and APIs for teams."],
    ["I ship fast. Then I iterate on things for years. Done.", "I ship fast. Then I iterate on things for years."],
  ])("does not stop inside an abbreviation: %s", (input, expected) => {
    expect(firstSentence(input)).toBe(expected);
  });
});

const FICTIONAL_PHONE = "+1 555 010 0199";
const FICTIONAL_EMAIL = "secret@private.example";
const crafted = (): CareerProfile => {
  const p = jane();
  p.basics.phone = FICTIONAL_PHONE;
  p.basics.email = FICTIONAL_EMAIL;
  p.basics.summary = "Reach me at (555) 010-0199 or secret@private.example for work. Second sentence mentions 555.010.0199 too.";
  p.basics.label = "Engineer, call 555-010-0199";
  p.basics.profiles = [
    { network: "Email", url: "mailto:secret@private.example" },
    { network: "WhatsApp", url: "https://wa.me/15550100199" },
    { network: "GitHub", url: "https://github.com/janedoe-example" },
  ];
  p["x-careerkit"]!.privacy = { phone: { site: false, resumeJson: false }, email: { site: false, resumeJson: false } };
  p["x-careerkit"]!.site = { ...p["x-careerkit"]!.site, twitter: "@555-010-0199" };
  return p;
};

describe("buildSiteFiles privacy (P1)", () => {
  const HIDDEN = [/0100199/, /010[-. )]*0199/, /secret@private/, /secret%40private/];
  it("leaks no hidden phone or email into any generated file", () => {
    const { files } = buildSiteFiles(crafted(), { url: "https://janedoe.example.com" });
    for (const [file, text] of Object.entries(files)) for (const re of HIDDEN) expect(text, `${file} ${re}`).not.toMatch(re);
  });
  it("drops socials whose url carried the hidden values", () => {
    const config = buildSiteFiles(crafted(), { url: "https://janedoe.example.com" }).files["site.config.ts"]!;
    expect(config).toContain("github.com/janedoe-example");
    expect(config).not.toContain("mailto:");
    expect(config).not.toContain("wa.me");
  });
});

describe("site url subpath (K5)", () => {
  it("rejects a url with a path", () => {
    expect(() => buildSiteFiles(jane(), { url: "https://example.com/portfolio" })).toThrow(/subpath/i);
  });
  it("accepts a trailing slash on the root", () => {
    expect(buildSiteFiles(jane(), { url: "https://example.com/" }).files["site.config.ts"]).toContain('"url": "https://example.com"');
  });
});

describe("lastUpdated (K10)", () => {
  it("prefers x-careerkit.site.updated", () => {
    const p = jane();
    p["x-careerkit"]!.site = { ...p["x-careerkit"]!.site, updated: "2030-01-02" };
    expect(buildSiteFiles(p, {}).files["site.config.ts"]).toContain('"lastUpdated": "2030-01-02"');
  });
  it("omits lastUpdated when the profile has no dates (never today)", () => {
    const p = jane();
    delete p.work;
    delete p.education;
    delete p.projects;
    delete p["x-careerkit"]!.writing;
    const { files } = buildSiteFiles(p, {});
    expect(files["site.config.ts"]).not.toContain("lastUpdated");
    expect(JSON.parse(files["data/resume.public.json"]!).meta.lastModified).toBeUndefined();
  });
});

describe("profile-to-site", () => {
  it("writes site.config.ts, profile.public.json and resume.public.json", () => {
    const out = tmp();
    expect(main([FIXTURE, "--out", out])).toBe(0);
    expect(read(out, "site.config.ts")).toContain("export const siteConfig");
    expect(JSON.parse(read(out, "data/profile.public.json")).basics.name).toBe("Jane Doe");
    expect(JSON.parse(read(out, "data/resume.public.json")).work).toHaveLength(4);
  });

  it("keeps the phone and street address out of both JSON files and the config", () => {
    const out = tmp();
    main([FIXTURE, "--out", out]);
    for (const file of ["site.config.ts", "data/profile.public.json", "data/resume.public.json"]) {
      const text = read(out, file);
      expect(text, file).not.toContain(PHONE_DIGITS);
      expect(text, file).not.toContain("100 Example Street");
    }
  });

  it("strips x-careerkit entirely from resume.public.json", () => {
    const out = tmp();
    main([FIXTURE, "--out", out]);
    expect(JSON.parse(read(out, "data/resume.public.json"))["x-careerkit"]).toBeUndefined();
  });

  it("keeps only version, site and writing of x-careerkit in profile.public.json", () => {
    const out = tmp();
    main([FIXTURE, "--out", out]);
    const ext = JSON.parse(read(out, "data/profile.public.json"))["x-careerkit"];
    expect(Object.keys(ext).sort()).toEqual(["site", "version", "writing"]);
  });

  it("defaults aiCrawlers to allow when the profile does not say", () => {
    const profile = jane();
    delete profile["x-careerkit"]!.site!.aiCrawlers;
    const { files } = buildSiteFiles(profile, {});
    expect(files["site.config.ts"]).toContain('"aiCrawlers": "allow"');
  });

  it("carries block-training through to the config", () => {
    const profile = jane();
    profile["x-careerkit"]!.site!.aiCrawlers = "block-training";
    expect(buildSiteFiles(profile, {}).files["site.config.ts"]).toContain('"aiCrawlers": "block-training"');
  });

  it("derives a description of at most 160 characters from the first sentence of the summary", () => {
    const text = buildSiteFiles(jane(), {}).files["site.config.ts"]!;
    expect(text).toContain('"description": "Senior engineer with 10+ years building fast, accessible web products in React and TypeScript."');
  });

  it("maps socials from basics.profiles and modules to false by default", () => {
    const text = buildSiteFiles(jane(), {}).files["site.config.ts"]!;
    expect(text).toContain('"network": "GitHub"');
    expect(text).toContain('"timeline": false');
    expect(text).toContain('"scheduling": false');
  });

  it("carries module options from the profile into site.config.ts", () => {
    const profile = jane();
    profile["x-careerkit"]!.site!.modules = {
      timeline: true,
      map: { places: [{ name: "Lisbon", lat: 38.72, lng: -9.14 }], style: "https://tiles.example.org/style.json", hosts: ["https://cdn.example.org"] },
      feedImport: { url: "https://medium.example/feed/@jane" },
      scheduling: { url: "https://calendly.com/jane/30min" },
    };
    const config = buildSiteFiles(profile, {}).files["site.config.ts"]!;
    const parsed = JSON.parse(config.slice(config.indexOf("{", config.indexOf("= ")), config.lastIndexOf("}") + 1));
    expect(parsed.modules).toEqual({ timeline: true, map: true, feedImport: true, scheduling: true });
    expect(parsed.moduleOptions).toEqual({
      map: { places: [{ name: "Lisbon", lat: 38.72, lng: -9.14 }], style: "https://tiles.example.org/style.json", hosts: ["https://cdn.example.org"] },
      feedImport: { url: "https://medium.example/feed/@jane" },
      scheduling: { url: "https://calendly.com/jane/30min" },
    });
  });

  it("writes no moduleOptions when no module has options", () => {
    expect(buildSiteFiles(jane(), {}).files["site.config.ts"]).not.toContain("moduleOptions");
  });

  it.each([
    ["scheduling", { scheduling: { url: "https://evil.example/calendly.com" } }, "scheduling"],
    ["scheduling over http", { scheduling: { url: "http://calendly.com/jane" } }, "scheduling"],
    ["feed import", { feedImport: { url: "javascript:alert(1)" } }, "feedImport"],
    ["map style", { map: { style: "http://tiles.example.org/s.json" } }, "map.style"],
    ["map hosts", { map: { hosts: ["https://cdn.example.org/path"] } }, "map.hosts"],
  ])("rejects an invalid %s url", (_name, modules, mention) => {
    const profile = jane();
    profile["x-careerkit"]!.site!.modules = modules as never;
    expect(() => buildSiteFiles(profile, {})).toThrow(mention);
  });

  it("strips a leading @ from the twitter handle", () => {
    const profile = jane();
    profile["x-careerkit"]!.site!.twitter = "@jane_doe";
    expect(buildSiteFiles(profile, {}).files["site.config.ts"]).toContain('"twitter": "jane_doe"');
  });

  it("lets --url override the profile url and drops a trailing slash", () => {
    const text = buildSiteFiles(jane(), { url: "https://override.example.org/" }).files["site.config.ts"]!;
    expect(text).toContain('"url": "https://override.example.org"');
  });

  it("derives lastUpdated from the latest work or writing date", () => {
    expect(buildSiteFiles(jane(), {}).files["site.config.ts"]).toContain('"lastUpdated": "2024-03-12"');
  });

  it("is deterministic", () => {
    expect(buildSiteFiles(jane(), {})).toEqual(buildSiteFiles(jane(), {}));
  });

  it("exits 2 when no url is available anywhere", async () => {
    const profile = jane();
    delete profile["x-careerkit"]!.site!.url;
    delete profile.basics.url;
    const dir = tmp();
    const path = join(dir, "p.json");
    writeFileSync(path, JSON.stringify(profile));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await execute(() => main([path, "--out", join(dir, "site")]))).toBe(2);
    spy.mockRestore();
  });

  it("exits 2 without --out", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await execute(() => main([FIXTURE]))).toBe(2);
    spy.mockRestore();
  });

  it("exits 3 for an unreadable profile", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await execute(() => main([join(tmpdir(), "nope.json"), "--out", tmp()]))).toBe(3);
    spy.mockRestore();
  });

  it("matches the committed Jane Doe files in templates/site-core", () => {
    const out = tmp();
    main([FIXTURE, "--out", out]);
    for (const file of ["site.config.ts", "data/profile.public.json", "data/resume.public.json"]) {
      expect(read(out, file), file).toBe(read(SITE_CORE, file));
    }
  });

  it("runs as a standalone bundle", () => {
    const out = tmp();
    const run = spawnSync("node", [join(ROOT, "scripts", "dist", "profile-to-site.mjs"), FIXTURE, "--out", out], { encoding: "utf8" });
    expect(run.status).toBe(0);
    expect(read(out, "site.config.ts")).toContain("Jane Doe");
  });
});
