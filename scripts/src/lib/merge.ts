// Deterministic merge of an incoming (draft) profile into a base profile.
// Base facts are never edited: new facts are added, differing values become conflicts
// that keep the base value unless the user approved the incoming one.
import { isDeepStrictEqual } from "node:util";
import { toPointer } from "./pointer";
import type { CareerProfile, SourceRef } from "./profile";

export type Choice = "base" | "incoming";
export type Approvals = Record<string, Choice>;
export interface AddedItem {
  /** Pointer into the merged profile. */
  pointer: string;
  value: unknown;
}
export interface ChangedItem {
  /** Pointer into the BASE profile (also the key used in an approvals file). */
  pointer: string;
  base: unknown;
  incoming: unknown;
}
export interface MergeReport {
  added: AddedItem[];
  /** Every differing scalar on a matched entry. */
  changed: ChangedItem[];
  /** The changed values that still need approval (kept as base in the merged profile). */
  conflicts: ChangedItem[];
  resolved: { pointer: string; choice: Choice }[];
  unmatchedApprovals: string[];
  unchanged: number;
}
export interface MergeResult {
  merged: CareerProfile;
  report: MergeReport;
}

type Sources = Record<string, SourceRef>;
type Obj = Record<string, unknown>;
interface Paths {
  base: string[];
  inc: string[];
  out: string[];
}
interface Item {
  value: unknown;
  baseIdx?: number;
  /** Every incoming entry with this identity, merged one after the other. */
  incIdxs: number[];
}
interface Ctx {
  baseSources: Sources;
  incSources: Sources;
  newSources: Sources;
  approvals: Approvals;
  report: MergeReport;
  workItems?: Item[];
}

const EXT = "x-careerkit";
const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isScalar = (v: unknown) => ["string", "number", "boolean"].includes(typeof v);
const field = (v: unknown, k: string) => (isObj(v) && typeof v[k] === "string" ? (v[k] as string) : "");

/** "2019-06-15", "2019-06" and "2019-6-1" all give "2019-06"; a bare year stays a year. */
function startMonth(date: string): string {
  const m = /^(\d{4})-(\d{1,2})/.exec(date.trim());
  return m ? `${m[1]}-${m[2]!.padStart(2, "0")}` : normalize(date);
}

const keyOfFields = (...fields: string[]) => (e: unknown) => fields.map((f) => normalize(field(e, f))).join("|");

// Identity of an entry in each keyed list, as a normalized string. A work entry is the same role when company and
// start month match; a differing position is then a conflict to approve, not a second role.
const KEYED: Record<string, (e: unknown) => string> = {
  work: (e) => `${normalize(field(e, "name"))}|${startMonth(field(e, "startDate"))}`,
  education: keyOfFields("institution", "area"),
  skills: keyOfFields("name"),
  projects: keyOfFields("name"),
  certificates: keyOfFields("name", "issuer"),
  awards: keyOfFields("title"),
  publications: keyOfFields("name"),
  languages: keyOfFields("language"),
  interests: keyOfFields("name"),
  references: keyOfFields("name"),
  volunteer: keyOfFields("organization", "position"),
  "basics/profiles": keyOfFields("network"),
  [`${EXT}/writing`]: keyOfFields("url"),
};

// ---- Sources ----

const startsWithSegments = (segs: string[], prefix: string[]) => prefix.every((s, i) => segs[i] === s);

function parseKey(key: string): string[] {
  return key === "" ? [] : key.slice(1).split("/").map((s) => s.replace(/~1/g, "/").replace(/~0/g, "~"));
}

/** Copies incoming sources at or beneath `inc` to `out`; falls back to the nearest covering ancestor. */
function copySources(ctx: Ctx, inc: string[], out: string[]): void {
  const beneath = Object.entries(ctx.incSources).filter(([k]) => startsWithSegments(parseKey(k), inc));
  for (const [key, ref] of beneath) ctx.newSources[toPointer([...out, ...parseKey(key).slice(inc.length)])] = ref;
  if (beneath.length > 0) return;
  for (let n = inc.length - 1; n >= 0; n--) {
    const ref = ctx.incSources[toPointer(inc.slice(0, n))];
    if (ref) {
      ctx.newSources[toPointer(out)] = ref;
      return;
    }
  }
}

function addedAt(ctx: Ctx, value: unknown, p: Paths): void {
  ctx.report.added.push({ pointer: toPointer(p.out), value });
  copySources(ctx, p.inc, p.out);
}

