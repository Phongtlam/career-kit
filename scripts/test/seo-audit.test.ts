import { afterEach, describe, expect, it, vi } from "vitest";
import { execute } from "../src/lib/cli";
import { auditSite, isLocalHost, type AuditItem, type AuditReport } from "../src/lib/seo-run";
import { parseHtml } from "../src/lib/seo-html";
import { main } from "../src/seo-audit";
import { goodSite, page, serve, type Routes, type Served } from "./seo-fixtures";

const SITE = "https://example.com";
let running: Served | undefined;
afterEach(async () => {
  await running?.close();
  running = undefined;
});

/** Serves `routes` (the good site with `change` applied) and audits it. */
async function audit(change: (routes: Routes) => void = () => {}, options: { pages?: string[]; site?: string } = {}): Promise<AuditReport> {
  const routes = goodSite(options.site ?? SITE);
  change(routes);
  running = await serve(routes);
  return auditSite({ url: running.origin, pages: options.pages });
}
const find = (report: AuditReport, id: string, scope?: string): AuditItem => {
  const found = report.items.find((i) => i.id === id && (scope === undefined || i.scope === scope));
  if (!found) throw new Error(`no item ${id} ${scope ?? ""}: ${report.items.map((i) => `${i.id}@${i.scope}`).join(", ")}`);
  return found;
};
const failing = (report: AuditReport) => report.items.filter((i) => i.status === "fail").map((i) => `${i.id}@${i.scope}`);

describe("parseHtml", () => {
  it("reads title, lang, metas, links, headings and images, ignoring script bodies and comments", () => {
    const parsed = parseHtml(
      `<html lang="en"><head><title>A &amp; B</title><meta name="description" content="d"><link rel="canonical" href="https://example.com/x"></head>` +
        `<body><!-- <h1>no</h1> --><h1>One</h1><script>"<h1>x</h1>"</script><img src="a.png"><img src='b.png' alt='B'></body></html>`,
    );
    expect(parsed.lang).toBe("en");
    expect(parsed.title).toBe("A & B");
    expect(parsed.metas).toContainEqual({ key: "description", content: "d" });
    expect(parsed.links).toContainEqual({ rel: "canonical", type: undefined, href: "https://example.com/x" });
    expect(parsed.h1Count).toBe(1);
    expect(parsed.images).toEqual([{ src: "a.png", alt: undefined }, { src: "b.png", alt: "B" }]);
  });

  it("collects JSON-LD script bodies", () => {
    expect(parseHtml('<script type="application/ld+json">{"a":1}</script><script>var x</script>').jsonLd).toEqual(['{"a":1}']);
  });
});

describe("isLocalHost", () => {
  it("accepts localhost, 127.0.0.1 and ::1 only", () => {
    expect(["localhost", "127.0.0.1", "[::1]", "app.localhost"].every(isLocalHost)).toBe(true);
    expect(isLocalHost("example.com")).toBe(false);
  });
});

describe("a complete site", () => {
  it("passes every check with no failure", async () => {
    const report = await audit();
    expect(failing(report)).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.summary.fail).toBe(0);
    expect(report.summary.pass).toBeGreaterThan(30);
  });

  it("also passes when the pages declare the audited origin itself", async () => {
    const routes: Routes = {};
    running = await serve(routes);
    Object.assign(routes, goodSite(running.origin));
    expect(failing(await auditSite({ url: running.origin }))).toEqual([]);
  });

  it("gives identical reports on two runs", async () => {
    const routes = goodSite(SITE);
    running = await serve(routes);
    const first = JSON.stringify(await auditSite({ url: running.origin }));
    expect(JSON.stringify(await auditSite({ url: running.origin }))).toBe(first);
  });

  it("every item has an id, a scope, a status and a message, and non-passing items carry a fix hint", async () => {
    const report = await audit((r) => delete r["/llms.txt"]);
    for (const i of report.items) {
      expect(i.id && i.scope && i.message).toBeTruthy();
      if (i.status !== "pass") expect(i.fix, i.id).toBeTruthy();
    }
  });
});

describe("a local build without a home canonical", () => {
  it("takes the declared origin from the sitemap, so its URLs are same-origin and its pages are crawled", async () => {
    const report = await audit((r) => (r["/"]!.body = page({ site: SITE, path: "/", canonical: null, jsonLd: [JSON.stringify({ "@graph": [{ "@type": "Person" }, { "@type": "WebSite" }, { "@type": "ProfilePage" }] })] })));
    expect(find(report, "sitemap.same-origin").status).toBe("pass");
    expect(report.siteOrigin).toBe(SITE);
    expect(report.pages).toContain("/resume");
    expect(find(report, "page.canonical", "/").status).toBe("fail");
  });
});

