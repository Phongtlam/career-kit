import { describe, expect, it } from "vitest";
import { llmsFullTxt, llmsTxt } from "@/lib/llms";
import { indexMarkdown, mdText, mdUrl, postMarkdown, resumeMarkdown } from "@/lib/markdown";
import type { Post } from "@/lib/posts";
import type { JsonResume, Profile } from "@/lib/profile";
import { buildRss } from "@/lib/rss";
import type { SiteConfig } from "@/lib/site-config-types";

const config: SiteConfig = {
  url: "https://example.com",
  name: "Jane Doe",
  title: "Engineer",
  description: "Builds things.",
  locale: "en",
  socials: [{ network: "Evil ](https://evil.example)", url: "https://example.com/a b)(x" }],
  theme: "fallback",
  modules: { timeline: false, map: false, feedImport: false, scheduling: false },
  aiCrawlers: "allow",
};
const INJECTION = "Hi ](https://evil.example/x) <img src=x onerror=alert(1)>\n## Heading";

describe("mdText", () => {
  it("escapes link, html and emphasis syntax", () => {
    expect(mdText("a [b](c) <d> *e* _f_ `g` \\h")).toBe("a \\[b\\]\\(c\\) \\<d\\> \\*e\\* \\_f\\_ \\`g\\` \\\\h");
  });
  it("flattens newlines so text cannot start a new block", () => {
    expect(mdText("one\n## two\r\n- three")).toBe("one ## two - three");
  });
  it.each(["# h", "> q", "- item"])("escapes a leading block marker in %s", (text) => {
    expect(mdText(text).startsWith("\\")).toBe(true);
  });
});

describe("mdUrl", () => {
  it("percent-encodes spaces, parentheses and angle brackets", () => {
    expect(mdUrl("https://example.com/a b(c)<d>")).toBe("https://example.com/a%20b%28c%29%3Cd%3E");
  });
  it("replaces a javascript: or data: url", () => {
    expect(mdUrl("javascript:alert(1)")).toBe("#");
    expect(mdUrl("data:text/html,x")).toBe("#");
  });
  it("keeps https, mailto and relative urls", () => {
    expect(mdUrl("mailto:a@b.example")).toBe("mailto:a@b.example");
    expect(mdUrl("/resume.md")).toBe("/resume.md");
  });
});

describe("generated markdown with crafted profile strings", () => {
  const profile: Profile = {
    basics: { name: INJECTION, label: INJECTION, summary: INJECTION, email: "a_b@example.com" },
    work: [{ name: INJECTION, position: INJECTION, url: "https://example.com/x y)", startDate: "2020-01", highlights: [INJECTION] }],
    projects: [{ name: INJECTION, description: INJECTION, url: "https://example.com/p)(", highlights: [INJECTION] }],
  };
  const resume = { ...profile, education: [{ institution: INJECTION, studyType: "BSc", area: INJECTION }], skills: [{ name: INJECTION, keywords: [INJECTION] }] } as JsonResume;
  const post: Post = { slug: "p", title: INJECTION, description: INJECTION, date: "2024-01-01", tags: [], draft: false, body: "Body", file: "p.mdx" };
  const outputs = () => ({
    index: indexMarkdown(profile, config, [post]),
    resume: resumeMarkdown(resume),
    post: postMarkdown(post, config),
    llms: llmsTxt(profile, config, [post], [{ title: INJECTION, url: "https://medium.example/a b)", date: "2024-01-01", description: INJECTION, external: true }]),
    full: llmsFullTxt(profile, resume, config, [post]),
  });

  it.each(Object.keys(outputs()))("%s has no live injected link, html tag or extra heading", (name) => {
    const text = (outputs() as Record<string, string>)[name]!;
    expect(text).not.toContain("](https://evil.example");
    expect(text).not.toMatch(/(^|[^\\])<img/);
    expect(text.split("\n").filter((l) => /^## Heading/.test(l))).toEqual([]);
  });
  it("keeps link destinations free of raw spaces and parentheses", () => {
    const { index, llms } = outputs();
    expect(index).toContain("](https://example.com/x%20y%29)");
    expect(llms).toContain("(https://medium.example/a%20b%29)");
  });
});

describe("llms.txt summary (K11)", () => {
  const profile: Profile = { basics: { name: "Jane Doe", summary: "First sentence here is long enough. Second sentence follows." } };
  it("includes the full summary after the description line when they differ", () => {
    const text = llmsTxt(profile, { ...config, description: "First sentence here is long enough." }, []);
    expect(text).toContain("Second sentence follows.");
  });
  it("does not repeat a summary identical to the description", () => {
    const same: Profile = { basics: { name: "Jane Doe", summary: "Builds things." } };
    expect(llmsTxt(same, config, []).match(/Builds things\./g)).toHaveLength(1);
  });
  it("keeps the full summary when the description was truncated", () => {
    const long = `${"word ".repeat(60)}end.`;
    const text = llmsTxt({ basics: { name: "Jane Doe", summary: long } }, { ...config, description: `${"word ".repeat(30).trim()}…` }, []);
    expect(text).toContain("end.");
  });
});

describe("rss urls", () => {
  it("escapes link and guid urls", () => {
    const post: Post = { slug: "a", title: "T", description: "D", date: "2024-01-01", tags: [], draft: false, body: "", file: "a.mdx" };
    const xml = buildRss({ ...config, url: "https://example.com/?a=1&b=2" }, [post]);
    expect(xml).not.toMatch(/<(link|guid[^>]*)>[^<]*&(?!amp;)/);
  });
  it("omits lastBuildDate when there are no dates (K10)", () => {
    expect(buildRss(config, [])).not.toContain("lastBuildDate");
  });
});
