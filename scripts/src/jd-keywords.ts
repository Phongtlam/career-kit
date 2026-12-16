// Usage: jd-keywords <jd.md|jd.txt> --profile <profile.json>
// Prints { covered, missingButInProfile, missingNotInProfile }.
//   covered              JD terms already in the profile's skill keywords
//   missingButInProfile  JD terms the profile mentions (highlights, summary) but does not list as a skill: could be surfaced
//   missingNotInProfile  JD terms the profile has no evidence for: never add these; report them as honest gaps
// Exit codes: 0 ok, 2 usage, 3 runtime or I/O error.
import { readFileSync } from "node:fs";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";
import { compareJd } from "./lib/jd";
import { loadProfile } from "./lib/profile-load";

const USAGE = "usage: jd-keywords <jd.md|jd.txt> --profile <profile.json>";

export async function main(argv: string[]): Promise<number> {
  const { strings, positionals } = parseArgs(argv, { string: ["profile"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const profilePath = strings["profile"];
  if (!profilePath) throw new UsageError(USAGE);
  const jd = readFileSync(positionals[0]!, "utf8");
  console.log(JSON.stringify(compareJd(jd, loadProfile(profilePath)), null, 2));
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
