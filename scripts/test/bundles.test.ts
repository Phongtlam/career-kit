import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..");
const dist = (name: string) => join(ROOT, "scripts", "dist", `${name}.mjs`);

describe("Phase 5 bundles run standalone", () => {
  it("ats-check runs from a folder with no node_modules and exits 0 on the bad fixture", () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-bundle-"));
    cpSync(dist("ats-check"), join(dir, "ats-check.mjs"));
    const out = execFileSync("node", [join(dir, "ats-check.mjs"), join(ROOT, "fixtures", "bad", "table-resume.docx")], { cwd: dir });
    const report = JSON.parse(out.toString()) as { findings: { id: string; severity: string }[] };
    expect(report.findings.filter((f) => f.severity === "blocking").map((f) => f.id)).toEqual(expect.arrayContaining(["table", "header-footer"]));
  });

  it("jd-keywords prints the three lists", () => {
    const out = execFileSync("node", [dist("jd-keywords"), join(ROOT, "fixtures", "jane-doe", "sample-jd.md"), "--profile", join(ROOT, "fixtures", "jane-doe", "profile.json")]);
    expect(JSON.parse(out.toString()).missingNotInProfile).toEqual(expect.arrayContaining(["Kotlin", "Kubernetes"]));
  });

  it.each(["ats-check", "jd-keywords", "apply-tailoring"])("%s exits 2 with usage when called without arguments", (name) => {
    const result = spawnSync("node", [dist(name)], { encoding: "utf8" });
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/usage/);
  });
});
