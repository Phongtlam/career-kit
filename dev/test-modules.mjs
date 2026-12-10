// Usage: node dev/test-modules.mjs   (pnpm test:modules)
// 1. Scaffolds Jane Doe (Professional) with all four optional modules on (fixtures/jane-doe/profile-all-modules.json plus the committed
//    feed cache and map style, so there is no network), builds it, and runs e2e/modules.spec.ts and e2e/csp.spec.ts.
// 2. Runs Lighthouse (mobile) on that build: performance >= 0.9, accessibility, SEO and best practices at 1. SKIP_LHCI=1 skips it.
// 3. Scaffolds the same site with every module off, builds it, and checks the bundle: no MapLibre or feed-parser code in
//    .next/static, and total static JS within the tolerance of dev/bundle-baseline.json.
// E2E_CHANNEL (for example "chrome") is passed to Playwright; CHROME_PATH defaults to the installed Google Chrome for Lighthouse.
// KEEP_TEMP=1 keeps the temp folders.
import { copyFileSync, existsSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, makeTempDir, run } from "./theme-utils.mjs";

const FIXTURES = join(ROOT, "fixtures", "jane-doe");
const SCAFFOLD = join(ROOT, "scripts", "dist", "scaffold-site.mjs");
const THEME = "professional";
const BASELINE = JSON.parse(readFileSync(join(ROOT, "dev", "bundle-baseline.json"), "utf8"))[THEME];
const FORBIDDEN_WHEN_OFF = ["maplibre", "fast-xml-parser", "XMLParser"];
const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function scaffold(profile, out) {
  run("node", [SCAFFOLD, "--profile", join(FIXTURES, profile), "--theme", THEME, "--out", out, "--with-samples"]);
}

function install(out) {
  run("pnpm", ["install", "--ignore-workspace", "--prefer-offline"], { cwd: out });
}

function staticScripts(dir) {
  const walk = (current) => readdirSync(current).flatMap((name) => {
    const full = join(current, name);
    return statSync(full).isDirectory() ? walk(full) : full.endsWith(".js") ? [full] : [];
  });
  return walk(join(dir, ".next", "static"));
}

function staticJs(dir) {
  const files = staticScripts(dir).map((file) => ({ file, text: readFileSync(file, "utf8") }));
  return { files, bytes: files.reduce((sum, f) => sum + Buffer.byteLength(f.text), 0) };
}

function runModulesE2e(temp) {
  const out = join(temp, "site-modules");
  scaffold("profile-all-modules.json", out);
  copyFileSync(join(FIXTURES, "feed-cache.json"), join(out, "data", "feed-cache.json"));
  copyFileSync(join(FIXTURES, "map-style.json"), join(out, "public", "map-style.json"));
  install(out);
  run("pnpm", ["build"], { cwd: out });
  const bundle = staticJs(out);
  if (!bundle.files.some((f) => f.text.includes("maplibre"))) throw new Error("sanity check failed: the modules-on build has no MapLibre chunk, so the bundle grep proves nothing");
  run("pnpm", ["exec", "playwright", "test", "e2e/modules.spec.ts", "e2e/csp.spec.ts"], { cwd: out, env: process.env });
  return out;
}

function runLighthouse(out) {
  if (process.env.SKIP_LHCI) return;
  const chrome = process.env.CHROME_PATH ?? (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);
  run("pnpm", ["lhci"], { cwd: out, env: { ...process.env, ...(chrome ? { CHROME_PATH: chrome } : {}) } });
}

function checkBundleWhenOff(temp) {
  const out = join(temp, "site-off");
  scaffold("profile.json", out);
  install(out);
  run("pnpm", ["build"], { cwd: out });
  const { files, bytes } = staticJs(out);
  const leaks = FORBIDDEN_WHEN_OFF.flatMap((needle) => files.filter((f) => f.text.includes(needle)).map((f) => `${needle} in ${f.file.slice(out.length + 1)}`));
  if (leaks.length) throw new Error(`modules off but the bundle contains module code:\n  ${leaks.join("\n  ")}`);
  const drift = (bytes - BASELINE.staticJsBytes) / BASELINE.staticJsBytes;
  console.log(`static JS with modules off: ${bytes} bytes (baseline ${BASELINE.staticJsBytes}, ${(drift * 100).toFixed(2)}%)`);
  if (Math.abs(drift) > BASELINE.tolerance) throw new Error(`static JS changed by ${(drift * 100).toFixed(2)}%, more than the allowed +/-${BASELINE.tolerance * 100}%`);
}

const temp = makeTempDir("ck-modules-");
let failed = false;
try {
  console.log(`\n== modules on: e2e (${temp})`);
  const out = runModulesE2e(temp);
  console.log("\n== modules on: Lighthouse");
  runLighthouse(out);
  console.log("\n== modules off: bundle check");
  checkBundleWhenOff(temp);
  console.log("\nmodules ok");
} catch (error) {
  console.error(`\nMODULES FAILED: ${error.message}`);
  failed = true;
} finally {
  if (!process.env.KEEP_TEMP) rmSync(temp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
