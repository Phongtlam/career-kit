import { createHash, createHmac } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { REDACTED, loadDigests, loadForbiddenList, main, scanFiles, scanFilesDetailed, scanText } from "../src/forbidden-scan";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
// Fictional tokens only: the real list must never appear in tests.
const digests = new Set([sha("zorblax"), sha("zorblax quux"), sha("zq@example.org"), sha("555-0100")]);

describe("scanText", () => {
  it("passes clean text", () => {
    expect(scanText("Jane Doe builds things at example.com", digests)).toEqual([]);
  });

  it("finds a single token and reports its line", () => {
    expect(scanText("ok\nhello Zorblax!\nfine", digests)).toEqual([2]);
  });

  it("finds an adjacent token pair", () => {
    expect(scanText("the Zorblax   Quux team", digests)).toEqual([1]);
  });

  it("ignores trailing sentence dots", () => {
    expect(scanText("meet zorblax.", digests)).toEqual([1]);
  });

  it("finds the local part of an email address", () => {
    expect(scanText("mail zq@example.org today", digests)).toEqual([1]);
    expect(scanText("mail ZORBLAX@example.org today", digests)).toEqual([1]);
  });

  it("finds a hyphenated number", () => {
    expect(scanText("call (425) 555-0100", digests)).toEqual([1]);
  });

  it("finds a token inside a dotted or underscored identifier", () => {
    expect(scanText("const x = site_zorblax_name;", digests)).toEqual([1]);
  });
});

describe("scanFiles", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "ck-scan-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("reports file:line without revealing the token", async () => {
    const f = join(dir, "a.txt");
    writeFileSync(f, "one\ntwo zorblax\n");
    const hits = await scanFiles([f], digests);
    expect(hits).toEqual([`${f}:2 ${REDACTED}`]);
    expect(hits.join("\n")).not.toMatch(/zorblax/i);
  });

  it("skips binary files but lists them as unscanned binary", async () => {
    const bin = join(dir, "b.bin");
    writeFileSync(bin, Buffer.from("zorblax\0\0"));
    const png = join(dir, "i.png");
    writeFileSync(png, Buffer.from("zorblax"));
    const res = await scanFilesDetailed([bin, png], digests);
    expect(res.hits).toEqual([]);
    expect(res.unscannedBinary).toEqual([bin, png]);
  });

  it("fails on files over 10MB unless allowlisted", async () => {
    const big = join(dir, "big.txt");
    writeFileSync(big, Buffer.alloc(10 * 1024 * 1024 + 1, "a"));
    expect((await scanFiles([big], digests))[0]).toMatch(/big\.txt.*10MB/);
    const allowed = await scanFilesDetailed([big], digests, { allow: new Set([big]) });
    expect(allowed.hits).toEqual([]);
  });

  it("skips files that no longer exist", async () => {
    expect(await scanFiles([join(dir, "gone.txt")], digests)).toEqual([]);
  });

  async function docx(parts: Record<string, string>) {
    const zip = new JSZip();
    for (const [name, data] of Object.entries(parts)) zip.file(name, data);
    const f = join(dir, "d.docx");
    writeFileSync(f, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
    return f;
  }

  it("finds a token inside word/document.xml of a docx", async () => {
    const f = await docx({ "word/document.xml": "<w:p><w:r><w:t>Hello Zorblax</w:t></w:r></w:p>" });
    const hits = await scanFiles([f], digests);
    expect(hits).toHaveLength(1);
    expect(hits[0]).toContain("word/document.xml");
    expect(hits.join("")).not.toMatch(/zorblax/i);
  });

  it("finds a token in docProps/core.xml metadata", async () => {
    const f = await docx({ "word/document.xml": "<w:p/>", "docProps/core.xml": "<cp:coreProperties><dc:creator>zorblax</dc:creator></cp:coreProperties>" });
    expect(await scanFiles([f], digests)).toHaveLength(1);
  });

  it("finds a token split across runs", async () => {
    const f = await docx({ "word/document.xml": "<w:p><w:r><w:t>zor</w:t></w:r><w:r><w:t>blax</w:t></w:r></w:p>" });
    expect(await scanFiles([f], digests)).toHaveLength(1);
  });

  it("reports a zip bomb docx as a failure instead of inflating it", async () => {
    const f = await docx({ "word/document.xml": "0".repeat(50 * 1024 * 1024) });
    expect((await scanFiles([f], digests))[0]).toMatch(/unsafe zip/);
  });

  it("finds a non-ASCII token after NFKC normalization", async () => {
    const accented = new Set([sha("zörblax")]);
    expect(scanText("hello Zörblax!", accented)).toEqual([1]);
    expect(scanText("hello Zo\u0308rblax!", accented)).toEqual([1]);
    expect(scanText("ｚörblax", accented)).toEqual([1]);
  });

  it("finds a token inside a PDF", async () => {
    const { PDFDocument, StandardFonts } = await import("pdf-lib");
    const doc = await PDFDocument.create();
    const page = doc.addPage();
    page.drawText("Contact Zorblax today", { x: 50, y: 700, font: await doc.embedFont(StandardFonts.Helvetica), size: 12 });
    const f = join(dir, "x.pdf");
    writeFileSync(f, await doc.save());
    expect(await scanFiles([f], digests)).toHaveLength(1);
  });
});

