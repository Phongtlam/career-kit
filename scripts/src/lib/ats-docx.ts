// Structural ATS checks that read the docx package itself (XML parts), not the extracted text.
import type JSZip from "jszip";
import { MAX_BODY_PT, MIN_BODY_PT, SAFE_FONTS } from "./ats-constants";
import type { Finding } from "./ats-types";
import { MAX_HEADER_FOOTER_PARTS, loadZipSafe } from "./zip-guard";

const HALF_POINTS_PER_PT = 2;
const DEFAULT_SIZE_HALF_POINTS = 20;
const HEADER_FOOTER_PART = /^word\/(header|footer)\d*\.xml$/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE = /\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const EXCERPT_LENGTH = 60;

export interface DocxStructure {
  findings: Finding[];
  fonts: string[];
  bodyPt?: number;
}

const attr = (tag: string, name: string) => new RegExp(`w:${name}="([^"]*)"`).exec(tag)?.[1];
const textOf = (xml: string) => [...xml.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(" ").replace(/\s+/g, " ").trim();

async function readPart(zip: JSZip, name: string): Promise<string> {
  return (await zip.file(name)?.async("string")) ?? "";
}

function layoutFindings(documentXml: string): Finding[] {
  const out: Finding[] = [];
  if (/<w:tbl[\s>]/.test(documentXml)) {
    out.push({
      id: "table", severity: "blocking",
      message: "The document uses a table. Many ATS parsers read table cells out of order or skip them.",
      fix: "Rebuild the layout as single-column paragraphs. Use a right-aligned tab stop for dates instead of a table.",
    });
  }
  if (/<w:txbxContent/.test(documentXml)) {
    out.push({
      id: "textbox", severity: "blocking",
      message: "The document contains a text box. ATS parsers usually ignore text-box content.",
      fix: "Move the text box content into normal body paragraphs.",
    });
  }
  if (/<pic:pic|<a:blip|<v:imagedata/.test(documentXml)) {
    out.push({
      id: "image", severity: "blocking",
      message: "The document contains an image. Text inside images cannot be read by an ATS.",
      fix: "Remove images and logos. Put every piece of information in plain text.",
    });
  }
  const columns = [...documentXml.matchAll(/<w:cols\b[^>]*>/g)].map((m) => Number(attr(m[0], "num") ?? 1));
  if (columns.some((n) => n > 1)) {
    out.push({
      id: "columns", severity: "blocking",
      message: "The page is set to more than one column. Columns are read across the page, which scrambles the order.",
      fix: "Set the section to a single column.",
    });
  }
  return out;
}

async function headerFooterFindings(zip: JSZip): Promise<Finding[]> {
  const parts = Object.keys(zip.files).filter((n) => HEADER_FOOTER_PART.test(n)).slice(0, MAX_HEADER_FOOTER_PARTS);
  const filled: string[] = [];
  for (const name of parts) {
    const text = textOf(await readPart(zip, name));
    if (text) filled.push(text);
  }
  if (filled.length === 0) return [];
  const joined = filled.join(" ");
  const contact = EMAIL.test(joined) || PHONE.test(joined);
  const excerpt = joined.length > EXCERPT_LENGTH ? `${joined.slice(0, EXCERPT_LENGTH)}...` : joined;
  return [{
    id: "header-footer", severity: "blocking",
    message: `${contact ? "Contact details (email or phone) sit in the page header or footer" : "Text sits in the page header or footer"} ("${excerpt}"). Most ATS parsers skip headers and footers.`,
    fix: "Delete the header and footer content and put the name and contact line at the top of the body.",
  }];
}

function fontsIn(xml: string): string[] {
  return [...xml.matchAll(/<w:rFonts\b[^>]*>/g)].flatMap((m) => [attr(m[0], "ascii"), attr(m[0], "hAnsi")]).filter((f): f is string => Boolean(f));
}

function fontFindings(fonts: string[]): Finding[] {
  const safe = SAFE_FONTS.map((f) => f.toLowerCase());
  const unsafe = fonts.filter((f) => !safe.includes(f.toLowerCase()));
  if (unsafe.length === 0) return [];
  return [{
    id: "font-unsafe", severity: "warn",
    message: `Fonts outside the safe list (${SAFE_FONTS.join(", ")}): ${unsafe.join(", ")}.`,
    fix: `Switch the whole document to ${SAFE_FONTS[0]} or another safe font.`,
  }];
}

const RUN_OPEN = "<w:r";
const RUN_CLOSE = "</w:r>";

/** Every `<w:r ...>...</w:r>` run, found in linear time (a regex is quadratic when runs are never closed). */
export function runsOf(xml: string): string[] {
  const runs: string[] = [];
  let from = 0;
  for (;;) {
    const start = xml.indexOf(RUN_OPEN, from);
    if (start === -1) return runs;
    const next = xml.charAt(start + RUN_OPEN.length);
    if (next !== ">" && !/\s/.test(next)) {
      from = start + RUN_OPEN.length;
      continue;
    }
    const end = xml.indexOf(RUN_CLOSE, start);
    if (end === -1) return runs; // no closing tag anywhere after this point
    runs.push(xml.slice(start, end + RUN_CLOSE.length));
    from = end + RUN_CLOSE.length;
  }
}

/** The font size (pt) that covers the most characters, using run sizes with the document default as fallback. */
function dominantSizePt(documentXml: string, stylesXml: string): number | undefined {
  const defaults = /<w:docDefaults>[\s\S]*?<\/w:docDefaults>/.exec(stylesXml)?.[0] ?? "";
  const fallback = Number(attr(/<w:sz\b[^>]*>/.exec(defaults)?.[0] ?? "", "val") ?? DEFAULT_SIZE_HALF_POINTS);
  const weight = new Map<number, number>();
  for (const run of runsOf(documentXml)) {
    const length = textOf(run).length;
    if (length === 0) continue;
    const size = Number(attr(/<w:sz\b[^>]*>/.exec(run)?.[0] ?? "", "val") ?? fallback);
    weight.set(size, (weight.get(size) ?? 0) + length);
  }
  const top = [...weight].sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] / HALF_POINTS_PER_PT : undefined;
}

function sizeFindings(bodyPt?: number): Finding[] {
  if (bodyPt === undefined || (bodyPt >= MIN_BODY_PT && bodyPt <= MAX_BODY_PT)) return [];
  return [{
    id: "body-size", severity: "warn",
    message: `Body text is ${bodyPt}pt; ATS-friendly resumes use ${MIN_BODY_PT}-${MAX_BODY_PT}pt.`,
    fix: `Set body text to between ${MIN_BODY_PT} and ${MAX_BODY_PT}pt.`,
  }];
}

export async function analyzeDocx(buffer: Buffer): Promise<DocxStructure> {
  const zip = await loadZipSafe(buffer);
  const documentXml = await readPart(zip, "word/document.xml");
  const stylesXml = await readPart(zip, "word/styles.xml");
  const fonts = [...new Set([...fontsIn(documentXml), ...fontsIn(stylesXml)])].sort();
  const bodyPt = dominantSizePt(documentXml, stylesXml);
  return {
    findings: [
      ...layoutFindings(documentXml),
      ...(await headerFooterFindings(zip)),
      ...fontFindings(fonts),
      ...sizeFindings(bodyPt),
    ],
    fonts,
    bodyPt,
  };
}
