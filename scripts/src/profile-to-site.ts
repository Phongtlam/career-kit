// Usage: profile-to-site <profile.json> --out <site-dir> [--url https://example.com]
// Writes <site-dir>/site.config.ts, <site-dir>/data/profile.public.json (privacy surface "site") and
// <site-dir>/data/resume.public.json (surface "resumeJson", x-careerkit removed, JSON Resume only).
// The site url comes from --url, else x-careerkit.site.url, else basics.url.
// Exit codes: 0 ok, 2 usage (including no url anywhere), 3 invalid profile or I/O error.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { EXIT, UsageError, isMain, parseArgs, runMain } from "./lib/cli";
import { loadProfile } from "./lib/profile-load";
import { validateProfile } from "./lib/profile";
import { buildSiteFiles } from "./lib/site-files";

export { DESCRIPTION_MAX, buildSiteFiles, firstSentence, type SiteFiles, type SiteOptions } from "./lib/site-files";

const USAGE = "usage: profile-to-site <profile.json> --out <site-dir> [--url https://example.com]";

export function main(argv: string[]): number {
  const { strings, positionals } = parseArgs(argv, { string: ["out", "url"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const out = strings["out"];
  if (!out) throw new UsageError(USAGE);
  const profile = loadProfile(positionals[0]!);
  const { ok, errors } = validateProfile(profile);
  if (!ok) throw new Error(`profile is invalid:\n${errors.map((e) => `  ${e.pointer || "(root)"}: ${e.message}`).join("\n")}`);
  const { files } = buildSiteFiles(profile, { url: strings["url"] });
  const written = Object.entries(files).map(([relative, contents]) => {
    const target = join(resolve(out), relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, contents);
    return target;
  });
  process.stdout.write(`${JSON.stringify({ ok: true, files: written }, null, 2)}\n`);
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
