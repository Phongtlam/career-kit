import { expect, test } from "@playwright/test";
import { siteConfig } from "../site.config";
import { ROUTES, getText, posts } from "./helpers";

const stripSlash = (url: string) => url.replace(/\/$/, "");

test.describe("sitemap", () => {
  test("lists every route and every post with a lastmod", async ({ request }) => {
    const { text } = await getText(request, "/sitemap.xml");
    const urls = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => stripSlash(m[1]!));
    for (const route of ROUTES) expect(urls).toContain(stripSlash(`${siteConfig.url}${route === "/" ? "" : route}`));
    expect([...text.matchAll(/<lastmod>/g)]).toHaveLength(urls.length);
  });

  test("lastmod values are real dates and not all identical", async ({ request }) => {
    const { text } = await getText(request, "/sitemap.xml");
    const dates = [...text.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]!);
    for (const d of dates) expect(d).toMatch(/^\d{4}-\d{2}-\d{2}/);
    expect(new Set(dates).size).toBeGreaterThan(1);
    expect(dates).not.toContain(new Date().toISOString().slice(0, 10));
  });

  test("does not list drafts", async ({ request }) => {
    const { text } = await getText(request, "/sitemap.xml");
    expect(text).not.toContain("draft-notes-on-testing");
    expect(posts.length).toBeGreaterThan(0);
  });
});

test.describe("metadata on every route", () => {
  for (const route of ROUTES) {
    test(`${route}: absolute canonical, og:image, twitter card, markdown or rss alternate`, async ({ page }) => {
      await page.goto(route);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical, "canonical").toMatch(/^https?:\/\//);
      expect(stripSlash(canonical!)).toBe(stripSlash(`${siteConfig.url}${route === "/" ? "" : route}`));
      expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toMatch(/^https?:\/\/.+\/opengraph-image/);
      expect(await page.locator('meta[name="twitter:card"]').getAttribute("content")).toBe("summary_large_image");
      expect(await page.locator('meta[name="twitter:creator"]').getAttribute("content")).toBe(`@${siteConfig.twitter}`);
      expect(await page.locator('link[rel="alternate"][type="application/rss+xml"]').count()).toBeGreaterThan(0);
      expect(await page.locator('link[rel="alternate"][type="application/json"][href$="/resume.json"]').count()).toBe(1);
      // Machine files are found through head links and conventions, not visible footer links.
      expect(await page.locator('footer a[href$="/llms.txt"], footer a[href$="/resume.json"], footer a[href$="/rss.xml"]').count()).toBe(0);
      await expect(page.locator("html")).toHaveAttribute("lang", siteConfig.locale);
    });
  }

  test("home links its markdown twin and posts are articles", async ({ page }) => {
    await page.goto("/");
    expect(await page.locator('link[rel="alternate"][type="text/markdown"]').getAttribute("href")).toBe(`${siteConfig.url}/index.md`);
    expect(await page.locator('meta[property="og:type"]').getAttribute("content")).toBe("profile");
    await page.goto(`/writing/${posts[0]!.slug}`);
    expect(await page.locator('meta[property="og:type"]').getAttribute("content")).toBe("article");
    expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toContain(`/writing/${posts[0]!.slug}/opengraph-image`);
  });

  test("rel=me links exist for every social profile", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page.locator('link[rel="me"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
    expect(hrefs).toEqual(expect.arrayContaining(siteConfig.socials.map((s) => s.url)));
  });

  test("OG images are PNGs for home and each post", async ({ request }) => {
    for (const path of ["/opengraph-image", ...posts.map((p) => `/writing/${p.slug}/opengraph-image`)]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      expect(res.headers()["content-type"]).toBe("image/png");
    }
  });

  test("an unknown route is a 404 page with the theme's not-found content", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
