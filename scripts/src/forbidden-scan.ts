// Personal-data guard. Fails when any token (or adjacent token pair) in scanned
// files matches an entry of the local forbidden list. Never prints the token.
// Dev-only: used by dev/check.sh (it is bundled because check.sh runs the dist build); skills never call it.
// Usage: forbidden-scan [files...] [--paths <dir>]... [--list <file>] [--allow <file>]
//   no files given -> scans `git ls-files` from the repo root
// List lookup: --list, else dev/forbidden.local.txt (gitignored), else $CAREER_KIT_FORBIDDEN_LIST,
// else a warning and exit 0. Entries: `sha256:<hex>` (or a bare hex digest), `hmac:<hex>` with a
// `key: <hex>` line. Scanned: text, OOXML (docx/xlsx/pptx: every xml part) and PDF text.
// Exit codes: 0 clean (or no list configured), 1 forbidden token found, 2 usage, 3 list unreadable or runtime error.
import { execFileSync } from "node:child_process";
import { createHash, createHmac } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EXIT, isMain, parseArgs, runMain } from "./lib/cli";
import { extractPdfBuffer } from "./lib/pdf-text";
import { loadZipSafe } from "./lib/zip-guard";

export const REDACTED = "<redacted forbidden token>";
export const NO_LIST_WARNING = "no forbidden list configured — skipping personal-data scan";
const USAGE = "usage: forbidden-scan [files...] [--paths <dir>]... [--list <file>] [--allow <file>]";
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const TOKEN_SPLIT = /[^\p{L}\p{N}@._-]+/u;
const PART_SPLIT = /[@._-]+/;
const EDGE_PUNCT = /^[@._-]+|[@._-]+$/g;
const OOXML_EXTENSIONS = new Set([".docx", ".xlsx", ".pptx"]);
const XML_PART = /\.(xml|rels)$/i;
const BINARY_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".tif", ".tiff", ".ico", ".icns", ".glb", ".gltf", ".woff", ".woff2", ".ttf", ".otf",
  ".zip", ".gz", ".mp3", ".mp4", ".mov", ".wasm", ".heic", ".avif",
]);
const PARAGRAPH_END = /<\/(w:p|a:p|row|si)>/g;

/** Anything that can say whether a normalized candidate token is forbidden. */
export interface TokenMatcher {
  matches(candidate: string): boolean;
}
type MatcherSource = Set<string> | TokenMatcher;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const LIST_LINE = /^(?:(sha256|hmac):)?([0-9a-f]{64})$/;
const KEY_LINE = /^key:\s*([0-9a-f]+)$/;

function significantLines(file: string): string[] {
  return readFileSync(file, "utf8").split(/\r?\n/).map((l) => l.trim().toLowerCase()).filter((l) => l && !l.startsWith("#"));
}

/** Legacy loader: the set of sha256 digests (bare or `sha256:`-prefixed) in a list file. */
export function loadDigests(file: string): Set<string> {
  return new Set(significantLines(file).map((l) => LIST_LINE.exec(l)).filter((m) => m && m[1] !== "hmac").map((m) => (m as RegExpExecArray)[2] as string));
}

/** Loads a list with legacy sha256 entries and/or hmac entries (which need a `key: <hex>` line). */
export function loadForbiddenList(file: string): TokenMatcher {
  const lines = significantLines(file);
  const keyHex = lines.map((l) => KEY_LINE.exec(l)?.[1]).find(Boolean);
  const entries = lines.map((l) => LIST_LINE.exec(l)).filter((m): m is RegExpExecArray => m !== null);
  const sha = new Set(entries.filter((m) => m[1] !== "hmac").map((m) => m[2] as string));
  const hmac = new Set(entries.filter((m) => m[1] === "hmac").map((m) => m[2] as string));
  if (hmac.size && !keyHex) throw new Error(`${file}: hmac entries need a "key: <hex>" line`);
  const key = keyHex ? Buffer.from(keyHex, "hex") : undefined;
  return {
    matches: (c) => sha.has(sha256(c)) || (key !== undefined && hmac.has(createHmac("sha256", key).update(c).digest("hex"))),
  };
}

const asMatcher = (source: MatcherSource): TokenMatcher => (source instanceof Set ? { matches: (c) => source.has(sha256(c)) } : source);

const normalize = (s: string) => s.normalize("NFKC").toLowerCase();

function candidates(token: string): string[] {
  const clean = token.replace(EDGE_PUNCT, "");
  return [clean, ...clean.split(PART_SPLIT)].filter(Boolean);
}

/** 1-based line numbers containing a forbidden token or adjacent token pair. */
export function scanText(text: string, source: MatcherSource): number[] {
  const matcher = asMatcher(source);
  const hits: number[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    const tokens = normalize(line).split(TOKEN_SPLIT).filter(Boolean);
    const cleaned = tokens.map((t) => t.replace(EDGE_PUNCT, ""));
    const pairs = cleaned.slice(1).map((t, j) => `${cleaned[j]} ${t}`);
    if ([...tokens.flatMap(candidates), ...pairs].some((c) => matcher.matches(c))) hits.push(i + 1);
  });
  return hits;
}

export interface ScanResult {
  hits: string[];
  unscannedBinary: string[];
}
export interface ScanOptions {
  /** Absolute paths allowed to exceed the size limit. */
  allow?: Set<string>;
}

const hitsFor = (label: string, text: string, matcher: TokenMatcher) => scanText(text, matcher).map((n) => `${label}:${n} ${REDACTED}`);

