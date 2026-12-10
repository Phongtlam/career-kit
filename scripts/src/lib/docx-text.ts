// DOCX text extraction (shared by the extract-docx and ats-check CLIs; not a CLI entry itself).
import mammoth from "mammoth";
import { assertSafeZip, readZipFileSafe } from "./zip-guard";
import { groupIntoSections, type ExtractedLink, type ExtractedResume, type RawBlock } from "./resume-shape";

const TAG = /<(\/?)([a-z][a-z0-9]*)(?:\s[^>]*)?>/gi;
const BLOCK_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6", "p", "li"]);
const LIST_TAGS = new Set(["ul", "ol"]);
// Tags that separate words even though they carry no text of their own.
const BREAKING_TAGS = /<\/?(?:br|p|div|li|ul|ol|h[1-6]|tr|td|th|table|blockquote)\b[^>]*>/gi;
const ANCHOR = /<a\s[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === "#") {
      const n = code.charAt(1).toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return String.fromCodePoint(n);
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

const stripTags = (html: string) => decode(html.replace(BREAKING_TAGS, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

function linksIn(html: string): ExtractedLink[] {
  return [...html.matchAll(ANCHOR)].map((m) => ({ text: stripTags(m[2] ?? ""), href: decode(m[1] ?? "") }));
}

interface Open {
  tag: string;
  level: number;
  raw: string;
}

/**
 * Walks mammoth's HTML tag by tag instead of matching block pairs, so a nested list item becomes its own bullet
 * (with its depth in `level`) rather than being glued to its parent.
 */
export function htmlToBlocks(html: string): RawBlock[] {
  const blocks: RawBlock[] = [];
  let depth = 0;
  let open: Open | undefined;
  let cursor = 0;
  const flush = () => {
    if (!open) return;
    const isBullet = open.tag === "li";
    blocks.push({
      text: stripTags(open.raw),
      isBullet,
      links: linksIn(open.raw),
      styledHeading: open.tag.startsWith("h"),
      ...(isBullet ? { level: open.level } : {}),
    });
    open = undefined;
  };
  const take = (to: number) => {
    if (open) open.raw += html.slice(cursor, to);
  };
  for (const m of html.matchAll(TAG)) {
    take(m.index!);
    cursor = m.index! + m[0].length;
    const tag = m[2]!.toLowerCase();
    const closing = m[1] === "/";
    if (LIST_TAGS.has(tag)) {
      flush();
      depth += closing ? -1 : 1;
    } else if (BLOCK_TAGS.has(tag)) {
      flush();
      if (!closing) open = { tag, level: Math.max(0, depth - 1), raw: "" };
    } else if (open) {
      open.raw += m[0];
    }
  }
  take(html.length);
  flush();
  return blocks;
}

export async function extractDocx(path: string): Promise<ExtractedResume> {
  const { value } = await mammoth.convertToHtml({ buffer: readZipFileSafe(path) });
  return groupIntoSections(htmlToBlocks(value));
}

export async function extractDocxBuffer(buffer: Buffer): Promise<ExtractedResume> {
  assertSafeZip(buffer);
  const { value } = await mammoth.convertToHtml({ buffer });
  return groupIntoSections(htmlToBlocks(value));
}
