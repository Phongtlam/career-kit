import { describe, expect, it } from "vitest";
import { llmsFullTxt, llmsTxt } from "@/lib/llms";
import { indexMarkdown, postMarkdown, resumeMarkdown } from "@/lib/markdown";
import { loadPosts } from "@/lib/posts";
import { getProfile, getResume } from "@/lib/profile";
import { buildRss } from "@/lib/rss";
import { buildSitemap } from "@/lib/sitemap";
import { siteConfig } from "@/site.config";

const profile = getProfile();
const resume = getResume();
const posts = loadPosts();
const PHONE = "0100199";

describe("llms.txt", () => {
  const text = llmsTxt(profile, siteConfig, posts);
  it("follows the llmstxt.org shape: H1 name, blockquote summary, H2 sections of links", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe("# Jane Doe");
    expect(lines[2]).toMatch(/^> .+/);
    expect(text).toMatch(/^## Pages$/m);
    expect(text).toMatch(/^## Writing$/m);
  });
  it("links the markdown twins, resume.json and every post", () => {
    expect(text).toContain(`(${siteConfig.url}/index.md)`);
    expect(text).toContain(`(${siteConfig.url}/resume.json)`);
    for (const p of posts) expect(text).toContain(`(${siteConfig.url}/writing/${p.slug}.md)`);
  });
});

describe("markdown twins", () => {
  it("index.md leads with the name and includes experience", () => {
    const md = indexMarkdown(profile, siteConfig, posts);
    expect(md.startsWith("# Jane Doe\n")).toBe(true);
    expect(md).toContain("### Staff Frontend Engineer, [Northwind Logistics]");
    expect(md).toContain("Mar 2022 – Present");
  });
  it("resume.md has education and skills", () => {
    const md = resumeMarkdown(resume);
    expect(md).toContain("## Education");
    expect(md).toContain("**Languages:** TypeScript");
  });
  it("post markdown has title, description and body", () => {
    const md = postMarkdown(posts[0]!, siteConfig);
    expect(md).toContain(`# ${posts[0]!.title}`);
    expect(md).toContain(posts[0]!.body.slice(0, 20));
  });
  it("never contains the phone number", () => {
    const all = [llmsFullTxt(profile, resume, siteConfig, posts), indexMarkdown(profile, siteConfig, posts)].join("\n");
    expect(all).not.toContain(PHONE);
  });
  it("llms-full.txt concatenates profile, resume and every post", () => {
    const text = llmsFullTxt(profile, resume, siteConfig, posts);
    expect(text).toContain("## Experience");
    expect(text).toContain("## Education");
    for (const p of posts) expect(text).toContain(`# ${p.title}`);
  });
});

describe("rss", () => {
  const xml = buildRss(siteConfig, posts);
  it("is RSS 2.0 with one item per post", () => {
    expect(xml).toContain('<rss version="2.0"');
    expect(xml.match(/<item>/g)).toHaveLength(posts.length);
  });
  it("escapes markup in titles", () => {
    const tricky = [{ ...posts[0]!, title: "A & <B>" }];
    expect(buildRss(siteConfig, tricky)).toContain("A &amp; &lt;B&gt;");
  });
});

describe("sitemap", () => {
  const map = buildSitemap(siteConfig, posts);
  it("lists every route and every post", () => {
    const urls = map.map((e) => e.url);
    expect(urls).toEqual(expect.arrayContaining([siteConfig.url, `${siteConfig.url}/resume`, `${siteConfig.url}/projects`, `${siteConfig.url}/writing`]));
    for (const p of posts) expect(urls).toContain(`${siteConfig.url}/writing/${p.slug}`);
  });
  it("has lastModified dates that are not all identical and come from content dates", () => {
    const dates = new Set(map.map((e) => String(e.lastModified)));
    expect(dates.size).toBeGreaterThan(1);
    expect(dates.has(String(siteConfig.lastUpdated))).toBe(true);
  });
  it("uses the updated date for a revised post", () => {
    const revised = posts.find((p) => p.updated)!;
    expect(map.find((e) => e.url.endsWith(revised.slug))!.lastModified).toBe(revised.updated);
  });
});
