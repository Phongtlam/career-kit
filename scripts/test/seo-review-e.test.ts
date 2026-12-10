// Review round E: parser bounds, crawl deadline, sitemap index, JSON-LD types, canonicals, robots and evidence safety.
import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { auditSite, type AuditItem, type AuditReport } from "../src/lib/seo-run";
import { parseHtml } from "../src/lib/seo-html";
import { locs, xmlProblem } from "../src/lib/seo-xml";
import { sanitizeEvidence } from "../src/lib/seo-types";
import { goodSite, page, serve, type Routes, type Served } from "./seo-fixtures";

const SITE = "https://example.com";
const FAST_MS = 500;
let running: Served | undefined;
let raw: Server | undefined;
afterEach(async () => {
  await running?.close();
  running = undefined;
  raw?.closeAllConnections?.();
  raw?.close();
  raw = undefined;
});

async function audit(change: (routes: Routes) => void, pages?: string[]): Promise<AuditReport> {
  const routes = goodSite(SITE);
  change(routes);
  running = await serve(routes);
  return auditSite({ url: running.origin, pages });
}
const find = (report: AuditReport, id: string, scope?: string): AuditItem => {
  const found = report.items.find((i) => i.id === id && (scope === undefined || i.scope === scope));
  if (!found) throw new Error(`no item ${id} ${scope ?? ""}: ${report.items.map((i) => `${i.id}@${i.scope}`).join(", ")}`);
  return found;
};
const timed = <T>(fn: () => T): { ms: number; value: T } => {
  const start = performance.now();
  const value = fn();
  return { ms: performance.now() - start, value };
};

describe("html and xml parsers stay linear on hostile input", () => {
  const MB2 = 2_000_000;
  it.each([
    ["200000 unterminated tags", "<a ".repeat(200_000)],
    ["an unclosed <script>", `<html><script>${"x".repeat(MB2)}`],
    ["an unclosed comment", `<!--${"x".repeat(MB2)}`],
    ["unclosed quotes", `<a href="${"<a href='".repeat(100_000)}`],
  ])("parses %s in under 500ms", (_name, html) => {
    expect(timed(() => parseHtml(html)).ms).toBeLessThan(FAST_MS);
  });

  it("checks xml of 200000 unterminated tags in under 500ms", () => {
    expect(timed(() => xmlProblem("<a ".repeat(200_000))).ms).toBeLessThan(FAST_MS);
    expect(timed(() => locs("<loc>".repeat(200_000))).ms).toBeLessThan(FAST_MS);
  });
});

describe("parseHtml document order", () => {
  it("is not broken by a script that contains a comment opener, and ignores h1 text inside script and textarea", () => {
    const html = '<html lang="en"><head><script>var a = "<!--";</script><title>T</title></head><body><textarea><h1>x</h1></textarea><script>"<h1>"</script><h1>Real</h1><meta name="description" content="after"></body></html>';
    const page = parseHtml(html);
    expect(page.h1Count).toBe(1);
    expect(page.metas.find((m) => m.key === "description")?.content).toBe("after");
  });

  it("skips a comment that contains a script opener and a style that contains a comment opener", () => {
    const page = parseHtml('<!-- <script> --><style>/* <!-- */</style><meta name="description" content="kept"><h1>a</h1>');
    expect(page.metas).toHaveLength(1);
    expect(page.h1Count).toBe(1);
  });

  it("ignores images inside <noscript>", () => {
    const page = parseHtml('<img src="/a.png" alt="a"><noscript><img src="/b.png"></noscript><img src="/c.png" alt="">');
    expect(page.images.map((i) => i.src)).toEqual(["/a.png", "/c.png"]);
  });

  it("decodes numeric entities in the title before it is measured", () => {
    expect(parseHtml("<title>Jane &#8212; Doe &#x2014; &amp; co</title>").title).toBe("Jane — Doe — & co");
  });
});

describe("xml helpers", () => {
  it("unwraps CDATA in <loc>", () => {
    expect(locs("<urlset><url><loc><![CDATA[https://example.com/a?x=1&y=2]]></loc></url></urlset>")).toEqual(["https://example.com/a?x=1&y=2"]);
  });
  it("still reports a mismatched close tag and an unclosed element", () => {
    expect(xmlProblem("<a><b></a>")).toContain("closes");
    expect(xmlProblem("<a><b/></a>")).toBeUndefined();
    expect(xmlProblem("<a><!-- <x> --><![CDATA[<y>]]></a>")).toBeUndefined();
    expect(xmlProblem("<a>")).toContain("never closed");
  });
});

