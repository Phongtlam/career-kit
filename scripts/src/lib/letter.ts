// Cover-letter markdown: a small frontmatter block (sender and recipient details) plus the letter body.
// Shared by build-letter (layout) and claim-trace (which must skip salutation, closing and address lines).

export interface LetterMeta {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  date?: string;
  recipient: string[];
}
export interface ParsedLetter {
  meta: LetterMeta;
  /** Body markdown with the frontmatter removed. */
  body: string;
}

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const KEY_LINE = /^([A-Za-z]+):\s*(.*)$/;
const LIST_ITEM = /^\s+-\s+(.*)$/;
const SCALAR_KEYS = ["name", "email", "phone", "city", "date"] as const;
const SALUTATION = /^(dear|hello|hi|greetings|to whom)\b/i;
const CLOSING = /^(sincerely|best|best regards|regards|warm regards|kind regards|warmly|respectfully|cordially|yours (?:sincerely|truly)|thank you|thanks),?$/i;
const MARKDOWN_NOISE = /\*\*|__|`|\[([^\]]*)\]\([^)]*\)/g;

const unquote = (v: string) => v.trim().replace(/^(["'])(.*)\1$/, "$2");

export function parseLetter(markdown: string): ParsedLetter {
  const match = FRONTMATTER.exec(markdown);
  const meta: LetterMeta = { recipient: [] };
  if (!match) return { meta, body: markdown.trim() };
  let listKey: string | undefined;
  for (const line of match[1]!.split(/\r?\n/)) {
    const item = LIST_ITEM.exec(line);
    if (item && listKey === "recipient") {
      meta.recipient.push(unquote(item[1]!));
      continue;
    }
    const kv = KEY_LINE.exec(line);
    if (!kv) continue;
    listKey = kv[1]!.toLowerCase();
    const key = SCALAR_KEYS.find((k) => k === listKey);
    if (key && kv[2]) meta[key] = unquote(kv[2]);
  }
  return { meta, body: markdown.slice(match[0].length).trim() };
}

/** Plain text of a markdown line: emphasis markers and link targets removed. */
export const plainText = (s: string): string => s.replace(MARKDOWN_NOISE, "$1");

/** Body paragraphs, each a list of its non-empty lines. */
export function paragraphsOf(body: string): string[][] {
  return body
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0);
}

const MAX_SALUTATION_WORDS = 8;
const MAX_SIGNATURE_WORDS = 4;
const MAX_SIGNATURE_LINES = 2;

const wordCount = (line: string) => line.split(/\s+/).filter(Boolean).length;
export const isSalutationLine = (line: string): boolean => SALUTATION.test(line) && wordCount(line) <= MAX_SALUTATION_WORDS;
export const isClosingLine = (line: string): boolean => CLOSING.test(line);
// A name or contact line under the closing: short and free of digits, so a P.S. or a claim is never swallowed.
const isSignatureLine = (line: string): boolean => wordCount(line) <= MAX_SIGNATURE_WORDS && !/\d/.test(line);

/** The sentences that make claims: the body without the salutation line, the closing line and the signature under it. */
export function claimableText(body: string): string {
  let signatureLeft = 0;
  const kept = paragraphsOf(body).map((lines) =>
    lines.filter((line) => {
      if (isSalutationLine(line)) return false;
      if (isClosingLine(line)) {
        signatureLeft = MAX_SIGNATURE_LINES;
        return false;
      }
      if (signatureLeft > 0 && isSignatureLine(line)) {
        signatureLeft--;
        return false;
      }
      signatureLeft = 0;
      return true;
    }),
  );
  return kept
    .filter((lines) => lines.length > 0)
    .map((lines) => plainText(lines.join(" ")))
    .join("\n\n");
}
