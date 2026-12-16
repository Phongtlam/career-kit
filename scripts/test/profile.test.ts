import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isCovered, parsePointer, resolvePointer, toPointer } from "../src/lib/pointer";
import { loadProfile } from "../src/lib/profile-load";
import { factPointers, validateProfile, type CareerProfile } from "../src/lib/profile";
import { execute } from "../src/lib/cli";
import { main } from "../src/validate-profile";

const FIXTURES = join(__dirname, "..", "..", "fixtures", "jane-doe");
const fixture = (name: string): CareerProfile => loadProfile(join(FIXTURES, name));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe("fixtures", () => {
  it("profile.json validates", () => {
    expect(validateProfile(fixture("profile.json"))).toEqual({ ok: true, errors: [] });
  });

  it("profile-plus-one-role.json validates and has exactly one more role", () => {
    const plus = fixture("profile-plus-one-role.json");
    expect(validateProfile(plus).errors).toEqual([]);
    expect(plus.work).toHaveLength(fixture("profile.json").work!.length + 1);
  });

  it("plus-one-role keeps every existing role unchanged after the new first role", () => {
    expect(fixture("profile-plus-one-role.json").work!.slice(1)).toEqual(fixture("profile.json").work);
  });
});

describe("validateProfile", () => {
  it("names the pointer of a fact that has no source", () => {
    const p = clone(fixture("profile.json"));
    delete p["x-careerkit"]!.sources!["/work/1"];
    delete p["x-careerkit"]!.sources!["/work/1/highlights/2"];
    const res = validateProfile(p);
    expect(res.ok).toBe(false);
    const pointers = res.errors.map((e) => e.pointer);
    expect(pointers).toContain("/work/1/highlights/2");
    expect(pointers).not.toContain("/work/1/highlights/0");
  });

  it("accepts an ancestor pointer as coverage for its children", () => {
    const p = clone(fixture("profile.json"));
    p["x-careerkit"]!.sources = { "/basics/summary": { source: "resume", ref: "r" }, "/work": { source: "resume", ref: "r" }, "/education": { source: "resume", ref: "r" }, "/skills": { source: "resume", ref: "r" }, "/projects": { source: "repo", ref: "r" } };
    expect(validateProfile(p).errors).toEqual([]);
  });

  it("does not let a sibling prefix count as an ancestor", () => {
    const p = clone(fixture("profile.json"));
    p["x-careerkit"]!.sources!["/work/1"] = { source: "resume", ref: "r" };
    delete p["x-careerkit"]!.sources!["/work/10"];
    expect(isCovered("/work/10/highlights/0", p["x-careerkit"]!.sources!)).toBe(false);
  });

  it("rejects a source pointer that points at nothing", () => {
    const p = clone(fixture("profile.json"));
    p["x-careerkit"]!.sources!["/work/99/highlights/0"] = { source: "resume", ref: "r" };
    expect(validateProfile(p).errors.map((e) => e.pointer)).toContain("/work/99/highlights/0");
  });

  it("rejects a javascript: url in basics, work and profiles", () => {
    for (const mutate of [
      (p: CareerProfile) => { p.basics.url = "javascript:alert(1)"; },
      (p: CareerProfile) => { p.work![0]!.url = "javascript:alert(1)"; },
      (p: CareerProfile) => { p.basics.profiles![0]!.url = "data:text/html,x"; },
    ]) {
      const p = clone(fixture("profile.json"));
      mutate(p);
      expect(validateProfile(p).ok).toBe(false);
    }
  });

  it("accepts https and mailto urls", () => {
    const p = clone(fixture("profile.json"));
    p.basics.url = "mailto:jane@example.com";
    expect(validateProfile(p).errors).toEqual([]);
  });

  it("rejects a malformed date", () => {
    const p = clone(fixture("profile.json"));
    p.work![0]!.startDate = "March 2022";
    const res = validateProfile(p);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.pointer === "/work/0/startDate")).toBe(true);
  });

  it.each(["2022", "2022-03", "2022-03-15"])("accepts date %s", (d) => {
    const p = clone(fixture("profile.json"));
    p.work![0]!.startDate = d;
    expect(validateProfile(p).errors).toEqual([]);
  });

  it("rejects an invalid month", () => {
    const p = clone(fixture("profile.json"));
    p.work![0]!.startDate = "2022-13";
    expect(validateProfile(p).ok).toBe(false);
  });

  it("rejects an unknown privacy field key", () => {
    const p = clone(fixture("profile.json")) as any;
    p["x-careerkit"].privacy.fax = { site: true };
    expect(validateProfile(p).ok).toBe(false);
  });

  it("rejects an unknown privacy surface key", () => {
    const p = clone(fixture("profile.json")) as any;
    p["x-careerkit"].privacy.phone = { newsletter: true };
    expect(validateProfile(p).ok).toBe(false);
  });

  it("rejects an invalid source kind", () => {
    const p = clone(fixture("profile.json")) as any;
    p["x-careerkit"].sources["/basics/summary"].source = "rumor";
    expect(validateProfile(p).ok).toBe(false);
  });

  it("rejects a profile without basics.name", () => {
    expect(validateProfile({ basics: {} }).ok).toBe(false);
  });

  it("does not require x-careerkit for plain JSON Resume", () => {
    expect(validateProfile({ basics: { name: "Jane Doe" } }).ok).toBe(true);
  });
});

describe("pointer helpers", () => {
  it("round-trips segments with escaped characters", () => {
    const segs = ["work", "0", "a/b", "c~d"];
    expect(toPointer(segs)).toBe("/work/0/a~1b/c~0d");
    expect(parsePointer("/work/0/a~1b/c~0d")).toEqual(segs);
  });

  it("resolves a pointer into an object", () => {
    expect(resolvePointer({ a: [{ b: 5 }] }, "/a/0/b")).toBe(5);
    expect(resolvePointer({ a: [] }, "/a/3")).toBeUndefined();
  });

  it("lists leaf fact pointers for highlights and skills keywords", () => {
    const pointers = factPointers(fixture("profile.json"));
    expect(pointers).toContain("/work/0/highlights/0");
    expect(pointers).toContain("/skills/0/keywords/0");
    expect(pointers).toContain("/basics/summary");
  });

  it("omits an absent endDate from fact pointers", () => {
    expect(factPointers(fixture("profile.json"))).not.toContain("/work/0/endDate");
  });
});

describe("validate-profile CLI", () => {
  it("returns 0 for a valid fixture", () => {
    expect(main([join(FIXTURES, "profile.json")])).toBe(0);
  });

  it("returns 1 and does not throw for an invalid profile", () => {
    const dir = mkdtempSync(join(tmpdir(), "ck-vp-"));
    const file = join(dir, "bad.json");
    writeFileSync(file, JSON.stringify({ basics: {} }));
    expect(main([file])).toBe(1);
  });

  it("returns 2 on missing file argument", async () => {
    expect(await execute(() => main([]))).toBe(2);
  });
});

describe("error messages", () => {
  it("explains the accepted date formats", () => {
    const p = clone(fixture("profile.json"));
    p.work![0]!.startDate = "March 2022";
    expect(validateProfile(p).errors[0]!.message).toBe("must be YYYY, YYYY-MM or YYYY-MM-DD");
  });
});
