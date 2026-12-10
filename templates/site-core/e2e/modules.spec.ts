// The optional modules, exercised on a scaffold with them switched on (pnpm test:modules). Every test skips itself when its module is
// off, so this file is harmless in the regular theme runs.
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { siteConfig } from "../site.config";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const enabled = siteConfig.modules;
const options = siteConfig.moduleOptions ?? {};
const readJson = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const work: { name: string; position: string; startDate: string }[] = readJson("data/profile.public.json").work ?? [];
const MAP_SETTLED = /^(loaded|unavailable)$/;
const WIDE = { width: 1280, height: 800 };
const NARROW = { width: 390, height: 800 };

const cssOf = (page: Page, selector: string, property: string) => page.locator(selector).first().evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);

test.describe("timeline", () => {
  test.skip(!enabled.timeline, "timeline module is off");

  test("lists every role as an ordered list, oldest first, with a years axis", async ({ page }) => {
    await page.goto("/");
    const items = page.locator("ol.ck-timeline-track > li");
    await expect(items).toHaveCount(work.length);
    const years = await page.locator(".ck-timeline-year time").allTextContents();
    expect(years).toEqual([...years].sort());
    await expect(page.locator("ol.ck-timeline-track")).toHaveAccessibleName(/career timeline/i);
    await expect(items.first()).toContainText([...work].sort((a, b) => a.startDate.localeCompare(b.startDate))[0]!.position);
  });

  test("every entry is reachable with the keyboard and shows role, company and dates", async ({ page }) => {
    await page.goto("/");
    const items = page.locator("ol.ck-timeline-track > li");
    await items.first().focus();
    for (let index = 0; index < work.length; index += 1) {
      await expect(items.nth(index)).toBeFocused();
      await expect(items.nth(index).locator(".ck-timeline-role")).not.toBeEmpty();
      await expect(items.nth(index).locator(".ck-timeline-company")).not.toBeEmpty();
      await expect(items.nth(index).locator(".ck-timeline-dates")).toContainText(/\d{4}/);
      await page.keyboard.press("Tab");
    }
  });

  test("scrolls sideways with snapping on wide screens and stacks on narrow ones", async ({ page }) => {
    await page.setViewportSize(WIDE);
    await page.goto("/");
    expect(await cssOf(page, "ol.ck-timeline-track", "flex-direction")).toBe("row");
    expect(await cssOf(page, "ol.ck-timeline-track", "scroll-snap-type")).toContain("x");
    await page.setViewportSize(NARROW);
    expect(await cssOf(page, "ol.ck-timeline-track", "flex-direction")).toBe("column");
  });

  test("uses no canvas and no script of its own", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".ck-timeline canvas, .ck-timeline script")).toHaveCount(0);
  });
});

test.describe("map", () => {
  test.skip(!enabled.map, "map module is off");
  const places = options.map?.places ?? [];

  test("renders the places as a list and as a static SVG world map", async ({ page }) => {
    await page.goto("/");
    expect(places.length).toBeGreaterThanOrEqual(2);
    await expect(page.locator("ul.ck-map-list > li")).toHaveCount(places.length);
    await expect(page.locator("ul.ck-map-list")).toContainText(places[0]!.name);
    const svg = page.locator("svg.ck-map-svg");
    await expect(svg).toHaveAttribute("role", "img");
    await expect(svg).toHaveAccessibleName(new RegExp(places[0]!.name));
    await expect(svg.locator("circle.ck-map-dot")).toHaveCount(places.length);
    expect(((await svg.locator("path.ck-map-land").getAttribute("d")) ?? "").length).toBeGreaterThan(5000);
  });

  test("makes no third-party request, and loads MapLibre only after the section scrolls into view", async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const foreign: string[] = [];
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (!request.url().startsWith(origin) && !request.url().startsWith("data:") && !request.url().startsWith("blob:")) foreign.push(request.url());
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.setViewportSize(WIDE);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const frame = page.locator(".ck-map-frame");
    if (options.map?.style) {
      await expect(frame).toHaveAttribute("data-map-state", "idle");
      const before = scripts.length;
      await frame.scrollIntoViewIfNeeded();
      await expect(frame).toHaveAttribute("data-map-state", MAP_SETTLED);
      expect(scripts.length).toBeGreaterThan(before);
    } else {
      await expect(frame).toHaveCount(0);
    }
    expect(foreign).toEqual([]);
  });
});

test.describe("feed import", () => {
  test.skip(!enabled.feedImport, "feed import module is off");
  const cache: { items: { title: string; url: string; date: string }[] } = (() => {
    try {
      return readJson("data/feed-cache.json");
    } catch {
      return { items: [] };
    }
  })();

  test("lists imported posts on /writing, each marked external and linking out", async ({ page }) => {
    test.skip(cache.items.length === 0, "no feed cache");
    await page.goto("/writing");
    const items = page.locator('[data-external="true"]');
    await expect(items).toHaveCount(cache.items.length);
    for (const [index, item] of cache.items.entries()) {
      await expect(items.nth(index).locator(".ck-external-badge")).toHaveText("External");
      await expect(items.nth(index).getByRole("link", { name: new RegExp(item.title) })).toHaveAttribute("href", item.url);
    }
  });

  test("gives imported posts no local page, markdown twin, RSS entry or sitemap entry", async ({ request }) => {
    test.skip(cache.items.length === 0, "no feed cache");
    const host = new URL(cache.items[0]!.url).hostname;
    expect((await request.get("/writing/small-pull-requests")).status()).toBe(404);
    expect(await (await request.get("/rss.xml")).text()).not.toContain(host);
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain(host);
    expect(await (await request.get("/index.md")).text()).not.toContain(host);
  });

  test("lists them under Elsewhere in llms.txt as external links", async ({ request }) => {
    test.skip(cache.items.length === 0, "no feed cache");
    const text = await (await request.get("/llms.txt")).text();
    expect(text).toContain("## Elsewhere");
    for (const item of cache.items) expect(text).toContain(`[${item.title}](${item.url})`);
  });
});

test.describe("scheduling", () => {
  test.skip(!enabled.scheduling, "scheduling module is off");

  test("loads the embed only after a click, from the configured host", async ({ page }) => {
    const url = new URL(options.scheduling!.url!);
    await page.route(`${url.origin}/**`, (route) => route.abort());
    const requested: string[] = [];
    page.on("request", (request) => requested.push(request.url()));
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("iframe")).toHaveCount(0);
    expect(requested.some((u) => u.startsWith(url.origin))).toBe(false);
    await page.getByRole("button", { name: "Book a time" }).click();
    const frame = page.locator("iframe.ck-scheduling-frame");
    await expect(frame).toHaveCount(1);
    expect(new URL((await frame.getAttribute("src"))!).hostname).toBe(url.hostname);
    await expect(frame).toHaveAttribute("title", "Book a time");
  });

  test("offers a plain link to the same page for visitors who prefer not to embed", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /open it in a new page/i })).toHaveAttribute("href", options.scheduling!.url!);
  });
});

const anyModule = Object.values(enabled).some(Boolean);
for (const scheme of ["light", "dark"] as const) {
  test.describe(`axe with modules on (${scheme})`, () => {
    test.skip(!anyModule, "no module is on");
    test.use({ colorScheme: scheme });
    for (const route of ["/", "/writing"]) {
      test(`${route} has no WCAG A/AA violations`, async ({ page }) => {
        await page.goto(route);
        if (enabled.scheduling && route === "/") await page.getByRole("button", { name: "Book a time" }).waitFor();
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
      });
    }
  });
}
