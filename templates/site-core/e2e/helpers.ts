import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { siteConfig } from "../site.config";
import { loadPosts } from "../lib/posts";

export const PHONE_DIGITS = "0100199";
export const posts = loadPosts();
export const post = posts.find((p) => p.updated) ?? posts[0]!;
export const ROUTES = ["/", "/resume", "/projects", "/writing", ...posts.map((p) => `/writing/${p.slug}`)];

/** Maps an absolute url on the configured site origin to the local test server. */
export const toLocal = (url: string, baseURL: string) => url.replace(siteConfig.url, baseURL.replace(/\/$/, ""));

export async function jsonLdNodes(page: Page): Promise<Record<string, any>[]> {
  const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
  return raw.flatMap((text) => {
    const data = JSON.parse(text);
    return data["@graph"] ?? [data];
  });
}

export async function getText(request: APIRequestContext, path: string) {
  const res = await request.get(path);
  expect(res.status(), path).toBe(200);
  return { res, text: await res.text() };
}