// ---- Value merging ----

function mergeScalar(base: unknown, incoming: unknown, p: Paths, ctx: Ctx): unknown {
  if (base === incoming) {
    ctx.report.unchanged++;
    return base;
  }
  const pointer = toPointer(p.base);
  const item = { pointer, base, incoming };
  ctx.report.changed.push(item);
  const choice = ctx.approvals[pointer];
  if (choice === undefined) {
    ctx.report.conflicts.push(item);
    return base;
  }
  ctx.report.resolved.push({ pointer, choice });
  if (choice === "base") return base;
  copySources(ctx, p.inc, p.out);
  return incoming;
}

function unionScalars(base: unknown[], incoming: unknown[], p: Paths, ctx: Ctx): unknown[] {
  const out = [...base];
  const seen = new Set(base.map((v) => normalize(String(v))));
  incoming.forEach((value, j) => {
    const key = normalize(String(value));
    if (seen.has(key)) {
      ctx.report.unchanged++;
      return;
    }
    seen.add(key);
    out.push(value);
    addedAt(ctx, value, { ...p, inc: [...p.inc, String(j)], out: [...p.out, String(out.length - 1)] });
  });
  return out;
}

function insertionIndex(items: Item[], startDate: string): number {
  const at = items.findIndex((it) => field(it.value, "startDate") < startDate);
  return at === -1 ? items.length : at;
}

function planKeyed(base: unknown[], incoming: unknown[], keyOf: (e: unknown) => string, newestFirst: boolean): Item[] {
  const items: Item[] = base.map((value, baseIdx) => ({ value, baseIdx, incIdxs: [] }));
  const byKey = new Map<string, number>();
  base.forEach((e, i) => byKey.has(keyOf(e)) || byKey.set(keyOf(e), i));
  incoming.forEach((value, incIdx) => {
    const baseIdx = byKey.get(keyOf(value));
    if (baseIdx === undefined) {
      const at = newestFirst ? insertionIndex(items, field(value, "startDate")) : items.length;
      items.splice(at, 0, { value, incIdxs: [incIdx] });
      return;
    }
    items.find((it) => it.baseIdx === baseIdx)!.incIdxs.push(incIdx);
  });
  return items;
}

function mergeKeyed(base: unknown[], incoming: unknown[], path: string, p: Paths, ctx: Ctx): unknown[] {
  const items = planKeyed(base, incoming, KEYED[path]!, path === "work");
  if (path === "work") ctx.workItems = items;
  return items.map((item, m) => {
    const out = [...p.out, String(m)];
    if (item.baseIdx === undefined) {
      addedAt(ctx, item.value, { base: [...p.base, "undefined"], inc: [...p.inc, String(item.incIdxs[0])], out });
      return item.value;
    }
    // Several incoming entries for one role fold in one after the other, so none of their facts is lost.
    return item.incIdxs.reduce(
      (merged, incIdx) => mergeValue(merged, incoming[incIdx], { base: [...p.base, String(item.baseIdx)], inc: [...p.inc, String(incIdx)], out }, ctx),
      item.value,
    );
  });
}

/** Object arrays with no identity of their own: keep the base, add every incoming entry that is not an exact copy. */
function unionObjects(base: unknown[], incoming: unknown[], p: Paths, ctx: Ctx): unknown[] {
  const out = [...base];
  incoming.forEach((value, j) => {
    if (out.some((existing) => isDeepStrictEqual(existing, value))) {
      ctx.report.unchanged++;
      return;
    }
    out.push(value);
    addedAt(ctx, value, { ...p, inc: [...p.inc, String(j)], out: [...p.out, String(out.length - 1)] });
  });
  return out;
}

function mergeArray(base: unknown[], incoming: unknown[], p: Paths, ctx: Ctx): unknown[] {
  const path = p.base.join("/");
  if (KEYED[path]) return mergeKeyed(base, incoming, path, p, ctx);
  if (base.every(isScalar) && incoming.every(isScalar)) return unionScalars(base, incoming, p, ctx);
  return unionObjects(base, incoming, p, ctx);
}

