import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..", "..");
const ENTRY = join(ROOT, "scripts", "src", "lib", "browser.ts");
const jane = JSON.parse(readFileSync(join(ROOT, "fixtures", "jane-doe", "profile.json"), "utf8"));
const JD = readFileSync(join(ROOT, "fixtures", "jane-doe", "sample-jd.md"), "utf8");

const NODE_BUILTINS = ["fs", "path", "os", "crypto", "module", "url", "buffer", "stream", "util", "zlib", "child_process", "http", "https", "events"];
const builtinImport = new RegExp(`(?:from|import|require)\\s*\\(?\\s*["'](?:node:)?(?:${NODE_BUILTINS.join("|")})(?:/[\\w/]+)?["']`);

async function bundle(format: "esm" | "iife") {
  const result = await build({
    entryPoints: [ENTRY],
    absWorkingDir: join(ROOT, "scripts"),
    platform: "browser",
    format,
    globalName: format === "iife" ? "CareerKit" : undefined,
    bundle: true,
    write: false,
    metafile: true,
    logLevel: "silent",
  });
  return { code: result.outputFiles[0]!.text, metafile: result.metafile };
}

describe("browser bundle", () => {
  it("bundles with no node: modules or Node builtins", async () => {
    const { code, metafile } = await bundle("esm");
    const externalImports = Object.values(metafile.outputs).flatMap((o) => o.imports.filter((i) => i.external).map((i) => i.path));
    expect(externalImports).toEqual([]);
    expect(code).not.toMatch(/node:/);
    expect(code).not.toMatch(builtinImport);
  });

  it("contains no new Function or eval, so it is safe under an extension CSP", async () => {
    const { code } = await bundle("esm");
    // jszip's setImmediate shim compiles a callback only when it is passed as a string, which it never is (the guard is `"function" != typeof cb`); any other use fails this test.
    const withoutJszipShim = code.replace(/new Function\(\s*"" \+ \w+\s*\)/g, "");
    expect(withoutJszipShim).not.toMatch(/\bnew\s+Function\s*\(/);
    expect(code).not.toMatch(/(?<![\w$.])eval\s*\(/);
  });

  it("validates a profile with code generation from strings disabled", async () => {
    const { code } = await bundle("iife");
    const context = createContext({ structuredClone, TextEncoder, TextDecoder, URL, URLSearchParams, setTimeout, clearTimeout, queueMicrotask, console }, { codeGeneration: { strings: false, wasm: false } });
    context.self = context;
    runInContext(`${code}; globalThis.CareerKit = CareerKit;`, context);
    expect(() => runInContext("new Function('return 1')", context)).toThrow();
    context.jane = jane;
    context.bad = { ...jane, basics: { ...jane.basics, email: "nope" } };
    const run = (src: string): unknown => runInContext(`JSON.stringify(${src})`, context);
    expect(JSON.parse(run("CareerKit.validateProfile(jane)") as string)).toEqual({ ok: true, errors: [] });
    const bad = JSON.parse(run("CareerKit.validateProfile(bad)") as string);
    expect(bad.ok).toBe(false);
    expect(bad.errors[0].pointer).toBe("/basics/email");
  });

  it("runs with no process, require or Buffer", async () => {
    const { code } = await bundle("iife");
    const context = createContext({ structuredClone, TextEncoder, TextDecoder, URL, URLSearchParams, setTimeout, clearTimeout, queueMicrotask, console });
    context.self = context; // browsers expose self === globalThis; jszip installs its setImmediate shim on it
    runInContext(`${code}; globalThis.CareerKit = CareerKit;`, context);
    for (const name of ["process", "require", "Buffer"]) expect(runInContext(`typeof ${name}`, context)).toBe("undefined");
    const run = (src: string): unknown => runInContext(`(async () => JSON.stringify(await (${src})))()`, context);
    context.jane = jane;
    context.jd = JD;

    const jdReport = JSON.parse((await run("CareerKit.compareJd(jd, jane)")) as string);
    expect(jdReport.covered.length).toBeGreaterThan(0);

    const tailored = JSON.parse((await run('CareerKit.applyTailoring(jane, { summary: jane.basics.summary })')) as string);
    expect(tailored.ok).toBe(true);

    const docx = await runInContext(
      `(async () => { const m = CareerKit.buildResumeModel(jane); const b = await CareerKit.renderDocx(m, CareerKit.getPreset("classic")); return [b.constructor.name, b[0], b[1]]; })()`,
      context,
    );
    expect(docx).toEqual(["Uint8Array", 0x50, 0x4b]);

    const letter = await runInContext(
      `(async () => { const b = await CareerKit.renderLetterDocx({ title: "Letter", sender: ["Jane Doe"], date: "January 1, 2000", recipient: [], body: [["Hello."]] }); return [b[0], b[1]]; })()`,
      context,
    );
    expect(letter).toEqual([0x50, 0x4b]);
    expect(await run('CareerKit.renderHtml(CareerKit.buildResumeModel(jane), CareerKit.getPreset("classic"))')).toContain("Jane Doe");
    expect(await run("CareerKit.renderTxt(CareerKit.buildResumeModel(jane))")).toContain("JANE DOE");
  });
});
