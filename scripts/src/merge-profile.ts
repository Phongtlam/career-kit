// Usage: merge-profile <base.json> <incoming.json> [--apply --out <merged.json> [--approve <approvals.json>]]
// Without --apply: prints the report { added, changed, conflicts, resolved, unmatchedApprovals, unchanged }.
// With --apply: also writes the merged profile to --out. Conflicts keep the base value unless the approvals
// file ({ "<base pointer>": "base" | "incoming" }) says otherwise.
// Exit codes: 0 ok, 1 the merged profile is invalid (problems on stderr), 2 usage, 3 runtime or I/O error.
import { readFileSync, writeFileSync } from "node:fs";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";
import { mergeProfiles, type Approvals } from "./lib/merge";
import { loadProfile } from "./lib/profile-load";
import { validateProfile } from "./lib/profile";

const USAGE = "usage: merge-profile <base.json> <incoming.json> [--apply --out <file> [--approve <approvals.json>]]";

function readApprovals(path: string | undefined): Approvals {
  if (!path) return {};
  const parsed = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  for (const [pointer, choice] of Object.entries(parsed)) {
    if (choice !== "base" && choice !== "incoming") throw new Error(`approval for ${pointer} must be "base" or "incoming"`);
  }
  return parsed as Approvals;
}

export function main(argv: string[]): number {
  const { strings, flags, positionals } = parseArgs(argv, { string: ["out", "approve"], boolean: ["apply"], positionals: { min: 2, max: 2 }, usage: USAGE });
  const [baseFile, incomingFile] = positionals as [string, string];
  const out = strings["out"];
  if (flags["apply"] && !out) throw new UsageError(USAGE);
  const { merged, report } = mergeProfiles(loadProfile(baseFile), loadProfile(incomingFile), readApprovals(strings["approve"]));
  console.log(JSON.stringify(report, null, 2));
  if (!flags["apply"]) return EXIT.ok;
  const { ok, errors } = validateProfile(merged);
  for (const e of errors) console.error(`✘ ${e.pointer || "(root)"}: ${e.message}`);
  if (!ok) return EXIT.rejected;
  writeFileSync(out!, `${JSON.stringify(merged, null, 2)}\n`);
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
