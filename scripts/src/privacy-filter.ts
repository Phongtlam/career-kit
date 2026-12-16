// Usage: privacy-filter <profile.json> --surface <resume|site|resumeJson|pdf> [--out <file>]
// Prints the filtered profile to stdout, or writes it to --out.
// Exit codes: 0 ok, 2 usage (including an unknown surface), 3 unreadable profile or unwritable output.
import { writeFileSync } from "node:fs";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";
import { SURFACES, isSurface, privacyFilter } from "./lib/privacy";
import { loadProfile } from "./lib/profile-load";

const USAGE = `usage: privacy-filter <profile.json> --surface <${SURFACES.join("|")}> [--out <file>]`;

export function main(argv: string[]): number {
  const { strings, positionals } = parseArgs(argv, { string: ["surface", "out"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const surface = strings["surface"];
  if (!surface) throw new UsageError(USAGE);
  if (!isSurface(surface)) throw new UsageError(`unknown surface "${surface}"\n${USAGE}`);
  const json = JSON.stringify(privacyFilter(loadProfile(positionals[0]!), surface), null, 2) + "\n";
  const out = strings["out"];
  if (out) writeFileSync(out, json);
  else process.stdout.write(json);
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
