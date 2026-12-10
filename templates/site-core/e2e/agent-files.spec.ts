import { expect, test } from "@playwright/test";
import { siteConfig } from "../site.config";
import { llmsFormat } from "../lib/seo-rules";
import { PHONE_DIGITS, getText, post, posts, toLocal } from "./helpers";

test.describe("llms.txt", () => {
  test("follows the llmstxt.org format", async ({ request }) => {
    const { res, text } = await getText(request, "/llms.txt");
    expect(res.headers()["content-type"]).toContain("text/plain");
    expect(text.startsWith("# Jane Doe\n")).toBe(true);
    expect(llmsFormat(text, true).ok).toBe(true);
    expect(text).toMatch(/^## .+/m);
  });

  test("every link in it resolves", async ({ request, baseURL }) => {
    const { text } = await getText(request, "/llms.txt");
    const links = [...text.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1]!);
    expect(links.length).toBeGreaterThanOrEqual(5);
    for (const link of links) {
      expect(link.startsWith(siteConfig.url), link).toBe(true);
      const res = await request.get(toLocal(link, baseURL!));
      expect(res.status(), link).toBe(200);
    }
  });

  test("llms-full.txt contains the profile, resume and every post", async ({ request }) => {
    const { text } = await getText(request, "/llms-full.txt");
    expect(text).toContain("## Experience");
    expect(text).toContain("## Education");
    for (const p of posts) expect(text).toContain(`# ${p.title}`);
    expect(text).not.toContain(PHONE_DIGITS);
  });
});

test.describe("markdown twins", () => {
  for (const path of ["/index.md", "/resume.md", `/writing/${post.slug}.md`]) {
    test(`${path} is text/markdown with a heading`, async ({ request }) => {
      const { res, text } = await getText(request, path);
      expect(res.headers()["content-type"]).toContain("text/markdown");
      expect(text).toMatch(/^# .+/);
      expect(text).not.toContain("<html");
      expect(text).not.toContain(PHONE_DIGITS);
    });
  }

  test("a post twin carries its body text", async ({ request }) => {
    const { text } = await getText(request, `/writing/${post.slug}.md`);
    expect(text).toContain(post.body.slice(0, 30));
  });

  test("a draft is not published", async ({ request }) => {
    expect((await request.get("/writing/draft-notes-on-testing.md")).status()).toBe(404);
    expect((await request.get("/writing/draft-notes-on-testing")).status()).toBe(404);
  });
});

test.describe("/resume.json", () => {
  test("is JSON Resume with basics and work, without a phone or x-careerkit", async ({ request }) => {
    const { res, text } = await getText(request, "/resume.json");
    expect(res.headers()["content-type"]).toContain("application/json");
    const resume = JSON.parse(text);
    expect(resume.basics.name).toBe("Jane Doe");
    expect(Array.isArray(resume.work)).toBe(true);
    expect(resume.work.length).toBeGreaterThan(0);
    for (const job of resume.work) expect(job).toMatchObject({ name: expect.any(String), position: expect.any(String), startDate: expect.any(String) });
    expect(resume.basics.phone).toBeUndefined();
    expect(text).not.toContain(PHONE_DIGITS);
    expect(text).not.toContain("x-careerkit");
    expect(text).not.toContain("100 Example Street");
  });
});

test.describe("rss", () => {
  test("is RSS 2.0 with published posts only", async ({ request }) => {
    const { res, text } = await getText(request, "/rss.xml");
    expect(res.headers()["content-type"]).toContain("rss+xml");
    expect(text).toContain('<rss version="2.0"');
    for (const p of posts) expect(text).toContain(`${siteConfig.url}/writing/${p.slug}`);
    expect(text).not.toContain("Draft Notes on Testing");
  });
});

test.describe("robots.txt", () => {
  test("allows everything and links the sitemap in allow mode", async ({ request }) => {
    test.skip(siteConfig.aiCrawlers !== "allow", "site is built in block-training mode; covered by unit tests");
    const { text } = await getText(request, "/robots.txt");
    expect(text).toMatch(/User-Agent: \*\s+Allow: \//i);
    expect(text).toContain(`Sitemap: ${siteConfig.url}/sitemap.xml`);
    expect(text).not.toMatch(/Disallow: \//);
  });
});
