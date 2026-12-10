// HTML twin of the docx: same content, print CSS that reproduces the preset (page, fonts, sizes, margins).
import { PAGE_SIZES_IN, type Preset } from "./preset";
import type { Block, ResumeModel, Run } from "./resume-model";

const LINE_GAP_PT = 2;
const SECTION_GAP_PT = 6;
const HANGING_IN = 0.17;
const SERIF_FONTS = ["Georgia"];
const FALLBACKS: Record<string, string> = {
  Calibri: "Calibri, Carlito, 'Liberation Sans', Arial, sans-serif",
  Arial: "Arial, Helvetica, 'Liberation Sans', sans-serif",
  Helvetica: "Helvetica, Arial, 'Liberation Sans', sans-serif",
  Georgia: "Georgia, 'Times New Roman', serif",
};

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function runHtml(r: Run): string {
  const text = escapeHtml(r.text);
  const inner = r.bold ? `<strong>${text}</strong>` : text;
  return r.href ? `<a href="${escapeHtml(r.href)}">${inner}</a>` : inner;
}
const runsHtml = (runs: Run[]) => runs.map(runHtml).join("");

function css(p: Preset): string {
  const m = p.marginsIn;
  const page = p.page === "a4" ? "A4" : "letter";
  const heading = [
    `font-size:${p.sizes.heading}pt`, "font-weight:bold", `margin:${SECTION_GAP_PT}pt 0 ${p.spacing.afterHeadingPt}pt`,
    p.heading.caps ? "text-transform:uppercase" : "",
    p.heading.color ? `color:#${p.heading.color}` : "",
    p.heading.rule ? `border-bottom:0.75pt solid ${p.heading.color ? `#${p.heading.color}` : "#000"};padding-bottom:1pt` : "",
  ].filter(Boolean).join(";");
  return `
@page { size: ${page}; margin: ${m.top}in ${m.right}in ${m.bottom}in ${m.left}in; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: ${FALLBACKS[p.font] ?? p.font}; font-size: ${p.sizes.body}pt; line-height: 1.2; color: #000; }
@media screen { body { max-width: ${PAGE_SIZES_IN[p.page].width - m.left - m.right}in; margin: ${m.top}in auto; } }
h1 { font-size: ${p.sizes.name}pt; margin: 0 0 ${LINE_GAP_PT}pt; line-height: 1.1; }
h2 { ${heading}; break-after: avoid; }
p { margin: 0 0 ${LINE_GAP_PT}pt; }
p.title { font-size: ${p.sizes.label}pt; }
a { color: #0563C1; text-decoration: underline; }
.role { display: flex; justify-content: space-between; gap: 12pt; margin: ${p.spacing.betweenRolesPt}pt 0 ${LINE_GAP_PT}pt; break-after: avoid; }
.dates { white-space: nowrap; }
ul { margin: 0 0 ${LINE_GAP_PT}pt; padding-left: ${p.spacing.bulletIndentIn + HANGING_IN}in; }
li { margin: 0 0 ${LINE_GAP_PT}pt; padding-left: 0; }
`.trim();
}

function blocksHtml(blocks: Block[]): string {
  const out: string[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) out.push(`<ul>\n${items.join("\n")}\n</ul>`);
    items = [];
  };
  for (const b of blocks) {
    if (b.kind === "bullet") {
      items.push(`<li>${runsHtml(b.runs)}</li>`);
      continue;
    }
    flush();
    out.push(b.kind === "role"
      ? `<div class="role"><span>${runsHtml(b.runs)}</span>${b.dates ? `<span class="dates">${escapeHtml(b.dates)}</span>` : ""}</div>`
      : `<p>${runsHtml(b.runs)}</p>`);
  }
  flush();
  return out.join("\n");
}

export function renderHtml(model: ResumeModel, preset: Preset): string {
  const links = model.links.map((l) => runHtml({ text: l.text, href: l.href })).join(" | ");
  const header = [
    `<h1>${escapeHtml(model.name)}</h1>`,
    model.title ? `<p class="title">${escapeHtml(model.title)}</p>` : "",
    model.contact.length ? `<p class="contact">${escapeHtml(model.contact.join(" | "))}</p>` : "",
    links ? `<p class="links">${links}</p>` : "",
  ].filter(Boolean).join("\n");
  const sections = model.sections.map((s) => `<section>\n<h2>${escapeHtml(s.heading)}</h2>\n${blocksHtml(s.blocks)}\n</section>`);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="career-kit-surface" content="pdf">
<title>${escapeHtml(model.name)} resume</title>
<style>
${css(preset)}
</style>
</head>
<body>
<header>
${header}
</header>
<main>
${sections.join("\n")}
</main>
</body>
</html>
`;
}
