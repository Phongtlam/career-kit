import { expect, test } from "@playwright/test";
import { siteConfig } from "../site.config";
import { PHONE_DIGITS, jsonLdNodes, post, ROUTES } from "./helpers";

const person = `${siteConfig.url}/#person`;

test.describe("JSON-LD", () => {
  test("every route has parseable JSON-LD with a Person and WebSite", async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route);
      const nodes = await jsonLdNodes(page);
      const types = nodes.map((n) => n["@type"]);
      expect(types, route).toEqual(expect.arrayContaining(["Person", "WebSite"]));
    }
  });

  test("Person carries the required properties", async ({ page }) => {
    await page.goto("/");
    const p = (await jsonLdNodes(page)).find((n) => n["@type"] === "Person")!;
    expect(p["@id"]).toBe(person);
    expect(p).toMatchObject({ name: "Jane Doe", url: siteConfig.url, jobTitle: expect.any(String), description: expect.any(String) });
    expect(p.sameAs).toEqual(expect.arrayContaining(siteConfig.socials.map((s) => s.url)));
    expect(p.worksFor).toMatchObject({ "@type": "Organization", name: "Northwind Logistics" });
    expect(p.alumniOf.length).toBeGreaterThan(0);
    expect(p.knowsAbout).toContain("TypeScript");
    expect(p.address).toEqual({ "@type": "PostalAddress", addressLocality: "Springfield", addressRegion: "CA", addressCountry: "US" });
  });

  test("home has WebSite and ProfilePage pointing at the person", async ({ page }) => {
    await page.goto("/");
    const nodes = await jsonLdNodes(page);
    const profile = nodes.find((n) => n["@type"] === "ProfilePage")!;
    expect(profile.mainEntity).toEqual({ "@id": person });
    expect(profile.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(nodes.find((n) => n["@type"] === "WebSite")!.publisher).toEqual({ "@id": person });
  });

  test("sub-routes have a BreadcrumbList that starts at Home", async ({ page }) => {
    await page.goto("/resume");
    const crumbs = (await jsonLdNodes(page)).find((n) => n["@type"] === "BreadcrumbList")!;
    expect(crumbs.itemListElement.map((i: any) => [i.position, i.name, i.item])).toEqual([
      [1, "Home", siteConfig.url],
      [2, "Resume", `${siteConfig.url}/resume`],
    ]);
  });

  test("a post has a complete BlogPosting", async ({ page }) => {
    await page.goto(`/writing/${post.slug}`);
    const nodes = await jsonLdNodes(page);
    const blog = nodes.find((n) => n["@type"] === "BlogPosting")!;
    expect(blog).toMatchObject({
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.updated ?? post.date,
      author: { "@id": person },
      publisher: { "@id": person },
      image: `${siteConfig.url}/writing/${post.slug}/opengraph-image`,
      url: `${siteConfig.url}/writing/${post.slug}`,
    });
    expect(blog.mainEntityOfPage).toBeTruthy();
    expect(nodes.find((n) => n["@type"] === "BreadcrumbList")!.itemListElement).toHaveLength(3);
  });

  test("no JSON-LD on any route contains a phone number", async ({ page }) => {
    for (const route of ROUTES) {
      await page.goto(route);
      const raw = (await page.locator('script[type="application/ld+json"]').allTextContents()).join("");
      expect(raw, route).not.toContain(PHONE_DIGITS);
      expect(raw, route).not.toContain("telephone");
    }
  });
});
