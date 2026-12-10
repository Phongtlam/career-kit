// Fixture sites for the seo-audit tests: a small, fully valid portfolio site served by an in-process http server,
// plus helpers to break one thing at a time. All content is fictional (Jane Doe, example.com).
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

export interface Route {
  status?: number;
  type: string;
  body: string;
  headers?: Record<string, string>;
  /** Served instead of `body` when the request asks for markdown with an Accept header. */
  markdownBody?: string;
}
export type Routes = Record<string, Route>;

const HTML = "text/html; charset=utf-8";
const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "content-security-policy": "default-src 'self'",
  "x-frame-options": "DENY",
};
const DESCRIPTION = "Jane Doe is a staff engineer who builds reliable logistics software and writes about it.";

interface PageOptions {
  site: string;
  path: string;
  title?: string | null;
  description?: string | null;
  canonical?: string | null;
  h1?: number;
  lang?: string | null;
  jsonLd?: string[];
  extraHead?: string;
  body?: string;
  ogType?: string;
}

export function page(o: PageOptions): string {
  const canonical = o.canonical === undefined ? `${o.site}${o.path === "/" ? "" : o.path}` : o.canonical;
  const description = o.description === undefined ? DESCRIPTION : o.description;
  const head = [
    '<meta charSet="utf-8"/>',
    o.title === null ? "" : `<title>${o.title ?? "Jane Doe | Staff engineer"}</title>`,
    description === null ? "" : `<meta name="description" content="${description}"/>`,
    canonical === null ? "" : `<link rel="canonical" href="${canonical}"/>`,
    '<meta property="og:title" content="Jane Doe"/>',
    `<meta property="og:description" content="${DESCRIPTION}"/>`,
    `<meta property="og:image" content="${o.site}/opengraph-image"/>`,
    `<meta property="og:type" content="${o.ogType ?? "profile"}"/>`,
    '<meta name="twitter:card" content="summary_large_image"/>',
    ...(o.jsonLd ?? []).map((json) => `<script type="application/ld+json">${json}</script>`),
    o.extraHead ?? "",
  ].join("\n");
  const h1s = Array.from({ length: o.h1 ?? 1 }, () => "<h1>Jane Doe</h1>").join("");
  const lang = o.lang === null ? "" : ` lang="${o.lang ?? "en"}"`;
  return `<!DOCTYPE html><html${lang}><head>${head}</head><body><main>${h1s}${o.body ?? "<p>Hello.</p>"}</main><script>self.__next_f=["<h1>not a heading</h1>"]</script></body></html>`;
}

const ld = (value: unknown) => JSON.stringify(value);
const personGraph = (site: string) => ({
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Person", "@id": `${site}/#person`, name: "Jane Doe", url: site },
    { "@type": "WebSite", "@id": `${site}/#website`, name: "Jane Doe", url: site },
  ],
});
const profilePage = (site: string) => ld({ "@context": "https://schema.org", "@type": "ProfilePage", mainEntity: { "@id": `${site}/#person` } });
const blogPosting = (site: string) => ld({ "@context": "https://schema.org", "@type": "BlogPosting", headline: "A post", url: `${site}/writing/a-post` });

/** A site that passes every check. `site` is the origin the pages declare in canonicals and the sitemap. */
export function goodSite(site: string): Routes {
  const graph = ld(personGraph(site));
  const md = (path: string) => `<link rel="alternate" type="text/markdown" href="${site}${path}"/><link rel="alternate" type="application/rss+xml" href="${site}/rss.xml"/>`;
  const html = (r: Omit<PageOptions, "site">) => ({ type: HTML, headers: SECURITY_HEADERS, body: page({ site, ...r }) });
  return {
    "/": html({ path: "/", jsonLd: [graph, profilePage(site)], extraHead: md("/index.md") }),
    "/resume": html({ path: "/resume", jsonLd: [graph], extraHead: md("/resume.md"), body: '<img src="/me.png" alt="Portrait of Jane"/><img src="/rule.png" alt=""/>' }),
    "/writing/a-post": html({ path: "/writing/a-post", ogType: "article", jsonLd: [graph, blogPosting(site)], extraHead: md("/writing/a-post.md") }),
    "/robots.txt": { type: "text/plain", body: `User-Agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n` },
    "/sitemap.xml": {
      type: "application/xml",
      body: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${site}</loc></url><url><loc>${site}/resume</loc></url><url><loc>${site}/writing/a-post</loc></url></urlset>`,
    },
    "/llms.txt": { type: "text/plain", body: `# Jane Doe\n\n> ${DESCRIPTION}\n\n## Pages\n\n- [Resume](${site}/resume.md): resume\n` },
    "/llms-full.txt": { type: "text/plain", body: `# Jane Doe\n\n> ${DESCRIPTION}\n\n## Experience\n` },
    "/index.md": { type: "text/markdown; charset=utf-8", body: "# Jane Doe\n\nHello.\n" },
    "/resume.md": { type: "text/markdown; charset=utf-8", body: "# Jane Doe\n\nResume.\n" },
    "/writing/a-post.md": { type: "text/markdown; charset=utf-8", body: "# A post\n\nBody.\n" },
    "/resume.json": { type: "application/json", body: ld({ basics: { name: "Jane Doe", email: "jane@example.com" }, work: [{ name: "Northwind Logistics", position: "Engineer", startDate: "2020-01-01" }] }) },
    "/rss.xml": { type: "application/rss+xml", body: '<?xml version="1.0"?><rss version="2.0"><channel><title>Jane Doe</title><link>https://example.com</link><item><title>A post</title></item></channel></rss>' },
  };
}

export interface Served {
  origin: string;
  requests: string[];
  close: () => Promise<void>;
}

/** Serves a route table on a free local port; unknown paths answer 404. */
export async function serve(routes: Routes): Promise<Served> {
  const requests: string[] = [];
  const server: Server = createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0]!;
    requests.push(path);
    const route = routes[path];
    if (!route) {
      res.writeHead(404, { "content-type": HTML }).end("<h1>Not found</h1>");
      return;
    }
    const wantsMarkdown = (req.headers.accept ?? "").includes("text/markdown") && route.markdownBody !== undefined;
    res.writeHead(route.status ?? 200, { "content-type": wantsMarkdown ? "text/markdown" : route.type, ...route.headers }).end(wantsMarkdown ? route.markdownBody : route.body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { origin: `http://127.0.0.1:${port}`, requests, close: () => new Promise((resolve) => server.close(() => resolve())) };
}
