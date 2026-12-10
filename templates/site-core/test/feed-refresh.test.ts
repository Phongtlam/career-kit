import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { feedUrlFrom, readCapped, readSiteConfig, refresh } from "../modules/feed-import/refresh.mjs";

const configSource = (options: unknown) =>
  `// Generated\nimport type { SiteConfig } from "./lib/site-config-types";\n\nexport const siteConfig: SiteConfig = ${JSON.stringify({ name: "Jane", modules: { feedImport: true }, moduleOptions: options }, null, 2)};\n`;
const RSS = `<rss version="2.0"><channel><item><title>Hi</title><link>https://medium.example/p/1</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate><description>Desc</description></item></channel></rss>`;

function project(options: unknown) {
  const dir = mkdtempSync(join(tmpdir(), "ck-refresh-"));
  writeFileSync(join(dir, "site.config.ts"), configSource(options));
  mkdirSync(join(dir, "data"));
  return dir;
}
const NOW = () => new Date("2024-03-06T00:00:00Z");

describe("readSiteConfig / feedUrlFrom", () => {
  it("reads the generated site.config.ts without a TypeScript loader", () => {
    expect(readSiteConfig(configSource({ feedImport: { url: "https://medium.example/feed" } })).moduleOptions.feedImport.url).toBe("https://medium.example/feed");
  });
  it("rejects a non-http feed url", () => {
    expect(feedUrlFrom({ moduleOptions: { feedImport: { url: "file:///etc/passwd" } } })).toBeUndefined();
    expect(feedUrlFrom({}, "https://a.example/feed")).toBe("https://a.example/feed");
  });
});

describe("refresh", () => {
  it("writes the cache from the fetched feed", async () => {
    const cwd = project({ feedImport: { url: "https://medium.example/feed" } });
    const result = await refresh({ cwd, fetchText: async () => RSS, now: NOW });
    expect(result.status).toBe(0);
    const cache = JSON.parse(readFileSync(join(cwd, "data", "feed-cache.json"), "utf8"));
    expect(cache).toMatchObject({ url: "https://medium.example/feed", fetchedAt: "2024-03-06T00:00:00.000Z", items: [{ title: "Hi", date: "2024-03-05" }] });
  });
  it("keeps the existing cache and exits 0 when the fetch fails", async () => {
    const cwd = project({ feedImport: { url: "https://medium.example/feed" } });
    writeFileSync(join(cwd, "data", "feed-cache.json"), '{"items":[]}');
    const result = await refresh({ cwd, fetchText: async () => Promise.reject(new Error("timeout")) });
    expect(result).toMatchObject({ status: 0 });
    expect(result.message).toContain("kept the existing cache");
    expect(readFileSync(join(cwd, "data", "feed-cache.json"), "utf8")).toBe('{"items":[]}');
  });
  it("does not create a cache when the first fetch fails", async () => {
    const cwd = project({ feedImport: { url: "https://medium.example/feed" } });
    await refresh({ cwd, fetchText: async () => Promise.reject(new Error("offline")) });
    expect(existsSync(join(cwd, "data", "feed-cache.json"))).toBe(false);
  });
  it("exits 2 when no feed url is configured", async () => {
    expect((await refresh({ cwd: project({}), fetchText: async () => RSS })).status).toBe(2);
  });
});

describe("readCapped (P8)", () => {
  const streamOf = (chunks: string[]) => new Response(new ReadableStream({ start(c) { for (const chunk of chunks) c.enqueue(new TextEncoder().encode(chunk)); c.close(); } }));
  it("returns the text of a small body", async () => {
    expect(await readCapped(streamOf(["ab", "cd"]), 10)).toBe("abcd");
  });
  it("stops reading and throws once the byte cap is passed", async () => {
    await expect(readCapped(streamOf(["aaaaa", "bbbbb", "ccccc"]), 8)).rejects.toThrow(/larger than/);
  });
});