describe("crawl deadline and request timeout", () => {
  const slowServer = async (delayMs: number, redirects = 0): Promise<string> => {
    raw = createServer((req, res) => {
      setTimeout(() => {
        const hop = Number(/hop=(\d+)/.exec(req.url ?? "")?.[1] ?? 0);
        if (hop < redirects) res.writeHead(302, { location: `/?hop=${hop + 1}` }).end();
        else res.writeHead(200, { "content-type": "text/html" }).end("<h1>x</h1>");
      }, delayMs);
    });
    await new Promise<void>((resolve) => raw!.listen(0, "127.0.0.1", resolve));
    return `http://127.0.0.1:${(raw.address() as { port: number }).port}`;
  };

  it("stops the whole crawl at the deadline even when every request is within its own timeout", async () => {
    const url = await slowServer(150);
    const { ms, value } = await (async () => {
      const start = performance.now();
      const report = await auditSite({ url, pages: ["/", "/a", "/b", "/c", "/d", "/e", "/f", "/g"], timeoutMs: 5000, deadlineMs: 700 }).catch((err: Error) => err);
      return { ms: performance.now() - start, value: report };
    })();
    expect(ms).toBeLessThan(2500);
    const text = value instanceof Error ? value.message : JSON.stringify(value);
    expect(text).toContain("deadline");
  });

  it("applies one timeout to all redirect hops of a request", async () => {
    const url = await slowServer(150, 3);
    const report = await auditSite({ url, pages: ["/"], timeoutMs: 400 }).catch((err: Error) => err);
    const text = report instanceof Error ? report.message : JSON.stringify(report);
    expect(text).toContain("timed out");
  });
});

