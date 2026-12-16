import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { traceLetterText } from "../src/lib/claim-trace";
import { loadProfile } from "../src/lib/profile-load";
import { jsonStrings } from "../src/lib/json-text";

const FIX = join(__dirname, "..", "..", "fixtures", "jane-doe");
const read = (name: string) => readFileSync(join(FIX, name), "utf8");
const sourceTexts = [jsonStrings(loadProfile(join(FIX, "profile.json"))).join("\n")];
const base = { sourceTexts, answers: read("answers.md"), jd: read("sample-jd.md") };

describe("traceLetterText", () => {
  it("passes the clean letter with all its material", () => {
    expect(traceLetterText(read("cover-letter.md"), base).ok).toBe(true);
  });

  it("traces the target company to the JD when only the JD names it", () => {
    const report = traceLetterText(read("cover-letter.md"), { sourceTexts, jd: base.jd });
    expect(report.claims.find((c) => c.text === "Woodgrove Payments")?.tracedTo).toBe("jd");
  });

  it("flags the fabricated letter's untraced claims", () => {
    const report = traceLetterText(read("cover-letter-fabricated.md"), base);
    expect(report.ok).toBe(false);
    expect(report.untraced.length).toBeGreaterThan(0);
  });

  it("rejects a skill that appears only in the JD", () => {
    const jd = `${base.jd}\nWe use Kubernetes daily.\n`;
    const letter = read("cover-letter.md").replace("every week", "every week using Kubernetes");
    const report = traceLetterText(letter, { ...base, jd });
    expect(report.untraced.map((c) => c.text)).toContain("Kubernetes");
  });

  it("adds coverage only when asked", () => {
    expect(traceLetterText(read("cover-letter.md"), base).coverage).toBeUndefined();
    expect(traceLetterText(read("cover-letter.md"), { ...base, coverage: true }).coverage).toBeDefined();
  });
});
