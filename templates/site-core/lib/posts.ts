// Reads content/writing/*.mdx. Drafts are excluded in production.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  /** YYYY-MM-DD */
  date: string;
  /** YYYY-MM-DD, when the post was revised after publishing. */
  updated?: string;
  tags: string[];
  draft: boolean;
}
export interface Post extends PostMeta {
  /** MDX source without the frontmatter. */
  body: string;
  /** The source file name inside content/writing. */
  file: string;
}

export const WRITING_DIR = join(/*turbopackIgnore: true*/ process.cwd(), "content", "writing");
const MDX_EXTENSION = /\.mdx?$/;
const README_FILE = /^readme\.mdx?$/i;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function asDate(value: unknown, field: string, file: string): string {
  const text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? "");
  if (!DATE_ONLY.test(text)) throw new Error(`${file}: frontmatter "${field}" must be YYYY-MM-DD, got "${text}"`);
  return text;
}

function requiredString(data: Record<string, unknown>, field: string, file: string): string {
  const value = data[field];
  if (typeof value !== "string" || !value.trim()) throw new Error(`${file}: frontmatter "${field}" is required`);
  return value;
}

/** URL slug from a file name: accents removed, lowercase, only a-z, 0-9 and hyphens. Empty when nothing usable is left. */
export function slugFromFile(file: string): string {
  return file
    .replace(MDX_EXTENSION, "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function slugOf(file: string): string {
  const slug = slugFromFile(file);
  if (!slug) throw new Error(`content/writing/${file}: the file name has no letters or digits usable in a URL; rename content/writing/${file} to an English-letter name such as my-post.mdx`);
  return slug;
}

/** Parses one post. Throws a message naming the file when frontmatter is missing or malformed. */
export function parsePost(file: string, source: string): Post {
  const { data, content } = matter(source);
  const tags = data["tags"] ?? [];
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== "string")) throw new Error(`${file}: frontmatter "tags" must be a list of strings`);
  return {
    slug: slugOf(file),
    title: requiredString(data, "title", file),
    description: requiredString(data, "description", file),
    date: asDate(data["date"], "date", file),
    ...(data["updated"] === undefined ? {} : { updated: asDate(data["updated"], "updated", file) }),
    tags: tags as string[],
    draft: data["draft"] === true,
    body: content.trim(),
    file,
  };
}

export interface LoadOptions {
  dir?: string;
  includeDrafts?: boolean;
}

function assertUniqueSlugs(posts: Post[], dir: string): void {
  const files = new Map<string, string>();
  for (const post of posts) {
    const earlier = files.get(post.slug);
    if (earlier) throw new Error(`${earlier} and ${post.file} map to the same URL "/writing/${post.slug}"; rename content/writing/${post.file} (in ${dir})`);
    files.set(post.slug, post.file);
  }
}

/** All posts, newest first by publish date. */
export function loadPosts({ dir = WRITING_DIR, includeDrafts = false }: LoadOptions = {}): Post[] {
  const posts = readdirSync(/*turbopackIgnore: true*/ dir)
    .filter((f) => MDX_EXTENSION.test(f) && !README_FILE.test(f))
    .map((f) => parsePost(f, readFileSync(join(/*turbopackIgnore: true*/ dir, f), "utf8")))
    .filter((p) => includeDrafts || !p.draft);
  assertUniqueSlugs(posts, dir);
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}

const isProduction = () => process.env.NODE_ENV === "production";

const cache = new Map<boolean, Post[]>();

/** Memoized per process (and draft setting) so a build reads the folder once, not once per page. Not cached under `next dev`, so new posts show up. */
export function getAllPosts(): Post[] {
  const includeDrafts = !isProduction();
  const cached = cache.get(includeDrafts);
  if (cached) return cached;
  const posts = loadPosts({ includeDrafts });
  if (process.env.NODE_ENV !== "development") cache.set(includeDrafts, posts);
  return posts;
}
export const getPost = (slug: string): Post | undefined => getAllPosts().find((p) => p.slug === slug);
/** The date a post was last changed. */
export const postModified = (post: Pick<PostMeta, "date" | "updated">): string => post.updated ?? post.date;
