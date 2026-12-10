// Plain-text (ATS paste) and markdown writers.
import type { ResumeModel } from "./resume-model";
import { blockText } from "./resume-model";

const FIELD_SEPARATOR = " | ";

export function renderTxt(model: ResumeModel): string {
  const lines = [model.name.toUpperCase()];
  if (model.title) lines.push(model.title);
  if (model.contact.length) lines.push(model.contact.join(FIELD_SEPARATOR));
  if (model.links.length) lines.push(model.links.map((l) => l.text).join(FIELD_SEPARATOR));
  for (const section of model.sections) {
    lines.push("", section.heading.toUpperCase());
    for (const b of section.blocks) {
      const text = blockText(b);
      if (b.kind === "bullet") lines.push(`- ${text}`);
      else lines.push(b.dates ? `${text}${FIELD_SEPARATOR}${b.dates}` : text);
    }
  }
  return `${lines.join("\n")}\n`;
}

export function renderMd(model: ResumeModel): string {
  const lines = [`# ${model.name}`];
  if (model.title) lines.push("", model.title);
  if (model.contact.length) lines.push("", model.contact.join(FIELD_SEPARATOR));
  if (model.links.length) lines.push("", model.links.map((l) => `[${l.text}](${l.href})`).join(FIELD_SEPARATOR));
  for (const section of model.sections) {
    lines.push("", `## ${section.heading}`, "");
    for (const b of section.blocks) {
      const text = blockText(b);
      if (b.kind === "bullet") lines.push(`- ${text}`);
      else if (b.kind === "role") lines.push("", `**${text}**${b.dates ? ` — ${b.dates}` : ""}`, "");
      else lines.push(text, "");
    }
  }
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}
