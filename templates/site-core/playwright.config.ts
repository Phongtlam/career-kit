import { execFileSync } from "node:child_process";
import { defineConfig } from "@playwright/test";

// Ask the OS for a free port once, in the main process; workers inherit it through the environment.
const FREE_PORT_SCRIPT = 'const s=require("net").createServer().listen(0,()=>{console.log(s.address().port);s.close()})';
process.env.E2E_PORT ??= execFileSync("node", ["-e", FREE_PORT_SCRIPT]).toString().trim();
const baseURL = `http://localhost:${process.env.E2E_PORT}`;

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  reporter: [["list"]],
  // E2E_CHANNEL=chrome runs against an installed Google Chrome instead of Playwright's bundled Chromium.
  use: { baseURL, ...(process.env.E2E_CHANNEL ? { channel: process.env.E2E_CHANNEL } : {}) },
  webServer: { command: "node e2e/serve.mjs", url: baseURL, timeout: 180_000, reuseExistingServer: false },
});
