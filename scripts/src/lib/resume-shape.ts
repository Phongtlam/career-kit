// Shared output shape for the docx and pdf extractors, plus heading/bullet detection.

export interface ExtractedLink {
  text: string;
  href: string;
}
export interface ExtractedParagraph {
  text: string;
  isBullet: boolean;
  links: ExtractedLink[];
  /** Nesting depth of a list item (0 for a top-level bullet); absent for other paragraphs. */
  level?: number;
}
export interface ExtractedSection {
  heading: string;
  paragraphs: ExtractedParagraph[];
}
export interface ExtractedResume {
  preamble: ExtractedParagraph[];
  sections: ExtractedSection[];
}

/** A block read from a source file before it is assigned to a section. */
export interface RawBlock extends ExtractedParagraph {
  /** True when the source marks this block as a heading (for example an HTML h1-h6). */
  styledHeading?: boolean;
}

const MAX_HEADING_LENGTH = 40;
const BULLET_MARKER = /^[•▪▫◦‣∙·*-]\s+/;
// Word's allCaps formatting leaves the stored text in mixed case, so common names count too.
const KNOWN_HEADINGS = new Set([
  "summary", "profile", "objective", "experience", "work experience", "professional experience",
  "employment", "skills", "technical skills", "education", "projects", "certifications",
  "certificates", "awards", "publications", "writing", "languages", "interests", "references",
]);

export function isHeadingText(text: string): boolean {
  const t = text.trim();
  if (t === "" || t.length > MAX_HEADING_LENGTH || BULLET_MARKER.test(t)) return false;
  if (KNOWN_HEADINGS.has(t.toLowerCase())) return true;
  const hasLetters = /[A-Za-z]/.test(t);
  return hasLetters && t === t.toUpperCase() && !/[.!?]$/.test(t);
}

/** Strips a leading bullet glyph; reports whether one was present. */
export function splitBulletMarker(line: string): { text: string; isBullet: boolean } {
  const match = BULLET_MARKER.exec(line);
  return match ? { text: line.slice(match[0].length).trim(), isBullet: true } : { text: line.trim(), isBullet: false };
}

/** Groups blocks in reading order into a preamble and headed sections. */
export function groupIntoSections(blocks: RawBlock[]): ExtractedResume {
  const result: ExtractedResume = { preamble: [], sections: [] };
  for (const { styledHeading, ...paragraph } of blocks) {
    if (paragraph.text === "") continue;
    const heading = !paragraph.isBullet && (styledHeading || isHeadingText(paragraph.text));
    if (heading) {
      result.sections.push({ heading: paragraph.text, paragraphs: [] });
      continue;
    }
    const target = result.sections.at(-1)?.paragraphs ?? result.preamble;
    target.push(paragraph);
  }
  return result;
}
