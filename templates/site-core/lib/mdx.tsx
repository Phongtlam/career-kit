// Safe MDX for posts. A post is content, not code: raw <script>, <iframe>, <meta http-equiv=refresh>, <form>, <style>, ... are removed
// at compile time, JSX attributes are limited to a short allow-list, and import/export lines and {expressions} are never evaluated.
// Standard Markdown (headings, emphasis, lists, tables, code, images, links) and a few harmless HTML tags still work.
import type { ComponentProps, ReactNode } from "react";

interface MdxNode {
  type: string;
  name?: string | null;
  url?: string;
  attributes?: MdxAttribute[];
  children?: MdxNode[];
}
interface MdxAttribute {
  type: string;
  name?: string;
  value?: unknown;
}

const JSX_NODES = new Set(["mdxJsxFlowElement", "mdxJsxTextElement"]);
/** Nodes that run code (import/export, {expressions}) or inject raw HTML: always removed. */
const REMOVED_NODES = new Set(["mdxjsEsm", "mdxFlowExpression", "mdxTextExpression", "html"]);
const ALLOWED_TAGS = new Set([
  "a", "abbr", "b", "blockquote", "br", "caption", "code", "del", "details", "div", "em", "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6",
  "hr", "i", "img", "ins", "kbd", "li", "mark", "ol", "p", "pre", "q", "s", "small", "span", "strong", "sub", "summary", "sup", "table", "tbody",
  "td", "tfoot", "th", "thead", "tr", "u", "ul",
]);
const ALLOWED_ATTRIBUTES = new Set(["href", "src", "alt", "title", "id", "className", "width", "height", "loading", "colSpan", "rowSpan", "start", "open", "lang", "dir"]);
const URL_ATTRIBUTES = new Set(["href", "src"]);
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const SAFE_SCHEME = /^(?:https?|mailto|tel):/i;

/** True for http(s), mailto, tel and scheme-less (relative, #anchor) urls. */
export function isSafeUrl(url: string): boolean {
  const cleaned = url.replace(/[\u0000- ]/g, "");
  return !SCHEME.test(cleaned) || SAFE_SCHEME.test(cleaned);
}

function cleanAttributes(attributes: MdxAttribute[] | undefined): MdxAttribute[] {
  return (attributes ?? []).filter((a) => {
    if (a.type !== "mdxJsxAttribute" || !a.name || !ALLOWED_ATTRIBUTES.has(a.name)) return false;
    if (typeof a.value !== "string" && a.value !== null && a.value !== undefined) return false;
    return !URL_ATTRIBUTES.has(a.name) || (typeof a.value === "string" && isSafeUrl(a.value));
  });
}

/** A hand-written <a> to another site gets rel="noopener noreferrer" (Markdown links get it from SafeLink). */
function withExternalRel(node: MdxNode, attributes: MdxAttribute[]): MdxAttribute[] {
  const href = attributes.find((a) => a.name === "href")?.value;
  if (node.name !== "a" || typeof href !== "string" || !/^https?:/i.test(href)) return attributes;
  return [...attributes, { type: "mdxJsxAttribute", name: "rel", value: "noopener noreferrer" }];
}

function isAllowed(node: MdxNode): boolean {
  if (REMOVED_NODES.has(node.type)) return false;
  if (JSX_NODES.has(node.type)) return node.name === null || ALLOWED_TAGS.has(node.name ?? "");
  return true;
}

function sanitizeChildren(node: MdxNode): void {
  node.children = (node.children ?? []).filter(isAllowed);
  for (const child of node.children) {
    if (JSX_NODES.has(child.type)) child.attributes = withExternalRel(child, cleanAttributes(child.attributes));
    if (typeof child.url === "string" && !isSafeUrl(child.url)) child.url = "#";
    sanitizeChildren(child);
  }
}

/** Remark plugin: runs on the Markdown/MDX syntax tree before anything is compiled to JavaScript. */
export function remarkSafeMdx() {
  return (tree: MdxNode) => sanitizeChildren(tree);
}

const isExternal = (href: string | undefined) => /^https?:/i.test(href ?? "");

function SafeLink({ href, children, ...rest }: ComponentProps<"a"> & { children?: ReactNode }) {
  // eslint-disable-next-line jsx-a11y/anchor-has-content
  return (
    <a {...rest} href={href} {...(isExternal(href) ? { rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}

export const mdxComponents = { a: SafeLink };
export const mdxOptions = { remarkPlugins: [remarkSafeMdx] };
