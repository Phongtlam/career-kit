// scaffold-site --update --dry-run: reports what an update would change, with unified diffs, and writes nothing.
import { mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { execute } from "../src/lib/cli";
import { unifiedDiff } from "../src/lib/unified-diff";
import { main, updateSite } from "../src/scaffold-site";

const ROOT = join(__dirname, "..", "..");
const PROFILE = join(ROOT, "fixtures", "jane-doe", "profile.json");
const tmp = () => mkdtempSync(join(tmpdir(), "ck-dry-"));
const snapshot = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => statSync(join(dir, f)).isFile())
    .sort()
    .map((f) => `${f}:${statSync(join(dir, f)).mtimeMs}:${statSync(join(dir, f)).size}`);

function scaffold(): string {
  const out = join(tmp(), "site");
  expect(main(["--profile", PROFILE, "--theme", "professional", "--out", out])).toBe(0);
  return out;
}
function changedProfile(): string {
  const profile = JSON.parse(readFileSync(PROFILE, "utf8"));
  profile.basics.label = "Dry Run Headline Engineer";
  const file = join(tmp(), "profile.json");
  writeFileSync(file, JSON.stringify(profile));
  return file;
}
async function run(argv: string[]): Promise<{ code: number; stdout: string }> {
  const write = process.stdout.write.bind(process.stdout);
  let stdout = "";
  process.stdout.write = ((chunk: string) => ((stdout += chunk), true)) as typeof process.stdout.write;
  const err = console.error;
  console.error = () => {};
  try {
    return { code: await execute(() => main(argv)), stdout };
  } finally {
    process.stdout.write = write;
    console.error = err;
  }
}

describe("unifiedDiff", () => {
  it("shows removed and added lines with context and hunk headers", () => {
    const diff = unifiedDiff("a.txt", "one\ntwo\nthree\nfour\n", "one\ntwo\n3\nfour\n");
    expect(diff).toContain("--- a/a.txt");
    expect(diff).toContain("+++ b/a.txt");
    expect(diff).toContain("-three");
    expect(diff).toContain("+3");
    expect(diff).toMatch(/@@ -\d+,\d+ \+\d+,\d+ @@/);
  });
  it("is empty for identical text", () => {
    expect(unifiedDiff("a", "x\n", "x\n")).toBe("");
  });
});

describe("scaffold-site --update --dry-run", () => {
  it("reports the changed files and diffs of generated files and writes nothing", async () => {
    const out = scaffold();
    const before = snapshot(out);
    const { code, stdout } = await run(["--update", "--dry-run", "--profile", changedProfile(), "--out", out]);
    const report = JSON.parse(stdout);
    expect(code).toBe(0);
    expect(report).toMatchObject({ ok: true, mode: "update", dryRun: true });
    expect(report.changed).toContain("site.config.ts");
    expect(report.diffs["site.config.ts"]).toContain("+");
    expect(report.diffs["site.config.ts"]).toContain("Dry Run Headline Engineer");
    expect(snapshot(out)).toEqual(before);
  });

  it("reports the same changed list as a real update", async () => {
    const out = scaffold();
    const profile = changedProfile();
    const dry = JSON.parse((await run(["--update", "--dry-run", "--profile", profile, "--out", out])).stdout);
    const real = updateSite({ profilePath: profile, out });
    expect(dry.changed).toEqual(real.changed);
    expect(dry.keptAsNew).toEqual(real.keptAsNew);
  });

  it("reports nothing when nothing would change", async () => {
    const out = scaffold();
    const report = JSON.parse((await run(["--update", "--dry-run", "--profile", PROFILE, "--out", out])).stdout);
    expect(report.changed).toEqual([]);
    expect(report.diffs).toEqual({});
  });

  it("is a usage error without --update", async () => {
    expect((await run(["--dry-run", "--profile", PROFILE, "--theme", "professional", "--out", join(tmp(), "x")])).code).toBe(2);
  });
});
