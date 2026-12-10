// Usage: node dev/test-leak-site.mjs   (pnpm test:privacy)
// Scaffolds a crafted, fictional profile whose phone and email are hidden on the site, builds the site, and checks that
//   1. no hidden value is in site.config.ts, data, public, .next/server or any route body (pages, llms.txt, .md twins, RSS, JSON, sitemap);
//   2. a malicious post in content/writing renders without script, iframe, meta refresh or javascript: links;
//   3. a post with a non-ASCII file name is served;
//   4. the build made no request to any host other than localhost (a non-Latin name must not trigger font downloads).
// KEEP_TEMP=1 keeps the temp folder. Dev tooling only.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, makeTempDir, run, startSite } from "./theme-utils.mjs";

const HIDDEN = [/0100199/, /010[-. )]*0199/, /hidden-contact/i, /hidden-contact%40/i, /wa\.me\/1555/];
const ROUTES = ["/", "/resume", "/projects", "/writing", "/llms.txt", "/llms-full.txt", "/index.md", "/resume.md", "/resume.json", "/rss.xml", "/sitemap.xml", "/robots.txt", "/404-probe"];
const DANGEROUS_IN_POST = [/<script[^>]*>\s*alert\(/i, /<iframe/i, /http-equiv/i, /href="javascript:/i, /<form/i, /<base /i, /\sonclick=/i, /SECRET_TOKEN/];
const FIXTURE_PROFILE = join(ROOT, "fixtures", "jane-doe", "profile.json");
const MALICIOUS_POST = join(ROOT, "templates", "site-core", "test", "fixtures", "malicious-post.mdx");
const TOOLING_HOST = "registry.npmjs.org";
const failures = [];
const fail = (message) => failures.push(message);

function craftedProfile() {
  const profile = JSON.parse(readFileSync(FIXTURE_PROFILE, "utf8"));
  profile.basics.name = "山田 Jane Doe";
  profile.basics.phone = "+1 555 010 0199";
  profile.basics.email = "hidden-contact@private.example";
  profile.basics.summary = "Reach me on (555) 010-0199 or hidden-contact@private.example any time. Second sentence follows here with 555.010.0199 again.";
  profile.basics.label = "Engineer; call 555-010-0199";
  profile.basics.profiles = [
    { network: "Email", url: "mailto:hidden-contact@private.example" },
    { network: "WhatsApp", url: "https://wa.me/15550100199" },
    { network: "GitHub", username: "janedoe-example", url: "https://github.com/janedoe-example" },
  ];
  profile["x-careerkit"] = { ...profile["x-careerkit"], privacy: { phone: { site: false, resumeJson: false }, email: { site: false, resumeJson: false } } };
  return profile;
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else yield full;
  }
}

function scanFiles(root, folders) {
  for (const folder of folders) {
    const dir = join(root, folder);
    if (!existsSync(dir)) continue;
    for (const file of walk(dir)) {
      if (/\.(png|ico|woff2?|map|jpg)$/.test(file)) continue;
      const text = readFileSync(file, "latin1");
      for (const re of HIDDEN) if (re.test(text)) fail(`${file.slice(root.length + 1)} matches ${re}`);
    }
  }
}

async function scanRoutes(base, slugs) {
  for (const path of [...ROUTES, ...slugs.map((s) => `/writing/${s}`), ...slugs.map((s) => `/writing/${s}.md`)]) {
    const response = await fetch(`${base}${path}`);
    const body = await response.text();
    for (const re of HIDDEN) if (re.test(body)) fail(`route ${path} matches ${re}`);
    if (path.startsWith("/writing/malicious") && !path.endsWith(".md")) {
      if (response.status !== 200) fail(`${path} returned ${response.status}`);
      for (const re of DANGEROUS_IN_POST) if (re.test(body)) fail(`malicious post renders ${re}`);
    }
  }
  const unicode = await fetch(`${base}/writing/cafe-notes`);
  if (unicode.status !== 200) fail(`/writing/cafe-notes returned ${unicode.status} (non-ASCII file name)`);
}

const temp = makeTempDir("ck-leak-site-");
try {
  const profilePath = join(temp, "profile.json");
  writeFileSync(profilePath, JSON.stringify(craftedProfile(), null, 2));
  const out = join(temp, "site");
  run("node", [join(ROOT, "scripts", "dist", "scaffold-site.mjs"), "--profile", profilePath, "--theme", "professional", "--out", out, "--with-samples"]);
  const posts = join(out, "content", "writing");
  mkdirSync(posts, { recursive: true });
  copyFileSync(MALICIOUS_POST, join(posts, "malicious.mdx"));
  const sample = readdirSync(posts).find((f) => f.endsWith(".mdx") && f !== "malicious.mdx");
  writeFileSync(join(posts, "café-notes.mdx"), readFileSync(join(posts, sample), "utf8"));
  run("pnpm", ["install", "--ignore-workspace", "--prefer-offline"], { cwd: out });
  const networkLog = join(temp, "network.log");
  writeFileSync(networkLog, "");
  const guard = join(ROOT, "dev", "offline-guard.mjs");
  // Run next directly: pnpm itself talks to the npm registry, which is not what is being checked.
  run(join(out, "node_modules", ".bin", "next"), ["build"], { cwd: out, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", CK_NETWORK_LOG: networkLog, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ""} --import ${guard}`.trim() } });

  // Next's own upgrade check talks to the npm registry when it detects an agent session; that is tooling, not site content.
  const external = readFileSync(networkLog, "utf8").split("\n").filter((host) => host && host !== TOOLING_HOST);
  if (external.length) fail(`build contacted external hosts: ${[...new Set(external)].join(", ")}`);
  scanFiles(out, ["data", "public", ".next/server", ".next/static"]);
  for (const file of ["site.config.ts"]) for (const re of HIDDEN) if (re.test(readFileSync(join(out, file), "utf8"))) fail(`${file} matches ${re}`);

  const site = await startSite(out);
  try {
    await scanRoutes(site.url, ["malicious"]);
  } finally {
    site.stop();
  }
} catch (error) {
  fail(`error: ${error.message}`);
} finally {
  if (!process.env.KEEP_TEMP) rmSync(temp, { recursive: true, force: true });
}
if (failures.length) {
  console.error(`\nprivacy leak test FAILED:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log("\nprivacy leak test passed: no hidden value in any file or route, safe MDX, offline build");
