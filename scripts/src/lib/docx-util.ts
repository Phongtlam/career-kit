// Helpers shared by the resume and cover-letter DOCX writers: byte-for-byte reproducible zips.
// Browser-safe: works on Uint8Array (a Node Buffer is one) and uses no Buffer API.
import JSZip from "jszip";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Fixed timestamp so identical input gives identical bytes. */
export const FIXED_DATE = new Date(Date.UTC(2000, 0, 1));
const FIXED_ISO = FIXED_DATE.toISOString().replace(/\.\d{3}Z$/, "Z");

const DOCUMENT_PART = "word/document.xml";
const RELS_PART = "word/_rels/document.xml.rels";

/** docx names hyperlink relationships with random ids; renumber them in order of appearance. */
function stableLinkIds(documentXml: string): Map<string, string> {
  const ids = new Map<string, string>();
  for (const [, id] of documentXml.matchAll(/r:id="(rId[^"]*)"/g)) {
    if (!/^rId\d+$/.test(id!) && !ids.has(id!)) ids.set(id!, `rIdLink${ids.size + 1}`);
  }
  return ids;
}
const renameIds = (xml: string, ids: Map<string, string>) =>
  [...ids].reduce((acc, [from, to]) => acc.split(`"${from}"`).join(`"${to}"`), xml);

/** Rewrites the zip with fixed entry dates, core-property timestamps and stable relationship ids. */
export async function normalizeZip(buffer: Uint8Array | ArrayBuffer): Promise<Uint8Array> {
  const source = await JSZip.loadAsync(buffer);
  const ids = stableLinkIds(await source.file(DOCUMENT_PART)!.async("string"));
  const out = new JSZip();
  for (const name of Object.keys(source.files).sort()) {
    const entry = source.files[name]!;
    if (entry.dir) continue;
    let data: string | Uint8Array = await entry.async("uint8array");
    if (name === "docProps/core.xml") {
      const xml = await entry.async("string");
      data = encoder.encode(xml.replace(/(<dcterms:(?:created|modified)[^>]*>)[^<]*/g, `$1${FIXED_ISO}`));
    }
    if (name === DOCUMENT_PART || name === RELS_PART) data = encoder.encode(renameIds(decoder.decode(data as Uint8Array), ids));
    out.file(name, data, { date: FIXED_DATE, createFolders: false });
  }
  return out.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } });
}