function mergeObject(base: Obj, incoming: Obj, p: Paths, ctx: Ctx, skip: string[] = []): Obj {
  const out: Obj = {};
  for (const [key, value] of Object.entries(base)) {
    if (skip.includes(key) || !(key in incoming)) {
      out[key] = value;
      continue;
    }
    const child = (list: string[]) => [...list, key];
    out[key] = mergeValue(value, incoming[key], { base: child(p.base), inc: child(p.inc), out: child(p.out) }, ctx);
  }
  for (const [key, value] of Object.entries(incoming)) {
    if (key in base || skip.includes(key) || value === undefined) continue;
    out[key] = value;
    addedAt(ctx, value, { base: p.base, inc: [...p.inc, key], out: [...p.out, key] });
  }
  return out;
}

function mergeValue(base: unknown, incoming: unknown, p: Paths, ctx: Ctx): unknown {
  if (isObj(base) && isObj(incoming)) return mergeObject(base, incoming, p, ctx, p.base.join("/") === EXT ? [ "sources", "work" ] : []);
  if (Array.isArray(base) && Array.isArray(incoming)) return mergeArray(base, incoming, p, ctx);
  if (isScalar(base) && isScalar(incoming)) return mergeScalar(base, incoming, p, ctx);
  ctx.report.unchanged++;
  return base;
}

// ---- x-careerkit.work (parallel to work) and source re-keying ----

function mergeWorkExtras(baseExt: Obj | undefined, incExt: Obj | undefined, ctx: Ctx): unknown[] | undefined {
  const baseList = Array.isArray(baseExt?.work) ? (baseExt.work as unknown[]) : [];
  const incList = Array.isArray(incExt?.work) ? (incExt.work as unknown[]) : [];
  if (!ctx.workItems || (baseList.length === 0 && incList.length === 0)) return undefined;
  return ctx.workItems.map((item, m) => {
    const b = item.baseIdx === undefined ? undefined : baseList[item.baseIdx];
    const incoming = item.incIdxs.map((idx) => ({ idx, value: incList[idx] })).filter((i) => isObj(i.value));
    if (!isObj(b)) return b ?? incoming[0]?.value ?? {};
    return incoming.reduce<Obj>(
      (merged, i) => mergeObject(merged, i.value as Obj, { base: [EXT, "work", String(item.baseIdx)], inc: [EXT, "work", String(i.idx)], out: [EXT, "work", String(m)] }, ctx),
      b,
    );
  });
}

function rekeyBaseSources(sources: Sources, ctx: Ctx): Sources {
  const indexMap = new Map<number, number>();
  ctx.workItems?.forEach((it, m) => it.baseIdx !== undefined && indexMap.set(it.baseIdx, m));
  const out: Sources = {};
  for (const [key, ref] of Object.entries(sources)) {
    const segs = parseKey(key);
    const moved = segs[0] === "work" && segs[1] !== undefined ? indexMap.get(Number(segs[1])) : undefined;
    out[moved === undefined ? key : toPointer(["work", String(moved), ...segs.slice(2)])] = ref;
  }
  return out;
}

function finalizeExtension(merged: Obj, base: CareerProfile, incoming: CareerProfile, ctx: Ctx): void {
  const baseExt = base[EXT] as Obj | undefined;
  const incExt = incoming[EXT] as Obj | undefined;
  const ext: Obj = isObj(merged[EXT]) ? { ...(merged[EXT] as Obj) } : {};
  const work = mergeWorkExtras(baseExt, incExt, ctx);
  if (work) ext.work = work;
  const sources = { ...rekeyBaseSources(ctx.baseSources, ctx), ...ctx.newSources };
  if (Object.keys(sources).length > 0) ext.sources = sources;
  if (Object.keys(ext).length > 0) merged[EXT] = ext;
}

// ---- Entry point ----

export function mergeProfiles(base: CareerProfile, incoming: CareerProfile, approvals: Approvals = {}): MergeResult {
  const ctx: Ctx = {
    baseSources: base[EXT]?.sources ?? {},
    incSources: incoming[EXT]?.sources ?? {},
    newSources: {},
    approvals,
    report: { added: [], changed: [], conflicts: [], resolved: [], unmatchedApprovals: [], unchanged: 0 },
  };
  const merged = mergeObject(base as unknown as Obj, incoming as unknown as Obj, { base: [], inc: [], out: [] }, ctx);
  finalizeExtension(merged, base, incoming, ctx);
  const known = new Set(ctx.report.changed.map((c) => c.pointer));
  ctx.report.unmatchedApprovals = Object.keys(approvals).filter((k) => !known.has(k));
  return { merged: merged as unknown as CareerProfile, report: ctx.report };
}
