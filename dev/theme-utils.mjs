// Shared helpers for the dev scripts that scaffold a theme into a temp folder (test-themes.mjs, render-theme-preview.mjs).
// Dev tooling only: not used by the plugin at runtime.
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, existsSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const THEMES_DIR = join(ROOT, "templates", "site-themes");
const PROFILE = join(ROOT, "fixtures", "jane-doe", "profile.json");
const SCAFFOLD = join(ROOT, "scripts", "dist", "scaffold-site.mjs");
const READY_TIMEOUT_MS = 60_000;
const POLL_MS = 250;

/** Every theme folder with a theme.json, the unstyled fallback included (it is a theme like the others). */
export const listThemes = () => readdirSync(THEMES_DIR).filter((name) => existsSync(join(THEMES_DIR, name, "theme.json"))).sort();

export const makeTempDir = (prefix) => mkdtempSync(join(tmpdir(), prefix));

/** Runs a command, streaming its output; throws on a non-zero exit. */
export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: "inherit", ...options });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed with exit code ${result.status}`);
}

/** Scaffolds Jane Doe with the sample posts, installs and builds. Returns the project folder. */
export function scaffoldAndBuild(theme, parent) {
  const out = join(parent, `site-${theme}`);
  run("node", [SCAFFOLD, "--profile", PROFILE, "--theme", theme, "--out", out, "--with-samples"]);
  run("pnpm", ["install", "--ignore-workspace", "--prefer-offline"], { cwd: out });
  run("pnpm", ["build"], { cwd: out });
  return out;
}

export function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

/** Starts `next start` in a built project and resolves once it answers. */
export async function startSite(dir) {
  const port = await freePort();
  const child = spawn("pnpm", ["exec", "next", "start", "-p", String(port)], { cwd: dir, stdio: "ignore" });
  const url = `http://localhost:${port}`;
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return { url, stop: () => child.kill() };
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  child.kill();
  throw new Error(`site did not start on ${url} within ${READY_TIMEOUT_MS / 1000}s`);
}
