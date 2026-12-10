// Usage: extract-docx <resume.docx>
// Prints ordered JSON: { preamble: [...], sections: [{ heading, paragraphs: [{ text, isBullet, links }] }] }
// Exit codes: 0 ok, 2 usage, 3 unreadable file.
import { EXIT, isMain, parseArgs, runMain } from "./lib/cli";
import { extractDocx } from "./lib/docx-text";

export { extractDocx, htmlToBlocks } from "./lib/docx-text";

const USAGE = "usage: extract-docx <resume.docx>";

export async function main(argv: string[]): Promise<number> {
  const { positionals } = parseArgs(argv, { positionals: { min: 1, max: 1 }, usage: USAGE });
  const path = positionals[0]!;
  try {
    console.log(JSON.stringify(await extractDocx(path), null, 2));
  } catch (err) {
    throw new Error(`cannot read ${path}: ${(err as Error).message}`);
  }
  return EXIT.ok;
}

if (isMain(import.meta.url)) await runMain(main);
