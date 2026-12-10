// Starts the production server for the e2e run. Builds first only when there is no build yet,
// so `pnpm test:site` (build, then e2e) does not build twice.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const port = process.env.E2E_PORT;
if (!port) throw new Error("E2E_PORT is not set; run through playwright.config.ts");
if (!existsSync(".next/BUILD_ID")) {
  const built = spawnSync("pnpm", ["exec", "next", "build"], { stdio: "inherit" });
  if (built.status !== 0) process.exit(built.status ?? 1);
}
const server = spawn("pnpm", ["exec", "next", "start", "-p", port], { stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
