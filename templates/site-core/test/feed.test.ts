import { describe, expect, it } from "vitest";
import { parseFeed, sanitizeText, safeHttpUrl } from "../modules/feed-import/parse.mjs";

const rss = (items: string) => `<?xml version="1.0"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>Feed</title>${items}</channel></rss>`;
const atom = (entries: string) => `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Feed</title>${entries}</feed>`;

describe("safeHttpUrl", () => {
  it("keeps http and https links", () => {
    expect(safeHttpUrl("https://example.org/a?b=1")).toBe("https://example.org/a?b=1");
    expect(safeHttpUrl("http://example.org/a")).toBe("http://example.org/a");
  });
  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<script>1</script>", "mailto:a@b.c", "//evil.example", "/relative", "", undefined, 42])("rejects %s", (value) => {
    expect(safeHttpUrl(value as string)).toBeUndefined();
  });
});

describe("sanitizeText", () => {
  it("strips tags and script and style bodies", () => {
    expect(sanitizeText('<p>Hello <b>world</b></p><script>alert("x")</script><style>p{}</style>')).toBe("Hello world");
  });
  it("strips tags that arrive entity-escaped", () => {
    expect(sanitizeText("&lt;p&gt;Hi &lt;script&gt;alert(1)&lt;/script&gt;there&lt;/p&gt;")).toBe("Hi there");
  });
  it("never leaves angle brackets behind", () => {
    expect(sanitizeText("a < b > c <img src=x onerror=alert(1)>")).not.toMatch(/[<>]/);
  });
  it("decodes common entities and collapses whitespace", () => {
    expect(sanitizeText("Tom &amp; Jerry&nbsp;  &quot;ok&quot;\n\n  done")).toBe('Tom & Jerry "ok" done');
  });
  it("truncates long text on a word boundary with an ellipsis", () => {
    const out = sanitizeText("word ".repeat(200), 50);
    expect(out.length).toBeLessThanOrEqual(50);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("parseFeed: RSS", () => {
  it("reads title, link, date and description", () => {
    const items = parseFeed(
      rss(`<item><title>Hello</title><link>https://example.org/hello</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate><description><![CDATA[<p>A <em>short</em> summary.</p>]]></description></item>`),
    );
    expect(items).toEqual([{ title: "Hello", url: "https://example.org/hello", date: "2024-03-05", description: "A short summary." }]);
  });
  it("falls back to content:encoded for the description (Medium style)", () => {
    const [item] = parseFeed(rss(`<item><title>T</title><link>https://example.org/t</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate><content:encoded><![CDATA[<h3>Head</h3><p>Body text</p><script>steal()</script>]]></content:encoded></item>`));
    expect(item?.description).toBe("Head Body text");
  });
  it("drops items whose link is not http(s)", () => {
    const items = parseFeed(rss(`<item><title>Bad</title><link>javascript:alert(1)</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate></item><item><title>Good</title><link>https://example.org/g</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate></item>`));
    expect(items.map((i) => i.title)).toEqual(["Good"]);
  });
  it("sanitizes script tags in titles", () => {
    const [item] = parseFeed(rss(`<item><title>&lt;script&gt;alert(1)&lt;/script&gt;Clean title</title><link>https://example.org/c</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate></item>`));
    expect(item?.title).toBe("Clean title");
  });
  it("handles a single item (not an array) and sorts newest first", () => {
    expect(parseFeed(rss(`<item><title>One</title><link>https://example.org/1</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate></item>`))).toHaveLength(1);
    const items = parseFeed(
      rss(`<item><title>Old</title><link>https://example.org/o</link><pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate></item><item><title>New</title><link>https://example.org/n</link><pubDate>Fri, 01 Mar 2024 10:00:00 GMT</pubDate></item>`),
    );
    expect(items.map((i) => i.title)).toEqual(["New", "Old"]);
  });
  it("skips items without a usable date or title", () => {
    expect(parseFeed(rss(`<item><title>No date</title><link>https://example.org/x</link></item><item><link>https://example.org/y</link><pubDate>Mon, 01 Jan 2024 10:00:00 GMT</pubDate></item>`))).toEqual([]);
  });
});

describe("parseFeed: Atom", () => {
  it("reads the alternate link, published date and summary", () => {
    const items = parseFeed(
      atom(
        `<entry><title>Atom post</title><link rel="self" href="https://example.org/self"/><link rel="alternate" href="https://example.org/post"/><published>2024-02-10T08:00:00Z</published><updated>2024-02-12T08:00:00Z</updated><summary type="html">&lt;p&gt;Sum &lt;b&gt;mary&lt;/b&gt;&lt;/p&gt;</summary></entry>`,
      ),
    );
    expect(items).toEqual([{ title: "Atom post", url: "https://example.org/post", date: "2024-02-10", description: "Sum mary" }]);
  });
  it("uses updated when there is no published date and a link without rel", () => {
    const [item] = parseFeed(atom(`<entry><title>T</title><link href="https://example.org/t"/><updated>2024-02-12T08:00:00Z</updated><content type="html">Plain</content></entry>`));
    expect(item).toMatchObject({ url: "https://example.org/t", date: "2024-02-12", description: "Plain" });
  });
  it("rejects javascript: hrefs", () => {
    expect(parseFeed(atom(`<entry><title>T</title><link href="javascript:alert(1)"/><updated>2024-02-12T08:00:00Z</updated></entry>`))).toEqual([]);
  });
});

describe("parseFeed: robustness", () => {
  it("returns an empty list for non-feed input", () => {
    expect(parseFeed("<html><body>nope</body></html>")).toEqual([]);
    expect(parseFeed("")).toEqual([]);
    expect(parseFeed("not xml at all")).toEqual([]);
  });
  it("keeps at most the requested number of items", () => {
    const items = Array.from({ length: 30 }, (_, i) => `<item><title>P${i}</title><link>https://example.org/${i}</link><pubDate>Mon, ${String((i % 28) + 1).padStart(2, "0")} Jan 2024 10:00:00 GMT</pubDate></item>`).join("");
    expect(parseFeed(rss(items), { max: 5 })).toHaveLength(5);
  });
});

describe("parseFeed correctness (K8)", () => {
  const one = (extra: string) => parseFeed(rss(`<item><title>T</title><link>https://example.org/t</link>${extra}</item>`));
  it("keeps the date as written in its own offset (no UTC shift)", () => {
    expect(one("<pubDate>Tue, 05 Mar 2024 23:30:00 -0800</pubDate>")[0]?.date).toBe("2024-03-05");
    expect(parseFeed(atom('<entry><title>T</title><link href="https://example.org/t"/><published>2024-03-05T23:30:00-08:00</published></entry>'))[0]?.date).toBe("2024-03-05");
    expect(parseFeed(atom('<entry><title>T</title><link href="https://example.org/t"/><published>2024-03-05T00:30:00+09:00</published></entry>'))[0]?.date).toBe("2024-03-05");
  });
  it("does not convert numeric-looking text to numbers", () => {
    const [item] = parseFeed(rss(`<item><title>2024</title><link>https://example.org/t</link><pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate><description>007</description></item>`));
    expect(item).toMatchObject({ title: "2024", description: "007" });
  });
  it("decodes named HTML entities", () => {
    const [item] = one("<pubDate>Tue, 05 Mar 2024 10:00:00 GMT</pubDate><description>Caf&amp;eacute; &amp;mdash; it&amp;rsquo;s &amp;hellip; &amp;copy; 2024</description>");
    expect(item?.description).toBe("Café — it’s … © 2024");
  });
});
