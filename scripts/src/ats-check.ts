// Usage: ats-check <resume.docx|resume.pdf|resume.txt>
// Prints { score, findings: [{ id, severity, message, fix }], stats } as JSON. Exits 0 whatever the score:
// the caller decides what to do with it. Exit codes: 2 usage error, 3 unreadable file.
import { checkFile, supportedFormat } from "./lib/ats";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";

const USAGE = "usage: ats-check <resume.docx|resume.pdf|resume.txt>";

export async function main(argv: string[]): Promise<number> {
  const { positionals } = parseArgs(argv, { positionals: { min: 1, max: 1 }, usage: USAGE });
  const path = positionals[0]!;
  if (!supportedFormat(path)) throw new UsageError(USAGE);
  try {
    console.log(JSON.stringify(await checkFile(path), null, 2));
  } catch (err) {
    throw new Error(`cannot check ${path}: ${(err as Error).message}`);
  }
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