async function scanOoxml(file: string, matcher: TokenMatcher): Promise<string[]> {
  let zip;
  try {
    zip = await loadZipSafe(readFileSync(file));
  } catch (err) {
    return [`${file}: unsafe zip skipped (${(err as Error).message})`];
  }
  const out: string[] = [];
  for (const name of Object.keys(zip.files).filter((n) => XML_PART.test(n))) {
    const xml = await zip.file(name)!.async("string");
    const stripped = xml.replace(PARAGRAPH_END, "\n").replace(/<[^>]+>/g, "");
    out.push(...hitsFor(`${file}!${name}`, xml, matcher), ...hitsFor(`${file}!${name}`, stripped, matcher));
  }
  return [...new Set(out)];
}

async function scanPdf(file: string, matcher: TokenMatcher): Promise<string[]> {
  const buf = readFileSync(file);
  let text = "";
  try {
    const doc = await extractPdfBuffer(buf);
    text = [...doc.preamble.map((b) => b.text), ...doc.sections.flatMap((sec) => [sec.heading, ...sec.paragraphs.map((p) => p.text)])].join("\n");
  } catch {
    // unreadable text layer: the raw-bytes pass below still covers the document info
  }
  return [...new Set([...hitsFor(file, text, matcher), ...hitsFor(file, buf.toString("latin1"), matcher)])];
}

type Kind = "missing" | "oversize" | "ooxml" | "pdf" | "binary" | "text";

function classify(file: string, allow: Set<string>): Kind {
  if (!existsSync(file) || !statSync(file).isFile()) return "missing";
  if (statSync(file).size > MAX_FILE_BYTES && !allow.has(resolve(file))) return "oversize";
  const ext = extname(file).toLowerCase();
  if (OOXML_EXTENSIONS.has(ext)) return "ooxml";
  if (ext === ".pdf") return "pdf";
  return BINARY_EXTENSIONS.has(ext) ? "binary" : "text";
}

export async function scanFilesDetailed(files: string[], source: MatcherSource, options: ScanOptions = {}): Promise<ScanResult> {
  const matcher = asMatcher(source);
  const allow = new Set([...(options.allow ?? [])].map((f) => resolve(f)));
  const result: ScanResult = { hits: [], unscannedBinary: [] };
  for (const file of files) {
    const kind = classify(file, allow);
    if (kind === "missing") continue;
    if (kind === "oversize") result.hits.push(`${file}: exceeds the 10MB scan limit; list it in dev/scan-allow.txt if it is meant to be committed`);
    else if (kind === "binary") result.unscannedBinary.push(file);
    else if (kind === "ooxml") result.hits.push(...(await scanOoxml(file, matcher)));
    else if (kind === "pdf") result.hits.push(...(await scanPdf(file, matcher)));
    else {
      const buf = readFileSync(file);
      if (buf.includes(0)) result.unscannedBinary.push(file);
      else result.hits.push(...hitsFor(file, buf.toString("utf8"), matcher));
    }
  }
  return result;
}

/** Returns "file:line <redacted>" strings (and size failures) for every problem found. */
export async function scanFiles(files: string[], source: MatcherSource, options: ScanOptions = {}): Promise<string[]> {
  return (await scanFilesDetailed(files, source, options)).hits;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.name === "node_modules" || e.name === ".git") return [];
    return e.isDirectory() ? walk(p) : [p];
  });
}

function findListFile(explicit: string, root: string): string | undefined {
  const local = join(root, "dev", "forbidden.local.txt");
  return explicit || (existsSync(local) ? local : undefined) || process.env.CAREER_KIT_FORBIDDEN_LIST || undefined;
}

function loadAllow(file: string, root: string): Set<string> {
  if (!existsSync(file)) return new Set();
  return new Set(significantAllowLines(file).map((l) => resolve(root, l)));
}
const significantAllowLines = (file: string) => readFileSync(file, "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));

export async function main(argv: string[], env: { root?: string } = {}): Promise<number> {
  const root = env.root ?? resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const args = parseArgs(argv, { string: ["list", "allow"], multiple: ["paths"], usage: USAGE });
  const opts = { files: args.positionals, paths: args.lists["paths"] ?? [], list: args.strings["list"] ?? "", allow: args.strings["allow"] ?? "" };
  const listFile = findListFile(opts.list, root);
  if (!listFile) {
    console.warn(NO_LIST_WARNING);
    return EXIT.ok;
  }
  if (!existsSync(listFile)) {
    throw new Error(`forbidden list not found: ${listFile}`);
  }
  const matcher = loadForbiddenList(listFile);
  const tracked =
    opts.files.length || opts.paths.length
      ? []
      : execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" })
          .split("\n")
          .filter(Boolean)
          .map((f) => join(root, f));
  const files = [...opts.files, ...tracked, ...opts.paths.flatMap(walk)];
  const allow = loadAllow(opts.allow || join(root, "dev", "scan-allow.txt"), root);
  const { hits, unscannedBinary } = await scanFilesDetailed(files, matcher, { allow });
  hits.forEach((h) => console.error(h));
  unscannedBinary.forEach((f) => console.log(`unscanned binary: ${relative(root, f) || f}`));
  if (hits.length) return EXIT.rejected;
  console.log(`forbidden-scan: ${files.length} files clean (${unscannedBinary.length} unscanned binary)`);
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain((argv) => main(argv));
