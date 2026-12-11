import { describe, expect, it } from "vitest";
import { homeMetadata, pageMetadata, postMetadata, rootMetadata } from "@/lib/metadata";
import { loadPosts } from "@/lib/posts";
import { siteConfig } from "@/site.config";

describe("metadata", () => {
  it("root sets metadataBase from the site url and a title template", () => {
    const m = rootMetadata(siteConfig);
    expect((m.metadataBase as URL).origin).toBe(siteConfig.url);
    expect((m.title as { template: string }).template).toBe("%s | Jane Doe");
  });
  it("home has a canonical of / and is a profile", () => {
    const m = homeMetadata(siteConfig);
    expect(m.alternates?.canonical).toBe("/");
    expect((m.openGraph as { type: string }).type).toBe("profile");
  });
  it("every page links its markdown twin, the RSS feed and resume.json", () => {
    const m = pageMetadata(siteConfig, { path: "/resume", title: "Resume", markdownPath: "/resume.md" });
    expect(m.alternates?.types).toMatchObject({
      "text/markdown": "/resume.md", "application/rss+xml": "/rss.xml", "application/json": "/resume.json",
    });
  });
  it("posts are articles with their own og image and a canonical", () => {
    const post = loadPosts()[0]!;
    const m = postMetadata(siteConfig, post);
    expect(m.alternates?.canonical).toBe(`/writing/${post.slug}`);
    expect((m.openGraph as { type: string }).type).toBe("article");
    expect(JSON.stringify(m.openGraph)).toContain(`/writing/${post.slug}/opengraph-image`);
  });
  it("sets the twitter card and creator", () => {
    const m = pageMetadata(siteConfig, { path: "/" });
    expect(m.twitter).toMatchObject({ card: "summary_large_image", creator: "@janedoe_example" });
  });
  it("omits twitter:creator when no handle is configured", () => {
    const { twitter: _t, ...noTwitter } = siteConfig;
    expect(pageMetadata(noTwitter, { path: "/" }).twitter).not.toHaveProperty("creator");
  });
});
