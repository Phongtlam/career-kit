// A small unified diff for scaffold-site --update --dry-run: line based, longest-common-subsequence, three lines of context.
const CONTEXT = 3;
/** Above this many lines on either side the diff is not computed line by line (the whole file is shown as replaced). */
const MAX_LINES = 4000;

type Op = { kind: " " | "-" | "+"; line: string };

const splitLines = (text: string): string[] => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));

function operations(a: string[], b: string[]): Op[] {
  if (a.length > MAX_LINES || b.length > MAX_LINES) return [...a.map((line): Op => ({ kind: "-", line })), ...b.map((line): Op => ({ kind: "+", line }))];
  const lcs = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) lcs[i]![j] = a[i] === b[j] ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
  }
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) ops.push({ kind: " ", line: a[i++]! }), j++;
    else if (j < b.length && (i === a.length || lcs[i]![j + 1]! >= lcs[i + 1]![j]!)) ops.push({ kind: "+", line: b[j++]! });
    else ops.push({ kind: "-", line: a[i++]! });
  }
  return ops;
}

/** Index ranges [from, to) of the operations to show: every change with CONTEXT lines around it, overlapping ranges merged. */
function hunkRanges(ops: Op[]): [number, number][] {
  const ranges: [number, number][] = [];
  ops.forEach((op, index) => {
    if (op.kind === " ") return;
    const from = Math.max(0, index - CONTEXT);
    const to = Math.min(ops.length, index + CONTEXT + 1);
    const last = ranges.at(-1);
    if (last && from <= last[1]) last[1] = to;
    else ranges.push([from, to]);
  });
  return ranges;
}

/** A unified diff of `before` to `after` for `name`, or an empty string when they are equal. */
export function unifiedDiff(name: string, before: string, after: string): string {
  if (before === after) return "";
  const ops = operations(splitLines(before), splitLines(after));
  const lines = [`--- a/${name}`, `+++ b/${name}`];
  for (const [from, to] of hunkRanges(ops)) {
    const slice = ops.slice(from, to);
    const oldStart = ops.slice(0, from).filter((o) => o.kind !== "+").length + 1;
    const newStart = ops.slice(0, from).filter((o) => o.kind !== "-").length + 1;
    const oldCount = slice.filter((o) => o.kind !== "+").length;
    const newCount = slice.filter((o) => o.kind !== "-").length;
    lines.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`, ...slice.map((o) => `${o.kind}${o.line}`));
  }
  return `${lines.join("\n")}\n`;
}
