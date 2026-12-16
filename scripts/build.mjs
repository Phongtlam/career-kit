// Bundles every top-level scripts/src/*.ts into a self-contained scripts/dist/<name>.mjs.
// Only top-level files are CLI entries: shared code lives in scripts/src/lib/ and is bundled into each entry that imports it.
// Data files outside scripts/ (templates/, references/, schema/) are imported as JSON and bundled in at build time.
// Usage: node build.mjs [--out <dir>]   (default: scripts/dist)
import { build } from "esbuild";
import { writeValidator } from "./gen-validator.mjs";
import { readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const outFlag = process.argv.indexOf("--out");
const outDir = resolve(outFlag > -1 ? process.argv[outFlag + 1] : join(root, "dist"));

const entries = readdirSync(join(root, "src"))
  .filter((f) => f.endsWith(".ts"))
  .map((f) => join(root, "src", f));

const BANNER = [
  "#!/usr/bin/env node",
  'import { createRequire as __createRequire } from "node:module";',
  "const require = __createRequire(import.meta.url);",
].join("\n");

writeValidator();
rmSync(outDir, { recursive: true, force: true });
await build({
  absWorkingDir: root,
  entryPoints: entries,
  outdir: outDir,
  outExtension: { ".js": ".mjs" },
  platform: "node",
  format: "esm",
  bundle: true,
  target: "node20",
  banner: { js: BANNER },
  // Playwright is loaded at run time by print-pdf (see its header); everything else is bundled.
  external: ["playwright"],
  logLevel: "warning",
});
console.log(`built ${entries.length} script(s) to ${outDir}`);
