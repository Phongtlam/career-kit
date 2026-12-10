// Validates every theme's theme.json (required fields, name equals folder, preview exists, supportedModules are known modules).
// Run by dev/check.sh; uses the validator bundled into scripts/dist/scaffold-site.mjs, so it needs `pnpm build:scripts` first.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { availableThemes, pluginPaths, themeManifestProblems } from "../scripts/dist/scaffold-site.mjs";

const paths = pluginPaths(); // the bundled scaffold-site.mjs sits in scripts/dist, two levels below the plugin root
const problems = [];
const folders = readdirSync(paths.themes, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "node_modules").map((d) => d.name);
for (const name of folders) {
  const dir = join(paths.themes, name);
  if (!existsSync(join(dir, "theme.json"))) {
    problems.push(`${name}: theme.json is missing`);
    continue;
  }
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(join(dir, "theme.json"), "utf8"));
  } catch (error) {
    problems.push(`${name}: theme.json is not valid JSON (${error.message})`);
    continue;
  }
  for (const problem of themeManifestProblems(manifest, dir, name)) problems.push(`${name}: ${problem}`);
}
if (availableThemes(paths).length === 0) problems.push("no themes found");
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${folders.length} themes valid: ${folders.join(", ")}`);