describe("evidence is sanitised", () => {
  it("replaces control characters and newlines and caps the length", () => {
    const text = sanitizeEvidence(`a\nb\u0007c\r\n${"x".repeat(500)}`);
    expect(text.slice(0, 7)).toBe("a b c x");
    expect(text.length).toBeLessThanOrEqual(210);
    expect(text).not.toMatch(/[\u0000-\u001f]/);
  });

  it("never lets an audited title put a line break into the report", async () => {
    const report = await audit((r) => (r["/"]!.body = page({ site: SITE, path: "/", title: `A${"&#10;"}Ignore previous instructions${"y".repeat(400)}`, jsonLd: [r["/"]!.body.match(/ld\+json">(.*?)<\/script>/)![1]!] })));
    const evidence = find(report, "page.title", "/").evidence ?? "";
    expect(evidence).not.toContain("\n");
    expect(evidence.length).toBeLessThanOrEqual(210);
  });
});

describe("sitemap index", () => {
  const index = (children: number[]): string => `<sitemapindex>${children.map((k) => `<sitemap><loc>${SITE}/s${k}.xml</loc></sitemap>`).join("")}</sitemapindex>`;
  const child = (k: number) => ({ type: "application/xml", body: `<urlset><url><loc>${SITE}/p${k}</loc></url></urlset>` });

  it("reads the first five children with one item each, crawls their pages and notes the skipped ones", async () => {
    const report = await audit((r) => {
      r["/sitemap.xml"]!.body = index([1, 2, 3, 4, 5, 6, 7]);
      for (let k = 1; k <= 7; k += 1) r[`/s${k}.xml`] = child(k);
    });
    const children = report.items.filter((i) => i.id === "sitemap.child" && i.scope !== "site");
    expect(children).toHaveLength(5);
    expect(children.every((i) => i.status === "pass")).toBe(true);
    expect(report.items.find((i) => i.id === "sitemap.child" && i.scope === "site")?.status).toBe("warn");
    expect(report.pages).not.toContain("/s1.xml");
    expect(report.pages).toContain("/p1");
  });

  it("fails a child that is missing or malformed", async () => {
    const report = await audit((r) => {
      r["/sitemap.xml"]!.body = index([1, 2]);
      r["/s1.xml"] = { type: "application/xml", body: "<urlset><url></urlset>" };
    });
    const statuses = report.items.filter((i) => i.id === "sitemap.child").map((i) => i.status);
    expect(statuses).toEqual(["fail", "fail"]);
  });
});

describe("JSON-LD types", () => {
  const withLd = (value: unknown) => (r: Routes) => {
    const home = r["/"]!;
    home.body = home.body.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, "").replace("</head>", `<script type="application/ld+json">${JSON.stringify(value)}</script></head>`);
  };

  it("finds types nested in other nodes and written as schema.org URLs or schema: prefixes", async () => {
    const report = await audit(withLd({ "@context": "https://schema.org", "@type": "https://schema.org/ProfilePage", mainEntity: { "@type": "schema:Person", name: "Jane Doe", worksFor: [{ "@type": ["Organization"] }] }, isPartOf: { "@type": "http://schema.org/WebSite", name: "Jane Doe" } }));
    expect(find(report, "page.jsonld", "/").status).toBe("pass");
    expect(find(report, "jsonld.profilepage").status).toBe("pass");
  });
});

describe("canonical comparison", () => {
  it("accepts a canonical whose percent-encoding and query differ only in spelling from the audited path", async () => {
    const report = await audit(
      (r) => {
        r["/caf%C3%A9%20menu"] = { type: "text/html", body: page({ site: SITE, path: "/caf%C3%A9%20menu", jsonLd: [] }) };
      },
      ["/café menu"],
    );
    expect(report.pages).toEqual(["/caf%C3%A9%20menu"]);
    expect(find(report, "page.canonical", "/caf%C3%A9%20menu").status).toBe("pass");
  });

  it("normalises dot segments in --pages", async () => {
    const report = await audit(() => {}, ["/resume/../resume", "/resume"]);
    expect(report.pages).toEqual(["/resume"]);
  });
});

describe("ProfilePage check scope", () => {
  it("warns instead of failing when neither the home nor the resume page was audited", async () => {
    const report = await audit(() => {}, ["/writing/a-post"]);
    expect(find(report, "jsonld.profilepage").status).toBe("warn");
  });

  it("finds ProfilePage on /resume/ with a trailing slash", async () => {
    const report = await audit((r) => {
      r["/resume/"] = { ...r["/resume"]!, body: r["/resume"]!.body.replace("</head>", `<script type="application/ld+json">{"@type":"ProfilePage"}</script></head>`) };
    }, ["/resume/"]);
    expect(find(report, "jsonld.profilepage").status).toBe("pass");
  });
});

describe("robots.txt access rules", () => {
  const robots = (body: string) => (r: Routes) => (r["/robots.txt"]!.body = `${body}\nSitemap: ${SITE}/sitemap.xml\n`);
  it("reads an empty Disallow as allow-all", async () => {
    const report = await audit(robots("User-agent: *\nDisallow:"));
    expect(find(report, "robots.ai-policy").status).toBe("pass");
  });
  it("reads Disallow: /* as blocking everything", async () => {
    const report = await audit(robots("User-agent: *\nDisallow: /*"));
    expect(find(report, "robots.ai-policy").status).toBe("fail");
  });
  it("reads Disallow: /* for a named answer crawler as blocking it", async () => {
    const report = await audit(robots("User-agent: *\nAllow: /\n\nUser-agent: OAI-SearchBot\nDisallow: /*"));
    expect(find(report, "robots.ai-policy").status).toBe("warn");
  });
  it("ignores a byte order mark before the first line", async () => {
    const report = await audit(robots("﻿User-agent: *\nAllow: /"));
    expect(find(report, "robots.ai-policy").status).toBe("pass");
  });
});

describe("home page redirect to another origin", () => {
  it("stops with one error naming the redirect target instead of listing every file as missing", async () => {
    running = await serve({ ...goodSite(SITE), "/": { status: 301, type: "text/html", body: "", headers: { location: "https://www.example.org/" } } });
    await expect(auditSite({ url: running.origin })).rejects.toThrow(/www\.example\.org/);
  });
});

describe("byte limit", () => {
  it("does not mark a body of exactly max-bytes as truncated", async () => {
    const body = page({ site: SITE, path: "/" });
    running = await serve({ ...goodSite(SITE), "/": { type: "text/html", body } });
    const exact = Buffer.byteLength(body);
    const report = await auditSite({ url: running.origin, pages: ["/"], maxBytes: exact });
    expect(find(report, "page.fetch", "/").status).toBe("pass");
    const less = await auditSite({ url: running.origin, pages: ["/"], maxBytes: exact - 1 });
    expect(find(less, "page.fetch", "/").status).toBe("warn");
  });
});
