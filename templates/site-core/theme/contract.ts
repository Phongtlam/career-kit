// The contract between site-core and a theme. A theme owns layout, typography, colour and motion; site-core owns
// routing, metadata, JSON-LD, feeds and every machine-readable surface. Core pages import the theme from "@theme"
// (a tsconfig path alias: ../site-themes/fallback in this folder, rewritten by the scaffolder to ./theme-<name> in a site).
//
// Rules every theme must follow so the core's SEO and accessibility tests keep passing:
//   - Layout renders a skip link to #main, a banner, <main id="main"> around the children and a contentinfo footer.
//   - Exactly one h1 per page: Hero (home), or the component rendered with headingLevel 1 on its own page.
//   - Components render content only; they never emit <html>, <head>, metadata or JSON-LD.
//   - Themes do no file or network I/O: core computes what a theme needs to know about the site (hasResumePdf) and passes it as props.
//   - Theme-local derivations (a greeting, KPI tiles, outcome badges) may only re-arrange or count data that is in the profile:
//     never introduce a fact, number or claim the profile does not contain. A test checks that every KPI value appears in the
//     source profile text (scripts/test/product-theme.test.ts); a new derivation needs the same kind of test.
//   - Modules (timeline, map, scheduling) render through core: core wraps each module in <section className={sectionClassName}>
//     with the theme's SectionHeading, so a theme styles modules with those two exports alone.
//   - Shared, byte-identical helpers live in components/theme-kit (metrics, resume PDF link, headless ThemeToggle and Nav).
import type { ComponentType, ReactNode } from "react";
import type { Post } from "@/lib/posts";
import type { ExternalPost } from "@/modules/feed-import/external";
import type { Profile, ProjectEntry, WorkEntry } from "@/lib/profile";
import type { SiteConfig } from "@/lib/site-config-types";

export type { ThemeManifest } from "./manifest";

export interface NavItem {
  label: string;
  href: string;
}
export type HeadingLevel = 1 | 2;

export interface LayoutProps {
  children: ReactNode;
  nav: NavItem[];
  siteName: string;
}
export interface HeroProps {
  profile: Profile;
  config: SiteConfig;
  /** True when the site has a public/resume.pdf (computed by core when the page is built); link it with RESUME_PDF_HREF. */
  hasResumePdf: boolean;
}
export interface ExperienceProps {
  work: WorkEntry[];
}
export interface ProjectsProps {
  projects: ProjectEntry[];
  /** 2 (default) inside the home page; 1 on the /projects page. */
  headingLevel?: HeadingLevel;
}
export interface WritingListProps {
  posts: Post[];
  /** Posts imported from a feed (feedImport module); render them with ExternalPosts from "@/modules/feed-import/ExternalPosts". */
  externalPosts?: ExternalPost[];
  /** 2 (default) inside the home page; 1 on the /writing page. */
  headingLevel?: HeadingLevel;
}
export interface PostLayoutProps {
  post: Post;
  /** The rendered MDX body. */
  children: ReactNode;
}
export interface ResumeViewProps {
  profile: Profile;
  /** True when the site has a public/resume.pdf (computed by core when the page is built); link it with RESUME_PDF_HREF. */
  hasResumePdf: boolean;
}
export interface ContactProps {
  profile: Profile;
  config: SiteConfig;
}

export interface SectionHeadingProps {
  /** 2 (default) inside the home page; 1 when the section is a page of its own. */
  level?: HeadingLevel;
  /** The id the section's aria-labelledby points at. */
  id: string;
  children: ReactNode;
}

export interface Theme {
  Layout: ComponentType<LayoutProps>;
  Hero: ComponentType<HeroProps>;
  Experience: ComponentType<ExperienceProps>;
  Projects: ComponentType<ProjectsProps>;
  WritingList: ComponentType<WritingListProps>;
  PostLayout: ComponentType<PostLayoutProps>;
  ResumeView: ComponentType<ResumeViewProps>;
  Contact: ComponentType<ContactProps>;
  NotFound: ComponentType;
  /** The heading that opens a section; core renders it for the optional modules (see ModuleSection). */
  SectionHeading: ComponentType<SectionHeadingProps>;
  /** Class name of the <section> core wraps around each optional module, so modules get the theme's section spacing. */
  sectionClassName: string;
}
