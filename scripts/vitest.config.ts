import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Themes import shared helpers from site-core as "@/..." (components/theme-kit).
  resolve: { alias: { "@": fileURLToPath(new URL("../templates/site-core", import.meta.url)) } },
  test: { include: ["test/**/*.test.ts"] },
});