describe("loadForbiddenList", () => {
  const key = "ab".repeat(32);
  const hmac = (t: string) => createHmac("sha256", Buffer.from(key, "hex")).update(t).digest("hex");

  it("supports legacy sha256 lines (bare or prefixed) and hmac lines with a key", () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-list-"));
    const f = join(dir, "list.txt");
    writeFileSync(f, `# c\nkey: ${key}\n${sha("zorblax")}\nsha256:${sha("quuxo")}\nhmac:${hmac("hmacword")}\n`);
    const list = loadForbiddenList(f);
    expect(scanText("a zorblax b", list)).toEqual([1]);
    expect(scanText("a quuxo b", list)).toEqual([1]);
    expect(scanText("a hmacword b", list)).toEqual([1]);
    expect(scanText("a clean b", list)).toEqual([]);
    rmSync(dir, { recursive: true, force: true });
  });

  it("rejects hmac lines without a key", () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-list-"));
    const f = join(dir, "list.txt");
    writeFileSync(f, `hmac:${hmac("x")}\n`);
    expect(() => loadForbiddenList(f)).toThrow(/key/);
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("loadDigests", () => {
  it("ignores comments and blank lines", () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-list-"));
    const f = join(dir, "list.txt");
    writeFileSync(f, `# comment\n\n${sha("zorblax")}\n`);
    expect([...loadDigests(f)]).toEqual([sha("zorblax")]);
    rmSync(dir, { recursive: true, force: true });
  });
});

describe("main", () => {
  it("exits 1 on a hit and 0 on clean files, using --list", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-main-"));
    const list = join(dir, "list.txt");
    writeFileSync(list, `${sha("zorblax")}\n`);
    const dirty = join(dir, "dirty.txt");
    const clean = join(dir, "clean.txt");
    writeFileSync(dirty, "zorblax");
    writeFileSync(clean, "Jane Doe");
    expect(await main([dirty, "--list", list])).toBe(1);
    expect(await main([clean, "--list", list])).toBe(0);
    rmSync(dir, { recursive: true, force: true });
  });

  it("warns and passes when no list is configured", async () => {
    const prev = process.env.CAREER_KIT_FORBIDDEN_LIST;
    delete process.env.CAREER_KIT_FORBIDDEN_LIST;
    const dir = mkdtempSync(join(tmpdir(), "ck-nolist-"));
    const warnings: string[] = [];
    const orig = console.warn;
    console.warn = (m: string) => warnings.push(m);
    try {
      expect(await main([join(dir, "x.txt")], { root: dir })).toBe(0);
    } finally {
      console.warn = orig;
      if (prev !== undefined) process.env.CAREER_KIT_FORBIDDEN_LIST = prev;
      rmSync(dir, { recursive: true, force: true });
    }
    expect(warnings.join("")).toContain("no forbidden list configured — skipping personal-data scan");
  });

  it("uses $CAREER_KIT_FORBIDDEN_LIST when no --list is given", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-env-"));
    const list = join(dir, "l.txt");
    writeFileSync(list, `${sha("zorblax")}\n`);
    const dirty = join(dir, "d.txt");
    writeFileSync(dirty, "zorblax");
    const prev = process.env.CAREER_KIT_FORBIDDEN_LIST;
    process.env.CAREER_KIT_FORBIDDEN_LIST = list;
    try {
      expect(await main([dirty], { root: dir })).toBe(1);
    } finally {
      if (prev === undefined) delete process.env.CAREER_KIT_FORBIDDEN_LIST;
      else process.env.CAREER_KIT_FORBIDDEN_LIST = prev;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("prefers dev/forbidden.local.txt under the root", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-local-"));
    mkdirSync(join(dir, "dev"));
    writeFileSync(join(dir, "dev", "forbidden.local.txt"), `${sha("zorblax")}\n`);
    const dirty = join(dir, "d.txt");
    writeFileSync(dirty, "zorblax");
    expect(await main([dirty], { root: dir })).toBe(1);
    rmSync(dir, { recursive: true, force: true });
  });
});
