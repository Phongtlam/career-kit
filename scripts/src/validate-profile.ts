// Usage: validate-profile <profile.json>
// Prints "✔ valid" or one "pointer: message" line per problem.
// Exit codes: 0 valid, 1 invalid (the problems are listed on stderr), 2 usage, 3 unreadable file.
import { EXIT, isMain, parseArgs, runMain } from "./lib/cli";
import { loadProfile } from "./lib/profile-load";
import { validateProfile } from "./lib/profile";

export function main(argv: string[]): number {
  const { positionals } = parseArgs(argv, { positionals: { min: 1, max: 1 }, usage: "usage: validate-profile <profile.json>" });
  const file = positionals[0]!;
  const { ok, errors } = validateProfile(loadProfile(file));
  if (ok) {
    console.log("✔ valid");
    return EXIT.ok;
  }
  for (const e of errors) console.error(`✘ ${e.pointer || "(root)"}: ${e.message}`);
  console.error(`${errors.length} problem(s) in ${file}`);
  return EXIT.rejected;
}

if (isMain(import.meta.url)) await runMain(main);
