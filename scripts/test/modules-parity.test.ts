import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as scripts from "../src/lib/modules";
import * as core from "../../templates/site-core/modules/options";

const ROOT = join(__dirname, "..", "..");
const schema = JSON.parse(readFileSync(join(ROOT, "schema", "career-profile.schema.json"), "utf8"));
const siteSchema = (): { properties: { theme: { enum: string[] }; modules: { properties: Record<string, unknown> } } } => {
  const found: unknown[] = [];
  const walk = (node: unknown): void => {
    if (typeof node !== "object" || node === null) return;
    const record = node as Record<string, unknown>;
    const props = record["properties"] as Record<string, unknown> | undefined;
    if (props && "modules" in props && "theme" in props) found.push(record);
    Object.values(record).forEach(walk);
  };
  walk(schema);
  return found[0] as ReturnType<typeof siteSchema>;
};

describe("site-core is the single source for module rules", () => {
  it.each(["MODULE_NAMES", "SCHEDULING_HOSTS", "parseSchedulingUrl", "parseMapStyle", "parseHttpsOrigin", "parseFeedUrl"] as const)("scripts re-export the very same %s", (name) => {
    expect(scripts[name]).toBe(core[name]);
  });

  it("the profile schema lists exactly the module names", () => {
    expect(Object.keys(siteSchema().properties.modules.properties).sort()).toEqual([...core.MODULE_NAMES].sort());
  });

  it("the profile schema's theme enum lists exactly the theme folders", () => {
    const folders = readdirSync(join(ROOT, "templates", "site-themes"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    expect([...siteSchema().properties.theme.enum].sort()).toEqual(folders.sort());
  });
});

describe("moduleOptions rejects what the site would ignore", () => {
  it.each(["http://calendly.com/jane", "https://calendly.com.evil.example/jane", "javascript:alert(1)"])("scheduling %s", (url) => {
    expect(() => scripts.moduleOptions({ scheduling: { url } })).toThrow(/scheduling/);
  });
  it.each(["//evil.example/s.json", "http://tiles.example.org/s.json", "data:application/json,{}"])("map style %s", (style) => {
    expect(() => scripts.moduleOptions({ map: { style } })).toThrow(/style/);
  });
  it.each(["https://cdn.example.org/path", "http://cdn.example.org", "*"])("map host %s", (host) => {
    expect(() => scripts.moduleOptions({ map: { hosts: [host] } })).toThrow(/hosts/);
  });
  it("accepts good values", () => {
    expect(scripts.moduleOptions({ scheduling: { url: "https://cal.com/jane" }, map: { style: "/map-style.json" }, feedImport: { url: "https://x.example/feed" } })).toMatchObject({ scheduling: { url: "https://cal.com/jane" } });
  });
});
