// Verifies skills/*/SKILL.md and agents/*.md:
//  1. YAML frontmatter: `name` matches the folder (skills) or file name (agents), `description` is non-empty.
//     Tiny parser: top-level `key: value` lines only (enough for name/description).
//  2. References inside skills, agents and references/*.md resolve:
//     - every `scripts/dist/<name>.mjs` exists,
//     - every `career-kit:<name>` is a skill or agent (or listed in dev/planned-skills.txt),
//     - every `${CLAUDE_PLUGIN_ROOT}/<path>` exists,
//     - every site path an agent lists in backticks exists in templates/site-core.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const files = [];
if (existsSync("skills")) {
  for (const d of readdirSync("skills")) {
    const f = join("skills", d, "SKILL.md");
    if (existsSync(f)) files.push(f);
  }
}
if (existsSync("agents")) {
  for (const f of readdirSync("agents")) if (f.endsWith(".md")) files.push(join("agents", f));
}

function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].replace(/^["']|["']$/g, "").trim();
  }
  return out;
}

let bad = 0;
for (const f of files) {
  const fm = frontmatter(readFileSync(f, "utf8"));
  const expected = f.startsWith("skills") ? basename(dirname(f)) : basename(f, ".md");
  const problem = !fm
    ? "no frontmatter"
    : fm.name !== expected
      ? `name "${fm.name}" does not match "${expected}"`
      : !fm.description
        ? "missing description"
        : null;
  if (problem) {
    console.log(`${f}: ${problem}`);
    bad = 1;
  }
}

// ---- References ----
const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
    : [];
const docs = [...walk("skills"), ...walk("agents"), ...walk("references")].filter((f) => f.endsWith(".md"));

const skillNames = existsSync("skills") ? readdirSync("skills").filter((d) => existsSync(join("skills", d, "SKILL.md"))) : [];
const agentNames = existsSync("agents") ? readdirSync("agents").filter((f) => f.endsWith(".md")).map((f) => basename(f, ".md")) : [];
const planned = existsSync("dev/planned-skills.txt")
  ? readFileSync("dev/planned-skills.txt", "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
  : [];
const known = new Set([...skillNames, ...agentNames, ...planned]);

for (const f of docs) {
  const text = readFileSync(f, "utf8");
  const missing = [];
  for (const m of text.matchAll(/scripts\/dist\/([A-Za-z0-9-]+)\.mjs/g)) {
    if (!existsSync(join("scripts", "dist", `${m[1]}.mjs`))) missing.push(`scripts/dist/${m[1]}.mjs does not exist`);
  }
  for (const m of text.matchAll(/career-kit:([a-z][a-z0-9-]*)/g)) {
    if (!known.has(m[1])) missing.push(`career-kit:${m[1]} is not a skill or agent (add it to dev/planned-skills.txt only if it is planned)`);
  }
  for (const m of text.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([A-Za-z0-9._\/-]+)/g)) {
    const path = m[1].replace(/[.,]+$/, "");
    if (!existsSync(path)) missing.push(`\${CLAUDE_PLUGIN_ROOT}/${path} does not exist`);
  }
  for (const problem of new Set(missing)) {
    console.log(`${f}: ${problem}`);
    bad = 1;
  }
}

// ---- Agent file maps ----
// Paths an agent names in backticks as places in the user's site (app/robots.ts, lib/jsonld.ts...) must exist in the site-core template,
// so the map cannot point at files the template no longer has. Globs, placeholders and generated files are skipped.
const SITE_CORE = join("templates", "site-core");
const GENERATED_SITE_FILES = new Set([".career-kit.json"]);
const SITE_PATH = /^(?:(?:app|lib|components|modules|data|theme|public)\/[A-Za-z0-9._\/\[\]-]+|[A-Za-z0-9.-]+\.(?:ts|tsx|json|mjs))$/;
for (const f of files.filter((file) => file === join("agents", "seo-auditor.md"))) {
  for (const m of readFileSync(f, "utf8").matchAll(/`([^`\s]+)`/g)) {
    const token = m[1];
    if (!SITE_PATH.test(token) || /[*<$]/.test(token) || GENERATED_SITE_FILES.has(token) || token.startsWith("career/")) continue;
    if (!existsSync(join(SITE_CORE, token)) && !existsSync(token)) {
      console.log(`${f}: \`${token}\` is not a file of templates/site-core`);
      bad = 1;
    }
  }
}
process.exit(bad);
