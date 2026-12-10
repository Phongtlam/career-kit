// ATS lint: score 0-100 plus findings for a docx, pdf or txt resume.
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { PDFDocument } from "pdf-lib";
import { analyzeDocx } from "./ats-docx";
import { analyzeText, recoverPdfBullets } from "./ats-text";
import type { AtsFormat, AtsReport, AtsStats, Finding } from "./ats-types";
import { extractDocxBuffer } from "./docx-text";
import { readResume } from "./read-text";
import type { ExtractedResume } from "./resume-shape";

export type { AtsReport, Finding } from "./ats-types";

export const BLOCKING_PENALTY = 25;
export const WARN_PENALTY = 3;
const FORMATS: Record<string, AtsFormat> = { ".docx": "docx", ".pdf": "pdf", ".txt": "txt" };

export const supportedFormat = (path: string): AtsFormat | undefined => FORMATS[extname(path).toLowerCase()];

export function scoreFindings(findings: Pick<Finding, "severity">[]): number {
  const penalty = findings.reduce((sum, f) => sum + (f.severity === "blocking" ? BLOCKING_PENALTY : WARN_PENALTY), 0);
  return Math.max(0, 100 - penalty);
}

interface Loaded {
  resume: ExtractedResume;
  structural: Finding[];
  extra: Partial<AtsStats>;
  pages?: number;
}

async function loadDocx(path: string): Promise<Loaded> {
  const buffer = readFileSync(path);
  const structure = await analyzeDocx(buffer);
  return {
    resume: await extractDocxBuffer(buffer),
    structural: structure.findings,
    extra: { fonts: structure.fonts, bodyPt: structure.bodyPt },
  };
}

async function loadPdf(path: string): Promise<Loaded> {
  const pages = (await PDFDocument.load(readFileSync(path))).getPageCount();
  return { resume: recoverPdfBullets(await readResume(path)), structural: [], extra: { pages }, pages };
}

async function load(path: string, format: AtsFormat): Promise<Loaded> {
  if (format === "docx") return loadDocx(path);
  if (format === "pdf") return loadPdf(path);
  return { resume: await readResume(path), structural: [], extra: {} };
}

export async function checkFile(path: string): Promise<AtsReport> {
  const format = supportedFormat(path);
  if (!format) throw new Error(`unsupported file type "${extname(path)}" (expected .docx, .pdf or .txt)`);
  const loaded = await load(path, format);
  const text = analyzeText(loaded.resume, loaded.pages);
  const findings = [...loaded.structural, ...text.findings];
  const { findings: _ignored, ...textStats } = text;
  return { score: scoreFindings(findings), findings, stats: { format, ...textStats, ...loaded.extra } };
}
