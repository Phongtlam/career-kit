import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { analyzeDocx } from "../src/lib/ats-docx";
import { extractDocx, extractDocxBuffer } from "../src/lib/docx-text";
import { MAX_INPUT_BYTES, assertSafeZip, assertInputSize, loadZipSafe } from "../src/lib/zip-guard";

const MB = 1024 * 1024;
const zipOf = async (files: Record<string, string | Buffer>) => {
  const zip = new JSZip();
  for (const [name, data] of Object.entries(files)) zip.file(name, data);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
};

describe("zip-guard", () => {
  it("accepts a normal docx-sized zip", async () => {
    const buf = await zipOf({ "word/document.xml": "<w:document/>".repeat(100) });
    expect(() => assertSafeZip(buf)).not.toThrow();
    expect((await loadZipSafe(buf)).file("word/document.xml")).toBeTruthy();
  });

  it("rejects a zip bomb (50MB of zeros) quickly with a clear error", async () => {
    const buf = await zipOf({ "word/document.xml": Buffer.alloc(50 * MB) });
    expect(buf.length).toBeLessThan(MB);
    const start = Date.now();
    expect(() => assertSafeZip(buf)).toThrow(/compression ratio/i);
    await expect(analyzeDocx(buf)).rejects.toThrow(/zip/i);
    await expect(extractDocxBuffer(buf)).rejects.toThrow(/zip/i);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("rejects a zip whose total uncompressed size is over 60MB", async () => {
    const noise = (n: number) => Buffer.from(Array.from({ length: n }, (_, i) => (i * 2654435761) % 251));
    // Many mid-ratio entries: each under the ratio limit by being near-incompressible would be huge; use declared sizes instead.
    const buf = await zipOf({ a: noise(1024), b: noise(1024) });
    const patched = Buffer.from(buf);
    // Patch both central directory entries to declare 40MB each.
    let off = patched.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
    while (off !== -1) {
      patched.writeUInt32LE(40 * MB, off + 24);
      patched.writeUInt32LE(40 * MB / 150, off + 20);
      off = patched.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]), off + 4);
    }
    expect(() => assertSafeZip(patched)).toThrow(/uncompressed/i);
  });

  it("rejects input files larger than 15MB", async () => {
    expect(() => assertInputSize(MAX_INPUT_BYTES + 1)).toThrow(/15MB/);
    const dir = mkdtempSync(join(tmpdir(), "ck-big-"));
    const f = join(dir, "big.docx");
    writeFileSync(f, Buffer.alloc(MAX_INPUT_BYTES + 1));
    await expect(extractDocx(f)).rejects.toThrow(/15MB/);
  });

  it("rejects bytes that are not a zip", () => {
    expect(() => assertSafeZip(Buffer.from("not a zip at all"))).toThrow(/zip/i);
  });

  it("only inspects the first 20 header and footer parts", async () => {
    const files: Record<string, string> = { "word/document.xml": "<w:document/>" };
    for (let i = 1; i <= 20; i++) files[`word/header${i}.xml`] = "<w:hdr/>";
    files["word/footer21.xml"] = "<w:ftr><w:t>beyond the limit</w:t></w:ftr>";
    expect((await analyzeDocx(await zipOf(files))).findings.some((f) => f.id === "header-footer")).toBe(false);
    files["word/header3.xml"] = "<w:hdr><w:t>inside the limit</w:t></w:hdr>";
    expect((await analyzeDocx(await zipOf(files))).findings.some((f) => f.id === "header-footer")).toBe(true);
  });
});

describe("ats-docx run scanning", () => {
  it("handles 120k unclosed <w:r> runs in under a second", async () => {
    const xml = `<w:document><w:body>${"<w:r>".repeat(120_000)}</w:body></w:document>`;
    const buf = await zipOf({ "word/document.xml": xml });
    const start = Date.now();
    await analyzeDocx(buf);
    expect(Date.now() - start).toBeLessThan(1000);
  });

  it("still finds the dominant font size of well-formed runs", async () => {
    const xml = `<w:document><w:r><w:rPr><w:sz w:val="40"/></w:rPr><w:t>big text here</w:t></w:r><w:r><w:t>x</w:t></w:r></w:document>`;
    expect((await analyzeDocx(await zipOf({ "word/document.xml": xml }))).bodyPt).toBe(20);
  });
});
