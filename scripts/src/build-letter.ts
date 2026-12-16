// Usage: build-letter <letter.md> [--from-profile profile.json] [--out dir] [--date YYYY-MM-DD]
// Turns a cover-letter markdown file into a DOCX business letter named after the markdown file
// (next to it, or in --out). The sender block comes from the profile (privacy surface "resume") when given,
// otherwise from the frontmatter (name, email, phone, city). Same input gives the same bytes.
// Exit codes: 0 ok, 2 usage, 3 runtime or I/O error.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { EXIT, isMain, parseArgs, runMain, today } from "./lib/cli";
import { formatLetterDate, modelFromBody, renderLetterDocx, type LetterModel } from "./lib/letter-docx";
import { parseLetter, type LetterMeta } from "./lib/letter";
import { privacyFilter } from "./lib/privacy";
import { loadProfile } from "./lib/profile-load";

const USAGE = "usage: build-letter <letter.md> [--from-profile profile.json] [--out dir] [--date YYYY-MM-DD]";

export interface LetterOptions {
  letterPath: string;
  profilePath?: string;
  outDir?: string;
  date?: string;
}

function senderFromProfile(path: string): Partial<LetterMeta> {
  const { basics } = privacyFilter(loadProfile(path), "resume");
  const city = [basics.location?.city, basics.location?.region].filter(Boolean).join(", ");
  return { name: basics.name, email: basics.email, phone: basics.phone, city: city || undefined };
}

const senderLines = (m: Partial<LetterMeta>): string[] => [m.name, m.city, m.phone, m.email].filter((v): v is string => Boolean(v));

export async function buildLetter(opts: LetterOptions): Promise<string> {
  const { meta, body } = parseLetter(readFileSync(opts.letterPath, "utf8"));
  const sender = opts.profilePath ? senderFromProfile(opts.profilePath) : meta;
  const model: LetterModel = {
    title: `${sender.name ?? "Cover"} cover letter`,
    sender: senderLines(sender),
    date: formatLetterDate(opts.date ?? meta.date ?? today()),
    recipient: meta.recipient,
    body: modelFromBody(body),
  };
  const outDir = resolve(opts.outDir ?? dirname(opts.letterPath));
  mkdirSync(outDir, { recursive: true });
  const out = join(outDir, `${basename(opts.letterPath).replace(/\.[^.]+$/, "")}.docx`);
  writeFileSync(out, await renderLetterDocx(model));
  return out;
}

export async function main(argv: string[]): Promise<number> {
  const { strings, positionals } = parseArgs(argv, { string: ["from-profile", "out", "date"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const docx = await buildLetter({ letterPath: positionals[0]!, profilePath: strings["from-profile"], outDir: strings["out"], date: strings["date"] });
  console.log(JSON.stringify({ docx }));
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
