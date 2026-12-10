// schema.org JSON-LD built from the public profile. Only fields the site surface allows are used:
// email appears only when the profile exposes it; the address is limited to locality, region and country.
import { postModified, type Post } from "./posts";
import { currentWork, pastWork, type Profile } from "./profile";
import type { SiteConfig } from "./site-config-types";
import { absoluteUrl, postOgImagePath, postPath } from "./urls";

export type JsonLdNode = Record<string, unknown>;
export interface Crumb {
  name: string;
  path: string;
}

const CONTEXT = "https://schema.org";
export const personId = (config: Pick<SiteConfig, "url">) => `${config.url}/#person`;
export const websiteId = (config: Pick<SiteConfig, "url">) => `${config.url}/#website`;
export const profilePageId = (config: Pick<SiteConfig, "url">) => `${config.url}/#profile`;

const organization = (name: string, url?: string): JsonLdNode => ({ "@type": "Organization", name, ...(url ? { url } : {}) });
const unique = <T>(items: T[]): T[] => [...new Set(items)];

function address(profile: Profile): JsonLdNode | undefined {
  const { city, region, countryCode } = profile.basics.location ?? {};
  if (!city && !region && !countryCode) return undefined;
  return {
    "@type": "PostalAddress",
    ...(city ? { addressLocality: city } : {}),
    ...(region ? { addressRegion: region } : {}),
    ...(countryCode ? { addressCountry: countryCode } : {}),
  };
}

function alumniOf(profile: Profile): JsonLdNode[] {
  const schools = (profile.education ?? []).map((e) => ({ "@type": "EducationalOrganization", name: e.institution, ...(e.url ? { url: e.url } : {}) }));
  const employers = pastWork(profile).map((w) => organization(w.name, w.url));
  return [...schools, ...employers];
}

function credentials(profile: Profile): JsonLdNode[] {
  return (profile.certificates ?? []).map((c) => ({
    "@type": "EducationalOccupationalCredential",
    name: c.name,
    credentialCategory: "certificate",
    ...(c.url ? { url: c.url } : {}),
    ...(c.issuer ? { recognizedBy: organization(c.issuer) } : {}),
  }));
}

function imageUrl(profile: Profile, config: SiteConfig): string | undefined {
  const { image } = profile.basics;
  if (!image) return undefined;
  return /^https?:\/\//.test(image) ? image : absoluteUrl(config, image);
}

export function personNode(profile: Profile, config: SiteConfig): JsonLdNode {
  const { basics } = profile;
  const current = currentWork(profile)[0];
  const place = address(profile);
  const image = imageUrl(profile, config);
  const knowsAbout = unique((profile.skills ?? []).flatMap((s) => s.keywords ?? []));
  const past = alumniOf(profile);
  const creds = credentials(profile);
  return {
    "@type": "Person",
    "@id": personId(config),
    name: basics.name,
    ...(basics.label ? { jobTitle: basics.label } : {}),
    description: config.description,
    url: config.url,
    ...(image ? { image } : {}),
    ...(basics.email ? { email: basics.email } : {}),
    ...(place ? { address: place } : {}),
    sameAs: unique(config.socials.map((s) => s.url)),
    ...(current ? { worksFor: organization(current.name, current.url) } : {}),
    ...(past.length ? { alumniOf: past } : {}),
    ...(creds.length ? { hasCredential: creds } : {}),
    ...(knowsAbout.length ? { knowsAbout } : {}),
  };
}

export function websiteNode(config: SiteConfig): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": websiteId(config),
    url: config.url,
    name: config.name,
    description: config.description,
    inLanguage: config.locale,
    publisher: { "@id": personId(config) },
  };
}

export function profilePageNode(config: SiteConfig): JsonLdNode {
  return {
    "@type": "ProfilePage",
    "@id": profilePageId(config),
    url: config.url,
    name: config.name,
    ...(config.lastUpdated ? { dateModified: config.lastUpdated } : {}),
    mainEntity: { "@id": personId(config) },
    isPartOf: { "@id": websiteId(config) },
  };
}

export function breadcrumbNode(config: SiteConfig, crumbs: Crumb[]): JsonLdNode {
  const trail: Crumb[] = [{ name: "Home", path: "/" }, ...crumbs];
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: absoluteUrl(config, c.path) })),
  };
}

export function blogPostingNode(post: Post, config: SiteConfig): JsonLdNode {
  const url = absoluteUrl(config, postPath(post.slug));
  return {
    "@type": "BlogPosting",
    "@id": `${url}#post`,
    headline: post.title,
    description: post.description,
    image: absoluteUrl(config, postOgImagePath(post.slug)),
    datePublished: post.date,
    dateModified: postModified(post),
    author: { "@id": personId(config) },
    publisher: { "@id": personId(config) },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    ...(post.tags.length ? { keywords: post.tags.join(", ") } : {}),
    inLanguage: config.locale,
  };
}

/** Wraps nodes in a single @graph document. */
export const graph = (...nodes: JsonLdNode[]): JsonLdNode => ({ "@context": CONTEXT, "@graph": nodes });

/** Serialises for a <script type="application/ld+json">; "<" is escaped so content can never close the tag. */
export const serializeJsonLd = (data: JsonLdNode): string => JSON.stringify(data).replace(/</g, "\\u003c");
