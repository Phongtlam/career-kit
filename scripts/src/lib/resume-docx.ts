// DOCX writer. ATS-safe by construction: one section, one column, no tables, text boxes, images,
// header or footer. Dates use a right tab stop; bullets are a real numbered list.
import {
  AlignmentType, BorderStyle, Document, ExternalHyperlink, LevelFormat, Packer, Paragraph, TabStopType, TextRun,
  type ParagraphChild,
} from "docx";
import { normalizeZip } from "./docx-util";
import { PAGE_SIZES_IN, textWidthIn, type Preset } from "./preset";
import type { Block, ResumeModel, Run } from "./resume-model";

const TWIPS_PER_INCH = 1440;
const TWIPS_PER_PT = 20;
const HALF_POINTS_PER_PT = 2;
const LINE_GAP_PT = 2;
const SECTION_GAP_PT = 6;
const HANGING_IN = 0.17;
const RULE_SIZE = 6; // eighths of a point
const LINK_COLOR = "0563C1";
const BULLET_REF = "bullets";
const inch = (n: number) => Math.round(n * TWIPS_PER_INCH);
const pt = (n: number) => Math.round(n * TWIPS_PER_PT);
const size = (n: number) => Math.round(n * HALF_POINTS_PER_PT);

function runsOf(runs: Run[], p: Preset, sizePt: number, extra: { bold?: boolean } = {}): ParagraphChild[] {
  return runs.map((r) => {
    const base = { text: r.text, font: p.font, size: size(sizePt), bold: r.bold || extra.bold };
    if (!r.href) return new TextRun(base);
    return new ExternalHyperlink({
      link: r.href,
      children: [new TextRun({ ...base, color: LINK_COLOR, underline: {} })],
    });
  });
}

function line(children: ParagraphChild[], after = LINE_GAP_PT, extra: ConstructorParameters<typeof Paragraph>[0] = {}) {
  return new Paragraph({ children, spacing: { before: 0, after: pt(after) }, ...(extra as object) });
}

function headerParagraphs(model: ResumeModel, p: Preset): Paragraph[] {
  const links = model.links.flatMap((l, i): ParagraphChild[] => [
    ...(i > 0 ? [new TextRun({ text: " | ", font: p.font, size: size(p.sizes.body) })] : []),
    ...runsOf([{ text: l.text, href: l.href }], p, p.sizes.body),
  ]);
  return [
    line(runsOf([{ text: model.name, bold: true }], p, p.sizes.name)),
    ...(model.title ? [line(runsOf([{ text: model.title }], p, p.sizes.label))] : []),
    ...(model.contact.length ? [line(runsOf([{ text: model.contact.join(" | ") }], p, p.sizes.body))] : []),
    ...(links.length ? [line(links)] : []),
  ];
}

function headingParagraph(title: string, p: Preset): Paragraph {
  const color = p.heading.color;
  return new Paragraph({
    children: [new TextRun({ text: title, font: p.font, size: size(p.sizes.heading), bold: true, allCaps: p.heading.caps, color })],
    spacing: { before: pt(SECTION_GAP_PT), after: pt(p.spacing.afterHeadingPt) },
    keepNext: true,
    border: p.heading.rule ? { bottom: { style: BorderStyle.SINGLE, size: RULE_SIZE, space: 1, color: color ?? "000000" } } : undefined,
  });
}

function blockParagraph(block: Block, p: Preset, width: number): Paragraph {
  const children = runsOf(block.runs, p, p.sizes.body);
  if (block.kind === "bullet") {
    return line(children, LINE_GAP_PT, { numbering: { reference: BULLET_REF, level: 0 } });
  }
  if (block.kind === "role") {
    const dates = block.dates ? [new TextRun({ text: `\t${block.dates}`, font: p.font, size: size(p.sizes.body) })] : [];
    return new Paragraph({
      children: [...children, ...dates],
      tabStops: [{ type: TabStopType.RIGHT, position: width }],
      spacing: { before: pt(p.spacing.betweenRolesPt), after: pt(LINE_GAP_PT) },
      keepNext: true,
    });
  }
  return line(children);
}

function buildDocument(model: ResumeModel, p: Preset): Document {
  const page = PAGE_SIZES_IN[p.page];
  const width = inch(textWidthIn(p));
  const m = p.marginsIn;
  const indent = { left: inch(p.spacing.bulletIndentIn + HANGING_IN), hanging: inch(HANGING_IN) };
  return new Document({
    creator: "career-kit",
    lastModifiedBy: "career-kit",
    title: `${model.name} resume`,
    styles: { default: { document: { run: { font: p.font, size: size(p.sizes.body) } } } },
    numbering: {
      config: [{
        reference: BULLET_REF,
        levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent } } }],
      }],
    },
    sections: [{
      properties: {
        page: {
          size: { width: inch(page.width), height: inch(page.height) },
          margin: { top: inch(m.top), bottom: inch(m.bottom), left: inch(m.left), right: inch(m.right), header: 0, footer: 0 },
        },
      },
      children: [
        ...headerParagraphs(model, p),
        ...model.sections.flatMap((s) => [headingParagraph(s.heading, p), ...s.blocks.map((b) => blockParagraph(b, p, width))]),
      ],
    }],
  });
}

export async function renderDocx(model: ResumeModel, preset: Preset): Promise<Uint8Array> {
  return normalizeZip(await Packer.toArrayBuffer(buildDocument(model, preset)));
}
