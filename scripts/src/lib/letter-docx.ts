// Business-letter DOCX writer: one section, one column, Calibri 11, 1 inch margins; no tables, text boxes,
// images, headers or footers (the same ATS rules as the resume). Deterministic through normalizeZip.
import { Document, Packer, Paragraph, TextRun } from "docx";
import { paragraphsOf, plainText } from "./letter";
import { normalizeZip } from "./docx-util";

const FONT = "Calibri";
const BODY_PT = 11;
const MARGIN_TWIPS = 1440;
const PAGE_WIDTH_TWIPS = 12240;
const PAGE_HEIGHT_TWIPS = 15840;
const TWIPS_PER_PT = 20;
const HALF_POINTS_PER_PT = 2;
const BLOCK_GAP_PT = 12;
const LINE_GAP_PT = 0;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface LetterModel {
  title: string;
  sender: string[];
  date: string;
  recipient: string[];
  /** Body paragraphs, each a list of lines (a signature block is several lines). */
  body: string[][];
}

/** "2026-12-08" becomes "December 8, 2026". Throws on anything else. */
export function formatLetterDate(iso: string): string {
  const m = ISO_DATE.exec(iso);
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  if (!m || !month) throw new Error(`date must be YYYY-MM-DD, got "${iso}"`);
  return `${month} ${Number(m[3])}, ${m[1]}`;
}

const pt = (n: number) => n * TWIPS_PER_PT;

function lines(texts: string[], gapAfterPt: number): Paragraph[] {
  return texts.map(
    (text, i) =>
      new Paragraph({
        children: [new TextRun({ text, font: FONT, size: BODY_PT * HALF_POINTS_PER_PT })],
        spacing: { before: 0, after: pt(i === texts.length - 1 ? gapAfterPt : LINE_GAP_PT) },
      }),
  );
}

export function modelFromBody(body: string): string[][] {
  return paragraphsOf(body).map((p) => p.map(plainText));
}

export async function renderLetterDocx(model: LetterModel): Promise<Uint8Array> {
  const doc = new Document({
    creator: "career-kit",
    lastModifiedBy: "career-kit",
    title: model.title,
    styles: { default: { document: { run: { font: FONT, size: BODY_PT * HALF_POINTS_PER_PT } } } },
    sections: [{
      properties: {
        page: {
          size: { width: PAGE_WIDTH_TWIPS, height: PAGE_HEIGHT_TWIPS },
          margin: { top: MARGIN_TWIPS, bottom: MARGIN_TWIPS, left: MARGIN_TWIPS, right: MARGIN_TWIPS, header: 0, footer: 0 },
        },
      },
      children: [
        ...(model.sender.length ? lines(model.sender, BLOCK_GAP_PT) : []),
        ...lines([model.date], BLOCK_GAP_PT),
        ...(model.recipient.length ? lines(model.recipient, BLOCK_GAP_PT) : []),
        ...model.body.flatMap((p) => lines(p, BLOCK_GAP_PT)),
      ],
    }],
  });
  return normalizeZip(await Packer.toArrayBuffer(doc));
}
