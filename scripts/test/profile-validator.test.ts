import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { AJV_OPTIONS, isStale } from "../gen-validator.mjs";
import validatePrecompiled from "../src/lib/generated/profile-validator.js";

const ROOT = join(__dirname, "..", "..");
const schema = JSON.parse(readFileSync(join(ROOT, "schema", "career-profile.schema.json"), "utf8"));
const jane = (): any => JSON.parse(readFileSync(join(ROOT, "fixtures", "jane-doe", "profile.json"), "utf8"));

const ajv = new Ajv2020(AJV_OPTIONS);
addFormats(ajv);
const validateRuntime = ajv.compile(schema);

const mutate = (fn: (p: any) => void) => {
  const p = jane();
  fn(p);
  return p;
};

const CASES: Record<string, unknown> = {
  "valid Jane Doe": jane(),
  "missing required basics.name": mutate((p) => delete p.basics.name),
  "wrong type for skills": mutate((p) => (p.skills = 5)),
  "bad date pattern": mutate((p) => (p.work[0].startDate = "2020/01")),
  "bad email format": mutate((p) => (p.basics.email = "nope")),
  "bad uri format": mutate((p) => (p.basics.url = "not a uri")),
  "extra x-careerkit property": mutate((p) => (p["x-careerkit"].bogus = 1)),
  "theme outside the enum": mutate((p) => (p["x-careerkit"].site = { theme: "zzz" })),
  "root is not an object": "profile",
};

const shape = (v: { (d: unknown): boolean; errors?: any }, data: unknown) => ({
  ok: v(data),
  errors: (v.errors ?? []).map((e: any) => `${e.instancePath}|${e.keyword}|${e.message}`).sort(),
});

describe("precompiled profile validator", () => {
  it.each(Object.entries(CASES))("matches runtime-compiled ajv: %s", (_name, data) => {
    expect(shape(validatePrecompiled, data)).toEqual(shape(validateRuntime, data));
  });

  it("rejects at least one invalid case, so the parity check is not vacuous", () => {
    expect(shape(validatePrecompiled, CASES["bad date pattern"]).ok).toBe(false);
    expect(shape(validatePrecompiled, CASES["valid Jane Doe"]).ok).toBe(true);
  });

  it("is up to date with schema/career-profile.schema.json (run pnpm build:scripts)", () => {
    expect(isStale()).toBe(false);
  });
});
