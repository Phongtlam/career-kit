import { expect, test } from "@playwright/test";
import { buildCsp } from "../lib/csp";
import { siteConfig } from "../site.config";

test("every page sends the Content-Security-Policy built from the enabled modules", async ({ request }) => {
  for (const path of ["/", "/resume", "/writing", "/llms.txt"]) {
    const res = await request.get(path);
    expect(res.headers()["content-security-policy"], path).toBe(buildCsp(siteConfig));
  }
});

test("every page sends the other security headers", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["strict-transport-security"]).toContain("max-age=63072000");
});

test("the default policy forbids frames and third-party hosts unless a module needs them", async ({ request }) => {
  const csp = (await request.get("/")).headers()["content-security-policy"] ?? "";
  if (!siteConfig.modules.scheduling) expect(csp).toContain("frame-src 'none'");
  if (!siteConfig.modules.map) expect(csp).not.toContain("blob:");
  expect(csp).toContain("default-src 'self'");
});

test("pages load and hydrate without a CSP violation", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/content security policy/i.test(message.text())) violations.push(message.text());
  });
  for (const path of ["/", "/resume", "/writing"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  expect(violations).toEqual([]);
});
