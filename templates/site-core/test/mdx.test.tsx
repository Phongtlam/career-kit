import { readFileSync } from "node:fs";
import { join } from "node:path";
import { compileMDX } from "next-mdx-remote/rsc";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { parsePost } from "@/lib/posts";
import { mdxComponents, mdxOptions } from "@/lib/mdx";

const FIXTURE = "malicious-post.mdx";
async function render(source: string): Promise<string> {
  const { content } = await compileMDX({ source, components: mdxComponents, options: { mdxOptions } });
  return renderToStaticMarkup(content);
}
const malicious = async () => render(parsePost(FIXTURE, readFileSync(join(__dirname, "fixtures", FIXTURE), "utf8")).body);

describe("post MDX is sanitized (P3)", () => {
  it.each(["<script", "<iframe", "<meta", "<base", "<form", "<input", "<object", "<embed", "<style", "<link rel=\"stylesheet\""])("renders no %s element", async (tag) => {
    expect(await malicious()).not.toContain(tag);
  });
  it("renders no javascript: or data: url and no inline event handler or style", async () => {
    const html = await malicious();
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toMatch(/href="data:/i);
    expect(html).not.toMatch(/\son[a-z]+=/i);
    expect(html).not.toContain("style=");
  });
  it("never evaluates expressions or imports", async () => {
    const html = await malicious();
    expect(html).not.toContain("SECRET_TOKEN");
    expect(html).not.toContain("node:fs");
  });
  it("keeps standard markdown, safe links and code", async () => {
    const html = await malicious();
    expect(html).toContain("<strong>markdown</strong>");
    expect(html).toContain('href="/resume"');
    expect(html).toContain("kept text");
    expect(html).toContain("not executed");
  });
  it("marks external links noopener noreferrer", async () => {
    expect(await malicious()).toMatch(/<a [^>]*href="https:\/\/other\.example\/x"[^>]*rel="noopener noreferrer"|<a [^>]*rel="noopener noreferrer"[^>]*href="https:\/\/other\.example\/x"/);
  });
});
