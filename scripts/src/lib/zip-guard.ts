// Guards against zip bombs and oversized inputs before any zip is inflated.
// The central directory (at the end of the file) declares every entry's sizes, so a bomb is rejected from
// those numbers alone, without decompressing a byte.
import { readFileSync, statSync } from "node:fs";
import JSZip from "jszip";

const MB = 1024 * 1024;
export const MAX_INPUT_BYTES = 15 * MB;
export const MAX_UNCOMPRESSED_BYTES = 60 * MB;
export const MAX_RATIO = 200;
/** Entries smaller than this are exempt from the ratio rule (tiny repetitive XML parts compress very well legitimately). */
const RATIO_FLOOR_BYTES = MB;
export const MAX_HEADER_FOOTER_PARTS = 20;

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const EOCD_MIN = 22;
const EOCD_SEARCH = EOCD_MIN + 0xffff;
const CENTRAL_HEADER = 46;
const ZIP64_MARKER = 0xffffffff;

function findEndOfCentralDirectory(buf: Buffer): number {
  const lowest = Math.max(0, buf.length - EOCD_SEARCH);
  for (let i = buf.length - EOCD_MIN; i >= lowest; i--) if (buf.readUInt32LE(i) === EOCD_SIGNATURE) return i;
  throw new Error("not a readable zip file (no central directory)");
}

export function assertInputSize(bytes: number): void {
  if (bytes > MAX_INPUT_BYTES) throw new Error(`input is ${(bytes / MB).toFixed(1)}MB, over the ${MAX_INPUT_BYTES / MB}MB limit`);
}

/** Throws a clear error for a non-zip, a zip over the size limits, or an entry with an extreme compression ratio. */
export function assertSafeZip(buf: Buffer): void {
  assertInputSize(buf.length);
  if (buf.length < EOCD_MIN) throw new Error("not a readable zip file");
  const eocd = findEndOfCentralDirectory(buf);
  const entries = buf.readUInt16LE(eocd + 10);
  let offset = buf.readUInt32LE(eocd + 16);
  let total = 0;
  for (let n = 0; n < entries; n++) {
    if (offset + CENTRAL_HEADER > buf.length || buf.readUInt32LE(offset) !== CENTRAL_SIGNATURE) throw new Error("corrupt zip central directory");
    const compressed = buf.readUInt32LE(offset + 20);
    const uncompressed = buf.readUInt32LE(offset + 24);
    if (compressed === ZIP64_MARKER || uncompressed === ZIP64_MARKER) throw new Error("zip64 entries are not supported (file too large)");
    if (uncompressed >= RATIO_FLOOR_BYTES && uncompressed > Math.max(compressed, 1) * MAX_RATIO) {
      throw new Error(`zip entry has a compression ratio over ${MAX_RATIO}:1 (possible zip bomb)`);
    }
    total += uncompressed;
    if (total > MAX_UNCOMPRESSED_BYTES) throw new Error(`zip would expand to over ${MAX_UNCOMPRESSED_BYTES / MB}MB uncompressed`);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    offset += CENTRAL_HEADER + nameLen + extraLen + commentLen;
  }
}

export async function loadZipSafe(buf: Buffer): Promise<JSZip> {
  assertSafeZip(buf);
  return JSZip.loadAsync(buf);
}

/** Reads a file after checking its size, then validates it as a zip. */
export function readZipFileSafe(path: string): Buffer {
  assertInputSize(statSync(path).size);
  const buf = readFileSync(path);
  assertSafeZip(buf);
  return buf;
}
