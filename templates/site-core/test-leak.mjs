// Fails when a forbidden personal-data token appears in the build output or public/.
// Uses the local forbidden list through scripts/dist/forbidden-scan.mjs; with no list configured the scan warns and passes.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const scanner = join(here, "..", "..", "scripts", "dist", "forbidden-scan.mjs");
const targets = [".next/server", "public"];

if (!existsSync(scanner)) {
  console.log("test:leak skipped: scripts/dist/forbidden-scan.mjs not found (run pnpm build:scripts at the repo root)");
  process.exit(0);
}
const missing = targets.filter((t) => !existsSync(join(here, t)));
if (missing.length) {
  console.error(`test:leak needs a build first (missing: ${missing.join(", ")}). Run pnpm build.`);
  process.exit(1);
}
const result = spawnSync("node", [scanner, ...targets.flatMap((t) => ["--paths", t])], { cwd: here, stdio: "inherit" });
process.exit(result.status ?? 1);
