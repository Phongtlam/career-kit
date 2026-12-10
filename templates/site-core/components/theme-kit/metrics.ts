// Finds the numbers in a highlight (42%, 1.2M, 820ms, $3.4M, 10+) so the theme can set them in tabular figures
// at a heavier weight. Pure text work: the profile data is never changed.
export interface TextPart {
  text: string;
  metric: boolean;
}

// A number that does not sit inside a word or identifier (p95, ES2022), with an optional unit.
const METRIC = /(?<![\w.])\$?\d+(?:,\d{3})*(?:\.\d+)?(?:%|\+|ms|[kKMBx])?(?!\w)/g;

export function splitMetrics(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let cursor = 0;
  for (const match of text.matchAll(METRIC)) {
    if (match.index > cursor) parts.push({ text: text.slice(cursor, match.index), metric: false });
    parts.push({ text: match[0], metric: true });
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), metric: false });
  return parts.length ? parts : [{ text, metric: false }];
}
