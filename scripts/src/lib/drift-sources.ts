// Loads what drift compares the profile with: a resume file (docx, pdf, txt, md), a site data file, or the live /resume.json.
import { readFileSync, statSync } from "node:fs";
import { extname } from "node:path";
import { UsageError } from "./cli";
import { parseTxt } from "./ats-text";
import { createFetcher, DEFAULT_MAX_BYTES, DEFAULT_TIMEOUT_MS } from "./http-fetch";
import { readResume } from "./read-text";
import type { ExtractedResume } from "./resume-shape";
import { assertInputSize } from "./zip-guard";

export const RESUME_EXTENSIONS = [".docx", ".pdf", ".txt", ".md"];
const RESUME_JSON_PATH = "/resume.json";
const HEADING_LINE = /^#{2,6}\s+(.*)$/;

/** Markdown from build-resume as plain lines: headings upper-cased, emphasis and link syntax removed. */
function markdownToText(source: string): string {
  return source
    .split(/\r?\n/)
    .map((line, i) => {
      const heading = HEADING_LINE.exec(line);
      const text = i === 0 ? line.replace(/^#\s+/, "") : heading ? heading[1]!.toUpperCase() : line;
      return text.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
    })
    .join("\n");
}

export async function readResumeFile(path: string): Promise<ExtractedResume> {
  if (!RESUME_EXTENSIONS.includes(extname(path).toLowerCase())) throw new UsageError(`--resume must be a ${RESUME_EXTENSIONS.join(", ")} file, got "${path}"`);
  try {
    if (extname(path).toLowerCase() === ".md") {
      assertInputSize(statSync(path).size);
      return parseTxt(markdownToText(readFileSync(path, "utf8")));
    }
    return await readResume(path);
  } catch (err) {
    throw new Error(`cannot read ${path}: ${(err as Error).message}`);
  }
}

function parseJson(text: string, what: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${what} is not valid JSON`);
  }
}

export function readJsonFile(path: string): unknown {
  let text: string;
  try {
    assertInputSize(statSync(path).size);
    text = readFileSync(path, "utf8");
  } catch (err) {
    throw new Error(`cannot read ${path}: ${(err as Error).message}`);
  }
  return parseJson(text, path);
}

export interface FetchLimits {
  timeoutMs?: number;
  maxBytes?: number;
  deadlineMs?: number;
}

/** Fetches and parses /resume.json with a timeout, a byte limit and no redirect to another origin. */
export async function fetchResumeJson(origin: string, { timeoutMs = DEFAULT_TIMEOUT_MS, maxBytes = DEFAULT_MAX_BYTES, deadlineMs }: FetchLimits = {}): Promise<unknown> {
  const res = await createFetcher(origin, { timeoutMs, maxBytes, deadlineMs })(RESUME_JSON_PATH, "application/json");
  const where = `${origin}${RESUME_JSON_PATH}`;
  if (res.error) throw new Error(`cannot fetch ${where}: ${res.error}`);
  if (res.status !== 200) throw new Error(`cannot fetch ${where}: HTTP ${res.status}`);
  if (res.truncated) throw new Error(`cannot read ${where}: response exceeds the byte limit (${maxBytes})`);
  return parseJson(res.body, where);
}
