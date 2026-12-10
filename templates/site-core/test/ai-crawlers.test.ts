import { describe, expect, it } from "vitest";
import { SEARCH_AND_ANSWER, TRAINING, buildRobots } from "@/lib/ai-crawlers";
import { siteConfig } from "@/site.config";

const agents = (rule: { userAgent?: string | string[] }) => [rule.userAgent ?? []].flat();
const rules = (mode: "allow" | "block-training") => {
  const robots = buildRobots({ ...siteConfig, aiCrawlers: mode });
  return { robots, list: [robots.rules].flat() };
};

describe("buildRobots", () => {
  it("allow mode permits every crawler with a single wildcard rule", () => {
    const { list } = rules("allow");
    expect(list).toEqual([{ userAgent: "*", allow: "/" }]);
  });

  it("links the sitemap with an absolute url", () => {
    expect(rules("allow").robots.sitemap).toBe(`${siteConfig.url}/sitemap.xml`);
  });

  it("block-training disallows every training crawler", () => {
    const blocked = rules("block-training").list.filter((r) => r.disallow === "/").flatMap(agents);
    expect(blocked).toEqual(expect.arrayContaining(["GPTBot", "CCBot", "Google-Extended", "anthropic-ai", "ClaudeBot", "Bytespider"]));
    expect(blocked.sort()).toEqual([...TRAINING].sort());
  });

  it("block-training still allows search and answer crawlers and everyone else", () => {
    const { list } = rules("block-training");
    const allowed = list.filter((r) => r.allow === "/").flatMap(agents);
    expect(allowed).toEqual(expect.arrayContaining(["*", "OAI-SearchBot", "ChatGPT-User", "Claude-SearchBot", "Claude-User", "PerplexityBot"]));
  });

  it("never lists a crawler as both training and search", () => {
    expect(TRAINING.filter((a) => SEARCH_AND_ANSWER.includes(a))).toEqual([]);
  });

  it("classifies PerplexityBot as search, not training", () => {
    expect(SEARCH_AND_ANSWER).toContain("PerplexityBot");
    expect(TRAINING).not.toContain("PerplexityBot");
  });
});
