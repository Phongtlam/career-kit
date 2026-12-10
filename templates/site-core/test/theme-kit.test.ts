import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { hasResumePdf } from "../components/theme-kit/files";
import { splitMetrics } from "../components/theme-kit/metrics";
import { RESUME_PDF_HREF } from "../components/theme-kit/resume-pdf";

const original = process.cwd();
afterEach(() => process.chdir(original));

describe("theme-kit hasResumePdf", () => {
  const site = (withPdf: boolean) => {
    const dir = mkdtempSync(join(tmpdir(), "ck-kit-"));
    mkdirSync(join(dir, "public"));
    if (withPdf) writeFileSync(join(dir, "public", "resume.pdf"), "%PDF");
    process.chdir(dir);
  };
  it("is true when public/resume.pdf exists", () => {
    site(true);
    expect(hasResumePdf()).toBe(true);
  });
  it("is false without it", () => {
    site(false);
    expect(hasResumePdf()).toBe(false);
  });
  it("links the file at the site root", () => {
    expect(RESUME_PDF_HREF).toBe("/resume.pdf");
  });
});

describe("theme-kit splitMetrics", () => {
  it("splits numbers from text and reassembles to the original", () => {
    const text = "Cut load time 42% across 3 sites";
    expect(splitMetrics(text).filter((p) => p.metric).map((p) => p.text)).toEqual(["42%", "3"]);
    expect(splitMetrics(text).map((p) => p.text).join("")).toBe(text);
  });
});
