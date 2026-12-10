import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildResumeModel } from "../src/lib/resume-model";
import { validateProfile, type CareerProfile } from "../src/lib/profile";

const ROOT = join(__dirname, "..", "..");
const profile = JSON.parse(readFileSync(join(ROOT, "fixtures", "jane-doe", "profile.json"), "utf8")) as CareerProfile;
const headings = (p: CareerProfile, sections?: string[]) => buildResumeModel(p, undefined, { sections }).sections.map((s) => s.heading);
const withResumeConfig = (resume: object): CareerProfile => ({
  ...profile,
  "x-careerkit": { ...profile["x-careerkit"]!, resume },
});

describe("optional projects section", () => {
  it("is absent by default", () => {
    expect(headings(profile)).toEqual(["Summary", "Experience", "Skills", "Education"]);
  });

  it("renders after Experience when sections includes projects", () => {
    expect(headings(profile, ["projects"])).toEqual(["Summary", "Experience", "Projects", "Skills", "Education"]);
  });

  it("renders when the profile's x-careerkit.resume.sections includes projects", () => {
    expect(headings(withResumeConfig({ sections: ["projects"] }))).toContain("Projects");
  });

  it("lists each project with its link text, description and highlights", () => {
    const section = buildResumeModel(profile, undefined, { sections: ["projects"] }).sections.find((s) => s.heading === "Projects")!;
    const text = section.blocks.map((b) => b.runs.map((r) => r.text).join("")).join("\n");
    expect(text).toContain("Pixel Pantry");
    expect(text).toContain("github.com/janedoe-example/pixel-pantry");
    expect(text).toContain("Open-source recipe manager");
    expect(text).toContain("Reached 1,200 GitHub stars");
  });

  it("lets a variant hide a project", () => {
    const model = buildResumeModel(profile, { hide: ["/projects/1"] }, { sections: ["projects"] });
    const text = JSON.stringify(model);
    expect(text).toContain("Pixel Pantry");
    expect(text).not.toContain("A11y Lens");
  });

  it("accepts the resume config in the schema and rejects unknown sections", () => {
    expect(validateProfile(withResumeConfig({ sections: ["projects"], preset: "modern" })).ok).toBe(true);
    expect(validateProfile(withResumeConfig({ sections: ["nonsense"] })).ok).toBe(false);
  });
});