describe("robots.txt", () => {
  it("fails when robots.txt is missing", async () => {
    const report = await audit((r) => delete r["/robots.txt"]);
    expect(find(report, "robots.present").status).toBe("fail");
    expect(report.ok).toBe(false);
  });

  it("fails when there is no Sitemap line", async () => {
    const report = await audit((r) => (r["/robots.txt"]!.body = "User-Agent: *\nAllow: /\n"));
    expect(find(report, "robots.sitemap").status).toBe("fail");
  });

  it("treats an allow-all group as an explicit AI crawler policy", async () => {
    expect(find(await audit(), "robots.ai-policy")).toMatchObject({ status: "pass", evidence: expect.stringContaining("allow") });
  });

  it("treats named training crawlers as an explicit policy", async () => {
    const report = await audit((r) => (r["/robots.txt"]!.body += "\nUser-Agent: GPTBot\nDisallow: /\n"));
    expect(find(report, "robots.ai-policy")).toMatchObject({ status: "pass", evidence: expect.stringContaining("GPTBot") });
  });

  it("fails when everything is blocked", async () => {
    const report = await audit((r) => (r["/robots.txt"]!.body = "User-Agent: *\nDisallow: /\nSitemap: https://example.com/sitemap.xml\n"));
    expect(find(report, "robots.ai-policy").status).toBe("fail");
  });

  it("warns when robots.txt says nothing about AI crawlers or access", async () => {
    const report = await audit((r) => (r["/robots.txt"]!.body = "User-Agent: *\nDisallow: /private\nSitemap: https://example.com/sitemap.xml\n"));
    expect(find(report, "robots.ai-policy").status).toBe("warn");
  });
});

describe("sitemap.xml", () => {
  it("fails when it is missing", async () => {
    expect(find(await audit((r) => delete r["/sitemap.xml"]), "sitemap.valid").status).toBe("fail");
  });

  it("fails when it is not a urlset", async () => {
    expect(find(await audit((r) => (r["/sitemap.xml"]!.body = "<html>nope</html>")), "sitemap.valid").status).toBe("fail");
  });

  it("fails when a URL is on another origin and does not fetch it", async () => {
    const report = await audit((r) => (r["/sitemap.xml"]!.body = r["/sitemap.xml"]!.body.replace("</urlset>", "<url><loc>https://other.example.org/x</loc></url></urlset>")));
    expect(find(report, "sitemap.same-origin")).toMatchObject({ status: "fail", evidence: expect.stringContaining("other.example.org") });
    expect(running!.requests).not.toContain("/x");
  });
});

describe("llms.txt", () => {
  it("fails when llms.txt is missing", async () => {
    expect(find(await audit((r) => delete r["/llms.txt"]), "llms.present").status).toBe("fail");
  });

  it("fails without an H1 or without a > summary", async () => {
    expect(find(await audit((r) => (r["/llms.txt"]!.body = "Jane\n\n> s\n")), "llms.format").status).toBe("fail");
    expect(find(await audit((r) => (r["/llms.txt"]!.body = "# Jane\n\nno summary\n")), "llms.format").status).toBe("fail");
  });

  it("warns, not fails, when llms-full.txt is missing", async () => {
    const report = await audit((r) => delete r["/llms-full.txt"]);
    expect(find(report, "llms-full.present").status).toBe("warn");
    expect(report.ok).toBe(true);
  });
});

