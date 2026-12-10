// Checks a theme's theme.json against the shape in templates/site-core/theme/manifest.ts. Used by scaffold-site (before copying a
// theme), by the theme tests and by dev/check-themes.mjs, so a malformed manifest fails in `pnpm check`, not in a user's site.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ThemeManifest } from "../../../templates/site-core/theme/manifest";
import { MODULE_NAMES } from "./modules";

export type { ThemeManifest };

const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every((v) => typeof v === "string");
const isText = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";

/** Everything wrong with a manifest, as readable lines; empty when it is valid. `folder` is the theme's directory (name and preview checks). */
export function themeManifestProblems(manifest: unknown, folder: string, folderName: string): string[] {
  if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) return ["theme.json must be a JSON object"];
  const m = manifest as Record<string, unknown>;
  const problems: string[] = [];
  if (m["name"] !== folderName) problems.push(`name must equal the folder name "${folderName}", got ${JSON.stringify(m["name"])}`);
  if (!isText(m["description"])) problems.push("description must be a non-empty string");
  if (m["title"] !== undefined && !isText(m["title"])) problems.push("title must be a non-empty string");
  if (m["bestFor"] !== undefined && !isStringArray(m["bestFor"])) problems.push("bestFor must be an array of strings");
  if (m["preview"] !== undefined && (!isText(m["preview"]) || !existsSync(join(folder, m["preview"])))) problems.push(`preview must name an existing file in the theme folder, got ${JSON.stringify(m["preview"])}`);
  const modules = m["supportedModules"];
  if (!isStringArray(modules)) problems.push("supportedModules must be an array of module names");
  else {
    const unknown = modules.filter((name) => !(MODULE_NAMES as readonly string[]).includes(name));
    if (unknown.length) problems.push(`supportedModules lists unknown module(s): ${unknown.join(", ")} (known: ${MODULE_NAMES.join(", ")})`);
    if (new Set(modules).size !== modules.length) problems.push("supportedModules lists a module twice");
  }
  return problems;
}
