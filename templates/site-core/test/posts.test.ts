import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { getAllPosts, loadPosts, parsePost, postModified } from "@/lib/posts";
import { postPath } from "@/lib/urls";

const dirWith = (files: Record<string, string>) => {
  const dir = mkdtempSync(join(tmpdir(), "ck-posts-"));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
};
const post = (extra = "") => `---\ntitle: "T"\ndescription: "D"\ndate: "2025-01-02"\ntags: ["a"]\n${extra}---\n\nBody text.\n`;

describe("posts", () => {
  it("parses frontmatter and strips it from the body", () => {
    const p = parsePost("hello.mdx", post());
    expect(p).toMatchObject({ slug: "hello", title: "T", description: "D", date: "2025-01-02", tags: ["a"], draft: false, body: "Body text." });
  });

  it("accepts unquoted YAML dates", () => {
    expect(parsePost("a.mdx", "---\ntitle: T\ndescription: D\ndate: 2025-03-04\n---\nx").date).toBe("2025-03-04");
  });

  it("names the file when a required field is missing", () => {
    expect(() => parsePost("broken.mdx", "---\ntitle: T\n---\nx")).toThrow(/broken\.mdx.*description/);
  });

  it("excludes drafts unless asked", () => {
    const dir = dirWith({ "a.mdx": post(), "b.mdx": post("draft: true\n") });
    expect(loadPosts({ dir }).map((p) => p.slug)).toEqual(["a"]);
    expect(loadPosts({ dir, includeDrafts: true }).map((p) => p.slug)).toEqual(["a", "b"]);
  });

  it("ignores a README in the writing folder", () => {
    const dir = dirWith({ "README.md": "# How to add posts", "a.mdx": post() });
    expect(loadPosts({ dir }).map((p) => p.slug)).toEqual(["a"]);
  });

  it("sorts newest first", () => {
    const dir = dirWith({ "old.mdx": post(), "new.mdx": post().replace("2025-01-02", "2025-05-06") });
    expect(loadPosts({ dir }).map((p) => p.slug)).toEqual(["new", "old"]);
  });

  it("uses updated over date as the modified date", () => {
    expect(postModified({ date: "2025-01-01", updated: "2025-02-02" })).toBe("2025-02-02");
    expect(postModified({ date: "2025-01-01" })).toBe("2025-01-01");
  });
});

describe("post slugs (K1)", () => {
  it("derives an ASCII slug from an accented file name", () => {
    expect(parsePost("Café Ünïcode_Post.mdx", post()).slug).toBe("cafe-unicode-post");
  });
  it("throws a clear error when the file name has no ASCII letters or digits", () => {
    expect(() => parsePost("日本語.mdx", post())).toThrow(/rename content\/writing\/日本語\.mdx/);
  });
  it("throws when two files map to the same slug", () => {
    const dir = dirWith({ "café.mdx": post(), "cafe.mdx": post() });
    expect(() => loadPosts({ dir })).toThrow(/same url.*rename content\/writing\//is);
  });
  it("encodes post paths for safety", () => {
    expect(postPath("a b")).toBe("/writing/a%20b");
  });
});

describe("getAllPosts memoization (K9)", () => {
  it("reads the writing folder once per process in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    try {
      expect(getAllPosts()).toBe(getAllPosts());
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
