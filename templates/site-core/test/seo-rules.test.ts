import { describe, expect, it } from "vitest";
import { llmsFormat } from "../lib/seo-rules";

describe("llmsFormat", () => {
  it("accepts an H1 followed by a > summary", () => {
    expect(llmsFormat("# Jane Doe\n\n> A staff engineer.\n", true)).toMatchObject({ ok: true, hasH1: true, hasSummary: true });
  });
  it("needs the summary only when asked", () => {
    expect(llmsFormat("# Jane Doe\n\nNo summary.\n", true).ok).toBe(false);
    expect(llmsFormat("# Jane Doe\n\nNo summary.\n", false).ok).toBe(true);
  });
  it("rejects a file that does not start with an H1", () => {
    expect(llmsFormat("Jane Doe\n> x\n", true).ok).toBe(false);
  });
  it("skips leading blank lines and reports the first line", () => {
    expect(llmsFormat("\n\n# Jane\n> s", true).firstLine).toBe("# Jane");
  });
});
