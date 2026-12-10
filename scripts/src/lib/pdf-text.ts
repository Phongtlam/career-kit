// PDF text extraction (shared by the extract-pdf and ats-check CLIs; not a CLI entry itself).
import { readFileSync } from "node:fs";
import "./promise-polyfill"; // must load before pdfjs (Node 20 support)
// The worker is imported statically so the bundle needs no separate worker file (pdfjs uses it in-thread).
import * as pdfWorker from "pdfjs-dist/legacy/build/pdf.worker.mjs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  groupIntoSections, splitBulletMarker, type ExtractedLink, type ExtractedResume, type RawBlock,
} from "./resume-shape";

(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = { WorkerMessageHandler: pdfWorker.WorkerMessageHandler };

const LINE_TOLERANCE = 3; // points: items whose baselines differ by less share a line
const WORD_GAP = 1; // points: a gap wider than this between items gets a space

interface Item {
  str: string;
  x: number;
  y: number;
  width: number;
}
interface LinkBox {
  href: string;
  rect: [number, number, number, number];
}
interface Line {
  y: number;
  items: Item[];
}

function toItems(content: { items: unknown[] }): Item[] {
  return (content.items as { str?: string; transform: number[]; width: number }[])
    .filter((i) => typeof i.str === "string" && i.str.trim() !== "")
    .map((i) => ({ str: i.str as string, x: i.transform[4] ?? 0, y: i.transform[5] ?? 0, width: i.width }));
}

function groupLines(items: Item[]): Line[] {
  const lines: Line[] = [];
  for (const item of [...items].sort((a, b) => b.y - a.y)) {
    const line = lines.find((l) => Math.abs(l.y - item.y) < LINE_TOLERANCE);
    if (line) line.items.push(item);
    else lines.push({ y: item.y, items: [item] });
  }
  return lines.sort((a, b) => b.y - a.y);
}

function lineText(line: Line): string {
  const sorted = [...line.items].sort((a, b) => a.x - b.x);
  return sorted
    .reduce((acc, item, i) => {
      const prev = sorted[i - 1];
      const gap = prev ? item.x - (prev.x + prev.width) : 0;
      return acc + (gap > WORD_GAP && !acc.endsWith(" ") && !item.str.startsWith(" ") ? " " : "") + item.str;
    }, "")
    .replace(/\s+/g, " ")
    .trim();
}

function linksOnLine(line: Line, boxes: LinkBox[]): ExtractedLink[] {
  return boxes.flatMap(({ href, rect }) => {
    const [x1, y1, x2, y2] = rect;
    const hit = line.items.filter((i) => i.y >= y1 - LINE_TOLERANCE && i.y <= y2 && i.x + i.width > x1 && i.x < x2);
    return hit.length ? [{ text: lineText({ y: line.y, items: hit }), href }] : [];
  });
}

function linkBoxes(annotations: { subtype?: string; url?: string; rect?: number[] }[]): LinkBox[] {
  return annotations.flatMap((a) =>
    a.subtype === "Link" && a.url && a.rect?.length === 4 ? [{ href: a.url, rect: a.rect as LinkBox["rect"] }] : [],
  );
}

/** A resume is a few pages; anything past this is not read. */
export const MAX_PDF_PAGES = 50;

export async function extractPdf(path: string): Promise<ExtractedResume> {
  return extractPdfBuffer(readFileSync(path));
}

export async function extractPdfBuffer(buffer: Buffer): Promise<ExtractedResume> {
  const task = getDocument({ data: new Uint8Array(buffer), useSystemFonts: true, verbosity: 0 });
  const doc = await task.promise;
  const blocks: RawBlock[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, MAX_PDF_PAGES); n++) {
    const page = await doc.getPage(n);
    const boxes = linkBoxes(await page.getAnnotations());
    for (const line of groupLines(toItems(await page.getTextContent()))) {
      const { text, isBullet } = splitBulletMarker(lineText(line));
      blocks.push({ text, isBullet, links: linksOnLine(line, boxes) });
    }
  }
  await task.destroy();
  return groupIntoSections(blocks);
}
