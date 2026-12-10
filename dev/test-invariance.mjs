// Usage: node dev/test-invariance.mjs   (also run by `pnpm test:themes`)
// Theme-switch invariance (spec success criterion 3): scaffold Jane Doe with every theme, build, serve and fetch the SEO and agent
// outputs. They must be byte-identical across themes, because themes change presentation only and core owns all metadata.
// KEEP_TEMP=1 keeps the temp folders.
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { listThemes, makeTempDir, scaffoldAndBuild, startSite } from "./theme-utils.mjs";

const FILES = ["/llms.txt", "/llms-full.txt", "/resume.json", "/robots.txt", "/sitemap.xml", "/rss.xml", "/index.md", "/resume.md"];
const HTML_PAGES = ["/", "/resume"];
const POST_URL_PATTERN = /\/writing\/([a-z0-9-]+)</;
const META_KEYS = ["og:url", "og:title", "og:description", "description", "twitter:title", "twitter:description", "twitter:card", "twitter:creator"];
const JSON_LD_PATTERN = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
const META_TAG_PATTERN = /<meta\s[^>]*>/g;
const CANONICAL_PATTERN = /<link\s[^>]*rel="canonical"[^>]*>/g;
const ATTRIBUTE_PATTERN = /([a-zA-Z:-]+)="([^"]*)"/g;

const attributes = (tag) => Object.fromEntries([...tag.matchAll(ATTRIBUTE_PATTERN)].map((m) => [m[1], m[2]]));

/** The JSON-LD blocks and the canonical, og:url, title, description and twitter metadata of one HTML page. */
export function pageMetadata(html) {
  const jsonLd = [...html.matchAll(JSON_LD_PATTERN)].map((m) => m[1]);
  const canonical = (html.match(CANONICAL_PATTERN) ?? []).map((tag) => `canonical=${attributes(tag).href}`);
  const meta = (html.match(META_TAG_PATTERN) ?? []).map(attributes).flatMap((attrs) => {
    const key = attrs.property ?? attrs.name;
    return META_KEYS.includes(key) ? [`${key}=${attrs.content}`] : [];
  });
  return [...canonical, ...meta.sort(), ...jsonLd.map((block, i) => `ld+json[${i}]=${block}`)].join("\n");
}

async function fetchText(base, path) {
  const res = await fetch(base + path);
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return res.text();
}

/** Every artifact compared across themes, keyed by a readable name. */
export async function collectArtifacts(base) {
  const artifacts = {};
  for (const path of FILES) artifacts[path] = await fetchText(base, path);
  const slug = artifacts["/sitemap.xml"].match(POST_URL_PATTERN)?.[1];
  if (!slug) throw new Error("sitemap.xml lists no post to compare");
  artifacts[`/writing/${slug}.md`] = await fetchText(base, `/writing/${slug}.md`);
  for (const path of [...HTML_PAGES, `/writing/${slug}`]) artifacts[`${path} (head metadata + JSON-LD)`] = pageMetadata(await fetchText(base, path));
  return artifacts;
}

function unifiedDiff(a, b, labelA, labelB, scratch) {
  writeFileSync(join(scratch, "a"), a);
  writeFileSync(join(scratch, "b"), b);
  const result = spawnSync("diff", ["-u", "--label", labelA, "--label", labelB, join(scratch, "a"), join(scratch, "b")], { encoding: "utf8" });
  return result.stdout;
}

/** Returns null when all themes match, else a printable report of the first differing artifact. */
export function firstMismatch(byTheme, scratch) {
  const [baseTheme, ...others] = Object.keys(byTheme);
  for (const name of Object.keys(byTheme[baseTheme])) {
    for (const theme of others) {
      if (byTheme[theme][name] !== byTheme[baseTheme][name]) {
        return `${name} differs between ${baseTheme} and ${theme}\n${unifiedDiff(byTheme[baseTheme][name], byTheme[theme][name], `${baseTheme}:${name}`, `${theme}:${name}`, scratch)}`;
      }
    }
  }
  return null;
}

async function startSiteFor(theme, temp, servers) {
  const site = await startSite(scaffoldAndBuild(theme, temp));
  servers.push(site);
  return site;
}

async function main() {
  const themes = listThemes();
  const temp = makeTempDir("ck-invariance-");
  const servers = [];
  try {
    const byTheme = {};
    for (const theme of themes) {
      console.log(`\n== build: ${theme}`);
      const site = await startSiteFor(theme, temp, servers);
      byTheme[theme] = await collectArtifacts(site.url);
    }
    const mismatch = firstMismatch(byTheme, temp);
    if (mismatch) {
      console.error(`\nINVARIANCE FAILED: ${mismatch}`);
      return 1;
    }
    console.log(`\ninvariance ok: ${Object.keys(byTheme[themes[0]]).length} artifacts byte-identical across ${themes.join(", ")}`);
    return 0;
  } catch (error) {
    console.error(`INVARIANCE ERROR: ${error.message}`);
    return 1;
  } finally {
    for (const server of servers) server.stop();
    if (!process.env.KEEP_TEMP) rmSync(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main();
