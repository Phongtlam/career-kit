import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { post } from "./helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

for (const route of ["/", "/resume", "/projects", "/writing", `/writing/${post.slug}`, "/no-such-page"]) {
  test(`axe finds no WCAG A/AA violations on ${route}`, async ({ page }) => {
    await page.goto(route);
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  });
}

test("each page has exactly one h1, a skip link and a main landmark", async ({ page }) => {
  for (const route of ["/", "/resume", "/projects", "/writing", `/writing/${post.slug}`]) {
    await page.goto(route);
    await expect(page.locator("h1"), route).toHaveCount(1);
    await expect(page.locator('a[href="#main"]'), route).toHaveCount(1);
    await expect(page.locator("main#main"), route).toHaveCount(1);
  }
});