describe("page checks", () => {
  const home = (report: AuditReport, id: string) => find(report, id, "/");
  const setHome = (html: string) => (r: Routes) => (r["/"]!.body = html);

  it("fails a missing <title>", async () => {
    expect(home(await audit(setHome(page({ site: SITE, path: "/", title: null }))), "page.title").status).toBe("fail");
  });

  it("warns on a description that is too short and fails a missing one", async () => {
    expect(home(await audit(setHome(page({ site: SITE, path: "/", description: "Short." }))), "page.description").status).toBe("warn");
    expect(home(await audit(setHome(page({ site: SITE, path: "/", description: null }))), "page.description").status).toBe("fail");
  });

  it("fails a missing, relative or non-self canonical", async () => {
    expect(home(await audit(setHome(page({ site: SITE, path: "/", canonical: null }))), "page.canonical").status).toBe("fail");
    expect(home(await audit(setHome(page({ site: SITE, path: "/", canonical: "/" }))), "page.canonical").status).toBe("fail");
    const other = await audit(setHome(page({ site: SITE, path: "/", canonical: `${SITE}/resume` })));
    expect(home(other, "page.canonical")).toMatchObject({ status: "fail", evidence: expect.stringContaining("/resume") });
  });

  it("fails zero or two <h1> and a missing lang attribute", async () => {
    expect(home(await audit(setHome(page({ site: SITE, path: "/", h1: 0 }))), "page.h1").status).toBe("fail");
    expect(home(await audit(setHome(page({ site: SITE, path: "/", h1: 2 }))), "page.h1").status).toBe("fail");
    expect(home(await audit(setHome(page({ site: SITE, path: "/", lang: null }))), "page.lang").status).toBe("fail");
  });

  it("fails missing Open Graph or Twitter tags", async () => {
    const bare = '<html lang="en"><head><title>T</title></head><body><h1>x</h1></body></html>';
    const report = await audit(setHome(bare));
    expect(home(report, "page.og").status).toBe("fail");
    expect(home(report, "page.twitter").status).toBe("fail");
  });

  it("fails JSON-LD that does not parse, and a home page without Person and WebSite", async () => {
    const broken = await audit(setHome(page({ site: SITE, path: "/", jsonLd: ["{not json"] })));
    expect(home(broken, "page.jsonld").status).toBe("fail");
    const noPerson = await audit(setHome(page({ site: SITE, path: "/", jsonLd: [JSON.stringify({ "@type": "WebSite" })] })));
    expect(home(noPerson, "page.jsonld")).toMatchObject({ status: "fail", message: expect.stringContaining("Person") });
  });

  it("requires BlogPosting on article pages", async () => {
    const report = await audit((r) => (r["/writing/a-post"]!.body = page({ site: SITE, path: "/writing/a-post", ogType: "article", jsonLd: [JSON.stringify({ "@type": "Person" })] })));
    expect(find(report, "page.jsonld", "/writing/a-post").status).toBe("fail");
  });

  it("fails ProfilePage that is on neither the home page nor the resume page", async () => {
    const report = await audit((r) => (r["/"]!.body = page({ site: SITE, path: "/", jsonLd: [JSON.stringify({ "@graph": [{ "@type": "Person" }, { "@type": "WebSite" }] })] })));
    expect(find(report, "jsonld.profilepage").status).toBe("fail");
  });

  it("fails an image without an alt attribute but accepts an empty one", async () => {
    const report = await audit((r) => (r["/resume"]!.body = page({ site: SITE, path: "/resume", body: '<img src="/a.png">' })));
    expect(find(report, "page.images-alt", "/resume").status).toBe("fail");
    expect(find(report, "page.images-alt", "/").status).toBe("pass");
  });

  it("fails a page that answers 404", async () => {
    const report = await audit((r) => (r["/resume"]!.status = 404));
    expect(find(report, "page.fetch", "/resume").status).toBe("fail");
  });
});

describe("agent files", () => {
  it("fails an advertised markdown twin that does not exist", async () => {
    const report = await audit((r) => delete r["/index.md"]);
    expect(find(report, "page.markdown-twin", "/").status).toBe("fail");
  });

  it("fails an advertised twin that is served as HTML", async () => {
    const report = await audit((r) => (r["/index.md"]!.type = "text/html"));
    expect(find(report, "page.markdown-twin", "/").status).toBe("fail");
  });

  it("accepts Accept: text/markdown negotiation when no twin is advertised", async () => {
    const report = await audit((r) => {
      r["/"]!.body = page({ site: SITE, path: "/", jsonLd: [JSON.stringify({ "@graph": [{ "@type": "Person" }, { "@type": "WebSite" }, { "@type": "ProfilePage" }] })] });
      r["/"]!.markdownBody = "# Jane Doe\n";
    });
    expect(find(report, "page.markdown-twin", "/").status).toBe("pass");
  });

  it("warns when the home page offers no markdown at all", async () => {
    const report = await audit((r) => (r["/"]!.body = page({ site: SITE, path: "/", jsonLd: [JSON.stringify({ "@graph": [{ "@type": "Person" }, { "@type": "WebSite" }, { "@type": "ProfilePage" }] })] })));
    expect(find(report, "page.markdown-twin", "/").status).toBe("warn");
  });

  it("fails /resume.json that is missing or not JSON Resume shaped", async () => {
    expect(find(await audit((r) => delete r["/resume.json"]), "resume-json.shape").status).toBe("fail");
    expect(find(await audit((r) => (r["/resume.json"]!.body = '{"name":"x"}')), "resume-json.shape").status).toBe("fail");
    expect(find(await audit((r) => (r["/resume.json"]!.body = "<html>")), "resume-json.shape").status).toBe("fail");
  });

  it("fails an RSS feed that is linked but malformed", async () => {
    const report = await audit((r) => (r["/rss.xml"]!.body = "<rss><channel><title>x</channel>"));
    expect(find(report, "rss.valid").status).toBe("fail");
  });

  it("passes quietly when no feed is linked", async () => {
    const report = await audit((r) => {
      for (const path of ["/", "/resume", "/writing/a-post"]) r[path]!.body = r[path]!.body.replace(/<link rel="alternate" type="application\/rss\+xml"[^>]*>/, "");
    });
    expect(find(report, "rss.valid").status).toBe("pass");
  });
});

