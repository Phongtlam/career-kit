// Minimal XML helpers for seo-audit: a well-formedness check (balanced, properly nested tags) and `<loc>` extraction.
// Both read the text once, left to right, jumping with indexOf; nothing is rescanned, so hostile input stays linear.
import { MAX_TAGS, decodeEntities, tagEnd } from "./seo-html";

const CDATA_OPEN = "<![CDATA[";
const CDATA_CLOSE = "]]>";
const NAME = /[A-Za-z_][\w:.-]*/y;

/** Index just past the construct that starts at `lt` when it is a comment, CDATA section, processing instruction or declaration; else -1. */
function skipNonElement(xml: string, lt: number): number {
  const closers: [string, string][] = [["<!--", "-->"], [CDATA_OPEN, CDATA_CLOSE], ["<?", "?>"], ["<!", ">"]];
  for (const [open, close] of closers) {
    if (!xml.startsWith(open, lt)) continue;
    const end = xml.indexOf(close, lt + open.length);
    return end === -1 ? xml.length : end + close.length;
  }
  return -1;
}

/** Returns a description of the first nesting problem, or undefined when the tags are balanced. */
export function xmlProblem(xml: string): string | undefined {
  const stack: string[] = [];
  let pos = 0;
  for (let tags = 0; tags < MAX_TAGS; tags += 1) {
    const lt = xml.indexOf("<", pos);
    if (lt === -1) break;
    const skipped = skipNonElement(xml, lt);
    if (skipped !== -1) {
      pos = skipped;
      continue;
    }
    const closing = xml[lt + 1] === "/";
    NAME.lastIndex = lt + (closing ? 2 : 1);
    const name = NAME.exec(xml)?.[0];
    const end = tagEnd(xml, lt);
    pos = lt + 1;
    if (!name || end === -1) continue;
    pos = end + 1;
    if (xml[end - 1] === "/" && !closing) continue;
    if (!closing) stack.push(name);
    else {
      const open = stack.pop();
      if (open !== name) return `</${name}> closes <${open ?? "nothing"}>`;
    }
  }
  return stack.length ? `<${stack[stack.length - 1]}> is never closed` : undefined;
}

const unwrapCdata = (text: string): string => (text.startsWith(CDATA_OPEN) && text.endsWith(CDATA_CLOSE) ? text.slice(CDATA_OPEN.length, -CDATA_CLOSE.length) : decodeEntities(text));

/** Text of every `<loc>` element, entities decoded and CDATA unwrapped. */
export function locs(xml: string): string[] {
  const found: string[] = [];
  const open = /<loc>/gi;
  const close = /<\/loc>/gi;
  for (let match = open.exec(xml); match && found.length < MAX_TAGS; match = open.exec(xml)) {
    close.lastIndex = open.lastIndex;
    const end = close.exec(xml);
    if (!end) break;
    const text = unwrapCdata(xml.slice(open.lastIndex, end.index).trim()).trim();
    if (text) found.push(text);
    open.lastIndex = close.lastIndex;
  }
  return found;
}
