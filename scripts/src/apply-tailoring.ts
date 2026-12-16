// Usage: apply-tailoring <profile.json> <tailoring.json> [--out dir] [--slug name]
// tailoring.json: { variant?: {workOrder, highlightOrder, skillsOrder, hide}, rewrites?: [{pointer, text}], summary?: string }
// Writes tailored[-slug].json (profile with the rewrites applied) and variant[-slug].json (for build-resume --variant)
// to --out (default ./career/out) and prints { ok, profile, variant, changes } as JSON.
// A rewrite may rephrase an existing highlight or the summary but may not add a number, name or skill
// that is not already in the profile. Violations print as { ok: false, violations } and exit 1.
// Exit codes: 0 ok, 1 rejected (read the JSON report and revise), 2 usage, 3 runtime or I/O error.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { EXIT, SLUG_PATTERN, UsageError, isMain, parseArgs, runMain } from "./lib/cli";
import { loadProfile } from "./lib/profile-load";
import { applyTailoring, type TailoringInput } from "./lib/tailoring";

const DEFAULT_OUT = join("career", "out");
const USAGE = "usage: apply-tailoring <profile.json> <tailoring.json> [--out dir] [--slug name]";

export async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv, { string: ["out", "slug"], positionals: { min: 2, max: 2 }, usage: USAGE });
  const [profilePath, tailoringPath] = args.positionals as [string, string];
  const slug = args.strings["slug"];
  if (slug !== undefined && !SLUG_PATTERN.test(slug)) throw new UsageError(USAGE);
  const profile = loadProfile(profilePath);
  const input = JSON.parse(readFileSync(tailoringPath, "utf8")) as TailoringInput;
  const result = applyTailoring(profile, input);
  if (!result.ok) {
    console.log(JSON.stringify({ ok: false, violations: result.violations }, null, 2));
    console.error(`✘ tailoring rejected: ${result.violations.length} violation(s)`);
    return EXIT.rejected;
  }
  const outDir = resolve(args.strings["out"] ?? DEFAULT_OUT);
  mkdirSync(outDir, { recursive: true });
  const suffix = slug ? `-${slug}` : "";
  const paths = { profile: join(outDir, `tailored${suffix}.json`), variant: join(outDir, `variant${suffix}.json`) };
  writeFileSync(paths.profile, `${JSON.stringify(result.profile, null, 2)}\n`);
  writeFileSync(paths.variant, `${JSON.stringify(result.variant, null, 2)}\n`);
  console.log(JSON.stringify({ ok: true, ...paths, changes: result.changes, variantParts: Object.keys(result.variant) }, null, 2));
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
