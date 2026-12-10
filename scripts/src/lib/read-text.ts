// One place that reads a resume or letter source in any supported format (docx, pdf, txt, md, json).
// Shared by claim-trace (needs plain text) and ats-check (needs the ordered structure).
import { readFileSync, statSync } from "node:fs";
import { extname } from "node:path";
import { parseTxt } from "./ats-text";
import { extractDocx } from "./docx-text";
import type { ExtractedResume } from "./resume-shape";
import { assertInputSize } from "./zip-guard";

const CAREERKIT_EXTENSION = "x-careerkit";

/** The ordered structure of a docx, pdf, txt or md file (txt and md are split into lines and bullets). */
export async function readResume(path: string): Promise<ExtractedResume> {
  const ext = extname(path).toLowerCase();
  if (ext === ".docx") return extractDocx(path);
  assertInputSize(statSync(path).size);
  // Loaded on demand: pdf.js prints canvas warnings when it is merely imported.
  if (ext === ".pdf") return (await import("./pdf-text")).extractPdf(path);
  return parseTxt(readFileSync(path, "utf8"));
}

function flatten(doc: ExtractedResume): string {
  return [...doc.preamble.map((p) => p.text), ...doc.sections.flatMap((s) => [s.heading, ...s.paragraphs.map((p) => p.text)])].join("\n");
}

function jsonStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(jsonStrings);
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => (k === CAREERKIT_EXTENSION ? [] : jsonStrings(v)));
  return [];
}

/** All the text of a document in any supported format. A json profile contributes its strings, without the bookkeeping. */
export async function readDocumentText(path: string): Promise<string> {
  const ext = extname(path).toLowerCase();
  if (ext === ".docx" || ext === ".pdf") return flatten(await readResume(path));
  assertInputSize(statSync(path).size);
  const raw = readFileSync(path, "utf8");
  return ext === ".json" ? jsonStrings(JSON.parse(raw)).join("\n") : raw;
}
