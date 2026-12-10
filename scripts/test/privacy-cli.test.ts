import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { execute } from "../src/lib/cli";
import { main } from "../src/privacy-filter";

const FIXTURE = join(__dirname, "..", "..", "fixtures", "jane-doe", "profile.json");

describe("privacy-filter CLI", () => {
  it("writes a filtered profile to --out", () => {
    const out = join(mkdtempSync(join(tmpdir(), "ck-pf-")), "site.json");
    expect(main([FIXTURE, "--surface", "site", "--out", out])).toBe(0);
    const written = JSON.parse(readFileSync(out, "utf8"));
    expect(written.basics.phone).toBeUndefined();
    expect(written["x-careerkit"].sources).toBeUndefined();
  });

  it("returns 2 for an unknown surface", async () => {
    expect(await execute(() => main([FIXTURE, "--surface", "newsletter"]))).toBe(2);
  });

  it("returns 2 when --surface is missing", async () => {
    expect(await execute(() => main([FIXTURE]))).toBe(2);
  });

  it("returns 3 for an unreadable profile instead of crashing", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await execute(() => main([join(tmpdir(), "no-such-profile.json"), "--surface", "site"]))).toBe(3);
    spy.mockRestore();
  });
});
