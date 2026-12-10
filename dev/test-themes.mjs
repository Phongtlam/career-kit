// Usage: node dev/test-themes.mjs [theme ...]   (pnpm test:themes)
// For each theme in templates/site-themes (the fallback theme included) (or the named ones): scaffold Jane Doe into a temp folder, install, build and run the
// site-core e2e suite and Lighthouse on "/" (mobile: performance >= 0.9, accessibility, SEO and best practices at 1; SKIP_LHCI=1 skips it). With no theme named (all themes) it then runs the theme-switch invariance test (dev/test-invariance.mjs). E2E_CHANNEL (for example "chrome") is passed through to Playwright. KEEP_TEMP=1 keeps the folders.
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { ROOT, listThemes, makeTempDir, run, scaffoldAndBuild } from "./theme-utils.mjs";

const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Runs Lighthouse (the site's own lighthouserc.json) against the built theme; CHROME_PATH defaults to the installed Google Chrome on macOS. */
function runLighthouse(dir) {
  if (process.env.SKIP_LHCI) return;
  const chrome = process.env.CHROME_PATH ?? (existsSync(MAC_CHROME) ? MAC_CHROME : undefined);
  run("pnpm", ["lhci"], { cwd: dir, env: { ...process.env, ...(chrome ? { CHROME_PATH: chrome } : {}) } });
}

const requested = process.argv.slice(2);
const themes = requested.length ? requested : listThemes();
if (themes.length === 0) {
  console.error("no themes found in templates/site-themes");
  process.exit(2);
}

const failures = [];
for (const theme of themes) {
  const temp = makeTempDir(`ck-theme-${theme}-`);
  console.log(`\n== theme: ${theme} (${temp})`);
  try {
    const dir = scaffoldAndBuild(theme, temp);
    run("pnpm", ["test:e2e"], { cwd: dir, env: process.env });
    runLighthouse(dir);
    console.log(`ok: ${theme}`);
  } catch (error) {
    console.error(`FAILED: ${theme}: ${error.message}`);
    failures.push(theme);
  } finally {
    if (!process.env.KEEP_TEMP) rmSync(temp, { recursive: true, force: true });
  }
}
if (!requested.length && !failures.length) {
  try {
    run("node", [join(ROOT, "dev", "test-invariance.mjs")]);
  } catch (error) {
    console.error(`FAILED: invariance: ${error.message}`);
    failures.push("invariance");
  }
}
if (failures.length) {
  console.error(`\nthemes failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log(`\nall themes passed${requested.length ? "" : " (e2e + invariance)"}: ${themes.join(", ")}`);
