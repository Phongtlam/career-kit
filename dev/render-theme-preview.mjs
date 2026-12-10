// Usage: node dev/render-theme-preview.mjs <theme> [--shot <route>=<file.png> ...]   (pnpm theme:preview <theme>)
// Scaffolds Jane Doe with the theme into a temp folder, builds and starts it, screenshots "/" at 1280x800 and writes
// templates/site-themes/<theme>/preview.png. Each --shot adds an extra screenshot of another route (for review, not committed).
// E2E_CHANNEL=chrome uses an installed Google Chrome instead of Playwright's bundled Chromium.
import { rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { THEMES_DIR, listThemes, makeTempDir, scaffoldAndBuild, startSite } from "./theme-utils.mjs";

const VIEWPORT = { width: 1280, height: 800 };
const [theme, ...rest] = process.argv.slice(2);
const previewable = listThemes().filter((name) => name !== "fallback"); // the unstyled fallback has no preview image
if (!theme || !previewable.includes(theme)) {
  console.error(`usage: render-theme-preview <${previewable.join("|")}> [--shot <route>=<file.png> ...]`);
  process.exit(2);
}
const shots = [];
for (let i = 0; i < rest.length; i += 2) {
  const [route, file] = (rest[i + 1] ?? "").split("=");
  if (rest[i] !== "--shot" || !route || !file) {
    console.error("each extra screenshot is --shot <route>=<file.png>");
    process.exit(2);
  }
  shots.push({ route, file });
}

const temp = makeTempDir(`ck-preview-${theme}-`);
let site;
let browser;
try {
  const dir = scaffoldAndBuild(theme, temp);
  const { chromium } = createRequire(join(dir, "package.json"))("@playwright/test");
  site = await startSite(dir);
  browser = await chromium.launch(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {});
  const page = await browser.newPage({ viewport: VIEWPORT });
  const all = [{ route: "/", file: join(THEMES_DIR, theme, "preview.png") }, ...shots];
  for (const { route, file } of all) {
    await page.goto(`${site.url}${route}`, { waitUntil: "networkidle" });
    await page.screenshot({ path: file });
    console.log(`wrote ${file}`);
  }
} finally {
  await browser?.close();
  site?.stop();
  rmSync(temp, { recursive: true, force: true });
}
