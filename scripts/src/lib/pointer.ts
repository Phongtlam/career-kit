// JSON pointer helpers (RFC 6901) shared by the profile, merge, tailoring and resume modules.

const escapeSegment = (s: string) => s.replace(/~/g, "~0").replace(/\//g, "~1");
const unescapeSegment = (s: string) => s.replace(/~1/g, "/").replace(/~0/g, "~");

export function toPointer(segments: readonly string[]): string {
  return segments.map((s) => `/${escapeSegment(s)}`).join("");
}

export function parsePointer(pointer: string): string[] {
  return pointer === "" ? [] : pointer.slice(1).split("/").map(unescapeSegment);
}

export function resolvePointer(root: unknown, pointer: string): unknown {
  let node: unknown = root;
  for (const seg of parsePointer(pointer)) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[seg];
  }
  return node;
}

/** True when `pointer` equals a source key or sits beneath one (segment-aligned). */
export function isCovered(pointer: string, sources: Record<string, unknown>): boolean {
  return Object.keys(sources).some((key) => pointer === key || pointer.startsWith(`${key}/`));
}
