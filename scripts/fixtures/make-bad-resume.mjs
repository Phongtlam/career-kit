// Generates fixtures/bad/table-resume.docx: a deliberately ATS-hostile resume (fictional person).
// It uses a two-column table layout, a text box and contact details in the page header.
// Run with `pnpm fixtures:bad`. Output is deterministic (fixed timestamps), so reruns do not change the file.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import {
  Document, Header, Packer, Paragraph, Table, TableCell, TableRow, TextRun, Textbox, WidthType,
} from "docx";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "fixtures", "bad", "table-resume.docx");
const FIXED_DATE = new Date(Date.UTC(2000, 0, 1));
const FIXED_ISO = FIXED_DATE.toISOString().replace(/\.\d{3}Z$/, "Z");
const FONT = "Comic Sans MS";
const BODY_HALF_POINTS = 24;
const COLUMN_PERCENT = 50;

const para = (text, bold = false) =>
  new Paragraph({ children: [new TextRun({ text, bold, font: FONT, size: BODY_HALF_POINTS })] });
const cell = (children) =>
  new TableCell({ width: { size: COLUMN_PERCENT, type: WidthType.PERCENTAGE }, children });

const left = [
  para("SKILLS", true),
  para("TypeScript, React, Node.js"),
  para("EDUCATION", true),
  para("State University, B.S. Computer Science"),
];
const right = [
  para("EXPERIENCE", true),
  para("Northwind Logistics, Staff Frontend Engineer"),
  para("Mar 2022 to Present"),
  para("Responsible for the shipment tracking app."),
  para("Contoso Retail, Senior Full-Stack Engineer"),
  para("06/2019 - 02/2022"),
  para("Worked on a checkout flow."),
];

const doc = new Document({
  creator: "career-kit fixtures",
  title: "Bad resume fixture",
  sections: [{
    headers: {
      default: new Header({
        children: [para("Jane Doe | jane@example.com | (555) 010-0199", true)],
      }),
    },
    children: [
      new Paragraph({
        children: [new Textbox({ children: [para("Senior Frontend Engineer")], style: { width: "200pt", height: "30pt" } })],
      }),
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [cell(left), cell(right)] })] }),
    ],
  }],
});

const source = await JSZip.loadAsync(await Packer.toBuffer(doc));
const out = new JSZip();
for (const name of Object.keys(source.files).sort()) {
  const entry = source.files[name];
  if (entry.dir) continue;
  let data = await entry.async("uint8array");
  if (name === "docProps/core.xml") {
    const xml = Buffer.from(data).toString("utf8").replace(/(<dcterms:(?:created|modified)[^>]*>)[^<]*/g, `$1${FIXED_ISO}`);
    data = Buffer.from(xml);
  }
  if (name === "word/document.xml") {
    // The text box gets a random shape id; pin it so the output is byte-stable.
    data = Buffer.from(Buffer.from(data).toString("utf8").replace(/(<v:shape[^>]*\bid=")[^"]*"/g, '$1textbox1"'));
  }
  out.file(name, data, { date: FIXED_DATE, createFolders: false });
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, await out.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
console.log(`wrote ${OUT}`);
