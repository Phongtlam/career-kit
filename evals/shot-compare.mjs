// Screenshot helper for evals/website-existing-repo.md (and the website skill's design check). Dev and eval tooling.
//   node evals/shot-compare.mjs capture --url <origin> --paths /,/resume --out <dir>
//   node evals/shot-compare.mjs compare <before-dir> <after-dir> [--ignore x,y,w,h]...
// capture writes <dir>/<name>.png for each path at 1280x800, full page, reduced motion, light scheme ("/" is home.png).
// compare prints JSON per image: { name, sameSize, diffPixels, totalPixels, percent, bbox }; pixels outside the overlap count as different and the exit code is 1 when any size differs. A pixel differs when any channel
// differs by more than 8; pixels inside an --ignore rectangle (the new elements, if the upgrade adds any) are skipped.
// Playwright is loaded from --playwright-dir, else $CAREER_KIT_PLAYWRIGHT_DIR, else the global npm root; never from the current folder.
// E2E_CHANNEL=chrome uses an installed Google Chrome, so nothing is downloaded.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";

const VIEWPORT = { width: 1280, height: 800 };
const SETTLE_MS = 2000;
const CHANNEL_DIFF = 8;

const { values, positionals } = parseArgs({ allowPositionals: true, options: { url: { type: "string" }, paths: { type: "string" }, out: { type: "string" }, ignore: { type: "string", multiple: true }, "playwright-dir": { type: "string" } } });
const [command, beforeDir, afterDir] = positionals;

function loadPlaywright() {
  const dir = values["playwright-dir"] ?? process.env.CAREER_KIT_PLAYWRIGHT_DIR ?? join(execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim(), "..");
  const roots = [dir, join(dir, "..")];
  for (const root of roots) {
    try {
      return createRequire(join(root, "noop.js"))("playwright");
    } catch {
      // try the next place
    }
  }
  throw new Error("Playwright not found: set --playwright-dir or CAREER_KIT_PLAYWRIGHT_DIR to a folder containing node_modules/playwright");
}

const launchOptions = () => (process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {});
const nameOf = (path) => (path === "/" ? "home" : path.replace(/^\/|\/$/g, "").replace(/[^a-z0-9]+/gi, "-"));

async function capture() {
  if (!values.url || !values.paths || !values.out) throw new Error("capture needs --url, --paths and --out");
  mkdirSync(values.out, { recursive: true });
  const browser = await loadPlaywright().chromium.launch(launchOptions());
  const page = await browser.newPage({ viewport: VIEWPORT, reducedMotion: "reduce", colorScheme: "light" });
  for (const path of values.paths.split(",")) {
    await page.goto(new URL(path, values.url).href, { waitUntil: "load" });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(SETTLE_MS);
    const file = join(values.out, `${nameOf(path)}.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log(`wrote ${file}`);
  }
  await browser.close();
}

const COMPARE_IN_PAGE = `async ({ a, b, ignore, channelDiff }) => {
  const load = (src) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
  const [first, second] = await Promise.all([load(a), load(b)]);
  const read = (img) => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height); };
  const sameSize = first.width === second.width && first.height === second.height;
  const width = Math.min(first.width, second.width), height = Math.min(first.height, second.height);
  const one = read(first), two = read(second);
  let diff = 0, minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (ignore.some(([ix, iy, iw, ih]) => x >= ix && x < ix + iw && y >= iy && y < iy + ih)) continue;
    const i1 = (y * first.width + x) * 4, i2 = (y * second.width + x) * 4;
    let different = false;
    for (let k = 0; k < 3; k++) if (Math.abs(one.data[i1 + k] - two.data[i2 + k]) > channelDiff) different = true;
    if (different) { diff++; if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  const total = Math.max(first.width, second.width) * Math.max(first.height, second.height);
  // Pixels outside the overlap exist in only one image: they count as different, so a taller page never reads as identical.
  const outside = total - width * height;
  return { sameSize, size: [first.width, first.height, second.width, second.height], diffPixels: diff + outside, totalPixels: total, bbox: diff ? [minX, minY, maxX, maxY] : null };
}`;

async function compare() {
  if (!beforeDir || !afterDir) throw new Error("compare needs <before-dir> <after-dir>");
  const ignore = (values.ignore ?? []).map((r) => r.split(",").map(Number));
  const browser = await loadPlaywright().chromium.launch(launchOptions());
  const page = await browser.newPage();
  const results = [];
  for (const name of readdirSync(beforeDir).filter((f) => f.endsWith(".png")).sort()) {
    const uri = (dir) => `data:image/png;base64,${readFileSync(join(dir, name)).toString("base64")}`;
    const r = await page.evaluate(`(${COMPARE_IN_PAGE})(${JSON.stringify({ a: uri(beforeDir), b: uri(afterDir), ignore, channelDiff: CHANNEL_DIFF })})`);
    results.push({ name, ...r, percent: Number(((r.diffPixels / r.totalPixels) * 100).toFixed(4)) });
  }
  await browser.close();
  console.log(JSON.stringify(results, null, 2));
  // A page whose size changed is a difference, whatever the overlapping pixels say.
  if (results.some((r) => !r.sameSize)) {
    console.error("✘ image sizes differ: the page layout changed");
    process.exitCode = 1;
  }
}

try {
  if (command === "capture") await capture();
  else if (command === "compare") await compare();
  else throw new Error("usage: shot-compare.mjs capture --url <origin> --paths /,/x --out <dir> | compare <before-dir> <after-dir> [--ignore x,y,w,h]");
} catch (error) {
  console.error(`✘ ${error.message}`);
  process.exitCode = 1;
}
