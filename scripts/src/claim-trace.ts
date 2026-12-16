// Usage: claim-trace <letter.md> --source <resume.docx|pdf|txt|md|json> [--source more...] [--answers interview.md] [--jd jd.md] [--coverage]
// Prints { ok, claims: [{ text, kind, tracedTo }], untraced, coverage? } and exits 1 when any claim has no source.
//   kind     number | proper-noun | skill
//   tracedTo resume | answers | jd | null. Metrics and skills never trace to the JD; only company and role names may.
//   --source takes a resume in any format, or the career profile.json.
//   --coverage (needs --jd) lists the JD requirement bullets and whether the letter covers them.
// Exit codes: 0 every claim traced, 1 untraced claims (read the JSON report and revise), 2 usage, 3 runtime or I/O error.
import { traceLetter } from "./lib/claim-trace-files";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";

const USAGE = "usage: claim-trace <letter.md> --source <resume> [--source more...] [--answers interview.md] [--jd jd.md] [--coverage]";

export async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv, { string: ["answers", "jd"], boolean: ["coverage"], multiple: ["source"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const sources = args.lists["source"] ?? [];
  const jd = args.strings["jd"];
  const coverage = args.flags["coverage"] === true;
  if (sources.length === 0 || (coverage && !jd)) throw new UsageError(USAGE);
  const report = await traceLetter(args.positionals[0]!, { sources, answers: args.strings["answers"], jd, coverage });
  console.log(JSON.stringify(report, null, 2));
  return report.ok ? EXIT.ok : EXIT.rejected;
}

if (isMain(import.meta.url)) await runMain(main);
