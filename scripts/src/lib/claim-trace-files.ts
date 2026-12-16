// Path-based claim tracing: reads the letter, sources, answers and JD from disk, then delegates to the pure traceLetterText.
import { readFileSync } from "node:fs";
import { traceLetterText, type TraceReport } from "./claim-trace";
import { readDocumentText } from "./read-text";

export interface TraceOptions {
  sources: string[];
  answers?: string;
  jd?: string;
  coverage?: boolean;
}

export async function traceLetter(letterPath: string, options: TraceOptions): Promise<TraceReport> {
  const sourceTexts = await Promise.all(options.sources.map(readDocumentText));
  return traceLetterText(readFileSync(letterPath, "utf8"), {
    sourceTexts,
    answers: options.answers ? readFileSync(options.answers, "utf8") : undefined,
    jd: options.jd ? readFileSync(options.jd, "utf8") : undefined,
    coverage: options.coverage,
  });
}