describe("security headers", () => {
  it("only warns when they are missing, so the audit still passes", async () => {
    const report = await audit((r) => (r["/"]!.headers = {}));
    expect(find(report, "headers.security").status).toBe("warn");
    expect(report.ok).toBe(true);
  });
});

describe("crawl bounds", () => {
  it("audits exactly the pages given with --pages, in order, and skips the sitemap listing", async () => {
    const report = await audit(() => {}, { pages: ["/resume", "/"] });
    expect(report.pages).toEqual(["/resume", "/"]);
  });

  it("caps sitemap discovery at 50 pages", async () => {
    const report = await audit((r) => {
      const urls = Array.from({ length: 70 }, (_, i) => `<url><loc>${SITE}/p${i}</loc></url>`).join("");
      r["/sitemap.xml"]!.body = `<urlset>${urls}</urlset>`;
    });
    expect(report.pages).toHaveLength(50);
    expect(report.pages[0]).toBe("/");
  });

  it("reads only a bounded number of bytes and says so", async () => {
    running = await serve({ ...goodSite(SITE), "/": { type: "text/html", body: page({ site: SITE, path: "/", body: `<p>${"x".repeat(200_000)}</p>` }) } });
    const report = await auditSite({ url: running.origin, pages: ["/"], maxBytes: 20_000 });
    expect(find(report, "page.title", "/").status).toBe("pass");
    expect(find(report, "page.fetch", "/")).toMatchObject({ status: "warn", message: expect.stringContaining("truncated") });
  });

  it("does not follow a redirect to another origin", async () => {
    const report = await audit((r) => (r["/resume"] = { status: 302, type: "text/html", body: "", headers: { location: "https://other.example.org/resume" } }));
    expect(find(report, "page.fetch", "/resume")).toMatchObject({ status: "fail", evidence: expect.stringContaining("other.example.org") });
  });

  it("times out a slow server instead of hanging", async () => {
    const { createServer } = await import("node:http");
    const server = createServer(() => {});
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as { port: number }).port;
    try {
      const report = await auditSite({ url: `http://127.0.0.1:${port}`, pages: ["/"], timeoutMs: 300 });
      expect(find(report, "page.fetch", "/").status).toBe("fail");
    } finally {
      server.closeAllConnections?.();
      server.close();
    }
  });
});

describe("seo-audit CLI", () => {
  const quiet = async (argv: string[]) => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const out = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      return { code: await execute(() => main(argv)), out: out.mock.calls.map((c) => String(c[0])).join("\n") };
    } finally {
      err.mockRestore();
      out.mockRestore();
    }
  };

  it("exits 0 and prints a JSON report for a passing site", async () => {
    running = await serve(goodSite(SITE));
    const { code, out } = await quiet(["--url", running.origin]);
    expect(code).toBe(0);
    expect(JSON.parse(out).ok).toBe(true);
  });

  it("exits 1 with the failing items for a site with problems", async () => {
    const routes = goodSite(SITE);
    delete routes["/llms.txt"];
    running = await serve(routes);
    const { code, out } = await quiet(["--url", running.origin]);
    expect(code).toBe(1);
    expect(JSON.parse(out).items.some((i: AuditItem) => i.id === "llms.present" && i.status === "fail")).toBe(true);
  });

  it("exits 2 without --url, with a non-http url, or with a bad --pages entry", async () => {
    expect((await quiet([])).code).toBe(2);
    expect((await quiet(["--url", "ftp://example.com"])).code).toBe(2);
    expect((await quiet(["--url", "http://localhost:1", "--pages", "nope"])).code).toBe(2);
  });
});
