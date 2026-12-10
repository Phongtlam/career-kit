import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { llmsTxt } from "../lib/llms";
import type { Profile } from "../lib/profile";
import { buildRss } from "../lib/rss";
import type { SiteConfig } from "../lib/site-config-types";
import { loadExternalPosts, parseFeedCache } from "../modules/feed-import/external";

const config: SiteConfig = {
  url: "https://example.com",
  name: "Jane Doe",
  title: "Engineer",
  description: "Builds things.",
  locale: "en",
  socials: [],
  theme: "fallback",
  modules: { timeline: false, map: false, feedImport: true, scheduling: false },
  aiCrawlers: "allow",
  lastUpdated: "2024-01-01",
};
const profile: Profile = { basics: { name: "Jane Doe" } };
const good = { title: "Elsewhere post", url: "https://medium.example/p/1", date: "2024-03-05", description: "About things." };
const cache = (items: unknown[]) => JSON.stringify({ url: "https://medium.example/feed", fetchedAt: "2024-03-06T00:00:00Z", items });

describe("parseFeedCache", () => {
  it("returns valid items marked external", () => {
    expect(parseFeedCache(cache([good]))).toEqual([{ ...good, external: true }]);
  });
  it("re-sanitizes a hand-edited cache: bad links dropped, markup stripped", () => {
    const items = parseFeedCache(cache([{ ...good, url: "javascript:alert(1)" }, { ...good, title: "<b>Bold</b><script>x()</script> title", url: "https://medium.example/p/2" }]));
    expect(items.map((i) => i.title)).toEqual(["Bold title"]);
  });
  it.each(["", "not json", "[]", "{}", '{"items":"nope"}', '{"items":[null,1,"x"]}'])("returns [] for %s", (text) => {
    expect(parseFeedCache(text)).toEqual([]);
  });
});

describe("loadExternalPosts", () => {
  const dir = mkdtempSync(join(tmpdir(), "ck-feed-"));
  writeFileSync(join(dir, "feed-cache.json"), cache([good]));
  it("reads the cache when feedImport is enabled", () => {
    expect(loadExternalPosts(config, dir)).toHaveLength(1);
  });
  it("ignores the cache when feedImport is off", () => {
    expect(loadExternalPosts({ ...config, modules: { ...config.modules, feedImport: false } }, dir)).toEqual([]);
  });
  it("returns [] when there is no cache file", () => {
    expect(loadExternalPosts(config, join(dir, "missing"))).toEqual([]);
  });
});

describe("llms.txt and RSS with external posts", () => {
  const external = [{ ...good, external: true as const }];
  it("lists external posts under Elsewhere with absolute external links", () => {
    const text = llmsTxt(profile, config, [], external);
    expect(text).toContain("## Elsewhere");
    expect(text).toContain("- [Elsewhere post](https://medium.example/p/1): About things.");
  });
  it("has no Elsewhere section when there are no external posts", () => {
    expect(llmsTxt(profile, config, [])).not.toContain("Elsewhere");
    expect(llmsTxt(profile, config, [], [])).not.toContain("Elsewhere");
  });
  it("keeps external posts out of rss.xml", () => {
    expect(buildRss(config, [])).not.toContain("medium.example");
  });
});
