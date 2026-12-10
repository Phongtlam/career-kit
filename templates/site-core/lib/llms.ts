// llms.txt (https://llmstxt.org) and llms-full.txt.
import type { ExternalPost } from "../modules/feed-import/external";
import { indexMarkdown, mdText, mdUrl, postMarkdown, resumeMarkdown } from "./markdown";
import type { Post } from "./posts";
import type { JsonResume, Profile } from "./profile";
import type { SiteConfig } from "./site-config-types";
import { RESUME_JSON_PATH, RSS_PATH, absoluteUrl, postMarkdownPath } from "./urls";

const link = (config: SiteConfig, title: string, path: string, note: string) => `- [${mdText(title)}](${mdUrl(absoluteUrl(config, path))}): ${mdText(note)}`;

/** Posts published on other sites (feed import): external links, listed after the local writing. */
function elsewhereSection(external: ExternalPost[]): string[] {
  if (external.length === 0) return [];
  return ["## Elsewhere", "", ...external.map((p) => `- [${mdText(p.title)}](${mdUrl(p.url)}): ${mdText(p.description || "External post")}`), ""];
}

export function llmsTxt(profile: Profile, config: SiteConfig, posts: Post[], external: ExternalPost[] = []): string {
  // The full summary always follows the one-line description (which may be a shortened copy of it), unless the two are the same text.
  const summary = profile.basics.summary?.replace(/\s+/g, " ").trim();
  const about = summary && summary !== config.description ? [mdText(summary), ""] : [];
  const lines = [
    `# ${mdText(config.name)}`,
    "",
    `> ${mdText(config.description)}`,
    "",
    ...about,
    "## Pages",
    "",
    link(config, "Home", "/index.md", "overview, experience and projects in markdown"),
    link(config, "Resume", "/resume.md", "full resume in markdown"),
    link(config, "Resume (JSON Resume)", RESUME_JSON_PATH, "machine-readable resume following the JSON Resume schema"),
    "",
    "## Writing",
    "",
    ...(posts.length ? posts.map((p) => link(config, p.title, postMarkdownPath(p.slug), p.description)) : ["- No posts yet."]),
    "",
    ...elsewhereSection(external),
    "## Optional",
    "",
    link(config, "Full content", "/llms-full.txt", "everything above concatenated in one file"),
    link(config, "RSS feed", RSS_PATH, "posts as RSS 2.0"),
    "",
  ];
  return lines.join("\n");
}

const SEPARATOR = "\n\n---\n\n";

export function llmsFullTxt(profile: Profile, resume: JsonResume, config: SiteConfig, posts: Post[]): string {
  const parts = [indexMarkdown(profile, config, posts), resumeMarkdown(resume), ...posts.map((p) => postMarkdown(p, config))];
  return `${parts.map((p) => p.trim()).join(SEPARATOR)}\n`;
}
