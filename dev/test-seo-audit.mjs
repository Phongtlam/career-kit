// Usage: node dev/test-seo-audit.mjs   (pnpm test:seo; needs scripts/dist built, which the pnpm script does)
// Integration test for scripts/dist/seo-audit.mjs against real Next.js builds on a free local port:
//   1. the Jane Doe site (scaffold-site --with-samples, built, `next start`) must pass with no failed item;
//   2. fixtures/bare-next (one App Router page, no SEO files) must fail exactly on the pieces it lacks.
// KEEP_TEMP=1 keeps the temp folder. Dev tooling only: it needs pnpm installs, so it is not part of `pnpm test`.
import { cpSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { ROOT, makeTempDir, run, scaffoldAndBuild, startSite } from "./theme-utils.mjs";

const AUDIT = join(ROOT, "scripts", "dist", "seo-audit.mjs");
const BARE = join(ROOT, "fixtures", "bare-next");
const MIN_PASSES_FOR_FULL_SITE = 30;
/** The only warnings the scaffolded Jane Doe site may carry (`id` or `id@scope`); anything else means the audit and the template drifted apart. */
// /projects and /writing carry short fixed descriptions (under 50 characters) while their lists are empty.
const ALLOWED_FULL_SITE_WARNINGS = ["page.description@/projects", "page.description@/writing"];
/** What fixtures/bare-next lacks, as `id` or `id@scope`. */
const EXPECTED_BARE_FAILURES = ["robots.present", "robots.sitemap", "robots.ai-policy", "sitemap.valid", "llms.present", "resume-json.shape", "jsonld.profilepage", "page.description@/", "page.canonical@/", "page.og@/", "page.twitter@/", "page.jsonld@/", "page.images-alt@/"];
/** What the bare page does have. */
const EXPECTED_BARE_PASSES = ["page.title@/", "page.h1@/", "page.lang@/", "page.fetch@/"];
const failures = [];
const fail = (message) => failures.push(message);

function audit(url) {
  const result = spawnSync("node", [AUDIT, "--url", url], { encoding: "utf8" });
  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    throw new Error(`seo-audit printed no JSON (exit ${result.status}): ${result.stderr}`);
  }
  return { code: result.status, report };
}
const key = (i) => `${i.id}@${i.scope}`;
const has = (items, status, expected) => items.some((i) => i.status === status && (key(i) === expected || i.id === expected));
const describe = (items) => items.filter((i) => i.status !== "pass").map((i) => `${i.status} ${key(i)}: ${i.message} (${i.evidence ?? ""})`);

async function auditFullSite(temp) {
  const dir = scaffoldAndBuild("professional", temp);
  const site = await startSite(dir);
  try {
    const { code, report } = audit(site.url);
    for (const line of describe(report.items)) console.log(`  jane-doe site: ${line}`);
    if (code !== 0 || !report.ok) fail(`the scaffolded Jane Doe site should pass but exited ${code}: ${report.items.filter((i) => i.status === "fail").map(key).join(", ")}`);
    const unexpected = report.items.filter((i) => i.status === "warn" && !ALLOWED_FULL_SITE_WARNINGS.some((a) => a === key(i) || a === i.id));
    if (unexpected.length) fail(`the scaffolded site has warnings outside the allowlist: ${unexpected.map(key).join(", ")}`);
    if (report.summary.pass < MIN_PASSES_FOR_FULL_SITE) fail(`only ${report.summary.pass} checks passed on the full site (expected ${MIN_PASSES_FOR_FULL_SITE}+)`);
    if (report.pages.length < 5) fail(`expected the sitemap to list 5+ pages, audited ${report.pages.join(", ")}`);
  } finally {
    site.stop();
  }
}

async function auditBareSite(temp) {
  const dir = join(temp, "bare-next");
  cpSync(BARE, dir, { recursive: true, filter: (src) => !/node_modules|\.next$/.test(src) });
  run("pnpm", ["install", "--ignore-workspace", "--prefer-offline"], { cwd: dir });
  run("pnpm", ["build"], { cwd: dir, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
  const site = await startSite(dir);
  try {
    const { code, report } = audit(site.url);
    if (code !== 1 || report.ok) fail(`the bare site should fail the audit but exited ${code}`);
    for (const expected of EXPECTED_BARE_FAILURES) if (!has(report.items, "fail", expected)) fail(`bare site: expected a failed ${expected}`);
    for (const expected of EXPECTED_BARE_PASSES) if (!has(report.items, "pass", expected)) fail(`bare site: expected a passing ${expected}`);
    console.log(`  bare site: ${JSON.stringify(report.summary)}`);
  } finally {
    site.stop();
  }
}

const temp = makeTempDir("ck-seo-audit-");
try {
  await auditFullSite(temp);
  await auditBareSite(temp);
} catch (error) {
  fail(`error: ${error.message}`);
} finally {
  if (!process.env.KEEP_TEMP) rmSync(temp, { recursive: true, force: true });
}
if (failures.length) {
  console.error(`\nseo-audit test FAILED:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("\nseo-audit test passed: the Jane Doe site passes, the bare Next app fails on the missing SEO pieces");
