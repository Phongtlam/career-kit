import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { post } from "./helpers";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

test.use({ colorScheme: "dark" });

for (const route of ["/", "/resume", "/projects", "/writing", `/writing/${post.slug}`, "/no-such-page"]) {
  test(`dark mode: axe finds no WCAG A/AA violations on ${route}`, async ({ page }) => {
    await page.goto(route);
    expect(await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches)).toBe(true);
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  });
}
