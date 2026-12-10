import { describe, expect, it } from "vitest";
import { blogPostingNode, breadcrumbNode, personNode, profilePageNode, serializeJsonLd, websiteNode } from "@/lib/jsonld";
import { loadPosts } from "@/lib/posts";
import type { Profile } from "@/lib/profile";
import { getProfile } from "@/lib/profile";
import { siteConfig } from "@/site.config";

const profile = getProfile();
const person = personNode(profile, siteConfig) as Record<string, any>;

describe("Person", () => {
  it("has a stable @id and the required properties", () => {
    expect(person["@id"]).toBe(`${siteConfig.url}/#person`);
    expect(person).toMatchObject({ "@type": "Person", name: "Jane Doe", url: siteConfig.url });
    expect(person.jobTitle).toBe(profile.basics.label);
  });
  it("lists socials in sameAs", () => {
    expect(person.sameAs).toEqual(siteConfig.socials.map((s) => s.url));
  });
  it("names the current employer in worksFor", () => {
    expect(person.worksFor.name).toBe("Northwind Logistics");
  });
  it("puts the school and past employers in alumniOf", () => {
    const names = person.alumniOf.map((o: { name: string }) => o.name);
    expect(names).toEqual(expect.arrayContaining(["State University", "Contoso Retail", "Fabrikam Health", "Tailspin Analytics"]));
    expect(names).not.toContain("Northwind Logistics");
  });
  it("collects skill keywords in knowsAbout without duplicates", () => {
    expect(person.knowsAbout).toContain("TypeScript");
    expect(new Set(person.knowsAbout).size).toBe(person.knowsAbout.length);
  });
  it("limits the address to locality, region and country", () => {
    expect(person.address).toEqual({ "@type": "PostalAddress", addressLocality: "Springfield", addressRegion: "CA", addressCountry: "US" });
  });
  it("omits email when the site surface does not carry it", () => {
    const { email: _email, ...basics } = profile.basics;
    expect(personNode({ ...profile, basics }, siteConfig)).not.toHaveProperty("email");
  });
  it("maps certificates to EducationalOccupationalCredential", () => {
    const withCert: Profile = { ...profile, certificates: [{ name: "Web Accessibility Specialist", issuer: "Example Institute" }] };
    const node = personNode(withCert, siteConfig) as Record<string, any>;
    expect(node.hasCredential[0]).toMatchObject({ "@type": "EducationalOccupationalCredential", name: "Web Accessibility Specialist" });
  });
  it("never serialises a phone number", () => {
    expect(serializeJsonLd({ "@graph": [person] })).not.toContain("0100199");
  });
});

describe("other nodes", () => {
  it("WebSite is published by the person", () => {
    expect((websiteNode(siteConfig) as any).publisher).toEqual({ "@id": person["@id"] });
  });
  it("ProfilePage points at the person and carries dateModified", () => {
    expect(profilePageNode(siteConfig)).toMatchObject({ mainEntity: { "@id": person["@id"] }, dateModified: siteConfig.lastUpdated });
  });
  it("BreadcrumbList starts at Home with absolute urls and 1-based positions", () => {
    const list = (breadcrumbNode(siteConfig, [{ name: "Resume", path: "/resume" }]) as any).itemListElement;
    expect(list.map((i: any) => [i.position, i.name, i.item])).toEqual([
      [1, "Home", siteConfig.url],
      [2, "Resume", `${siteConfig.url}/resume`],
    ]);
  });
  it("BlogPosting has image, dates, author and publisher", () => {
    const post = loadPosts().find((p) => p.updated)!;
    const node = blogPostingNode(post, siteConfig) as Record<string, any>;
    expect(node).toMatchObject({
      headline: post.title,
      datePublished: post.date,
      dateModified: post.updated,
      author: { "@id": person["@id"] },
      publisher: { "@id": person["@id"] },
      image: `${siteConfig.url}/writing/${post.slug}/opengraph-image`,
    });
  });
  it("escapes < so content cannot close the script tag", () => {
    expect(serializeJsonLd({ a: "</script>" })).not.toContain("</script>");
  });
});
