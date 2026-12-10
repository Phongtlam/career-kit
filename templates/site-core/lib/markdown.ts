// Markdown twins, generated from the typed data (never from rendered HTML).
import { absoluteUrl, postPath } from "./urls";
import { formatMonth, locationLine, type EducationEntry, type JsonResume, type Profile, type ProjectEntry, type WorkEntry } from "./profile";
import type { Post } from "./posts";
import type { SiteConfig } from "./site-config-types";

const MARKDOWN_SPECIAL = /[\\[\]()<>*_`]/g;
const LEADING_BLOCK_MARKER = /^(?=[#>+-])/;
const SAFE_URL = /^(?:https?:|mailto:|tel:|\/|#)/i;
const URL_ESCAPES: Record<string, string> = { " ": "%20", "(": "%28", ")": "%29", "<": "%3C", ">": "%3E" };

/** Text for a line of Markdown: one line, with syntax characters escaped so profile or post text cannot add links, HTML or headings. */
export const mdText = (text: string): string =>
  text
    .replace(/\s+/g, " ")
    .trim()
    .replace(MARKDOWN_SPECIAL, "\\$&")
    .replace(LEADING_BLOCK_MARKER, "\\");

/** A link destination: spaces and brackets percent-encoded; a scheme other than http(s), mailto or tel becomes "#". */
export const mdUrl = (url: string): string => {
  const trimmed = url.trim();
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !SAFE_URL.test(trimmed)) return "#";
  return trimmed.replace(/[\s()<>]/g, (c) => URL_ESCAPES[c] ?? "%20");
};

const link = (text: string, url: string) => `[${mdText(text)}](${mdUrl(url)})`;

const PRESENT = "Present";
const range = (start: string | undefined, end: string | undefined) =>
  start ? `${formatMonth(start)} – ${end ? formatMonth(end) : PRESENT}` : end ? formatMonth(end) : "";
const bullets = (items: string[] | undefined) => (items ?? []).map((h) => `- ${mdText(h)}`);
const section = (title: string, lines: string[]) => (lines.length ? [`## ${title}`, "", ...lines, ""] : []);

function workLines(work: WorkEntry[] | undefined): string[] {
  return (work ?? []).flatMap((job) => [
    `### ${mdText(job.position)}, ${job.url ? link(job.name, job.url) : mdText(job.name)}`,
    "",
    range(job.startDate, job.endDate),
    "",
    ...(job.summary ? [mdText(job.summary), ""] : []),
    ...bullets(job.highlights),
    ...(job.highlights?.length ? [""] : []),
  ]);
}

function projectLines(projects: ProjectEntry[] | undefined): string[] {
  return (projects ?? []).flatMap((p) => [
    `### ${p.url ? link(p.name, p.url) : mdText(p.name)}`,
    "",
    ...(p.description ? [mdText(p.description), ""] : []),
    ...bullets(p.highlights),
    ...(p.highlights?.length ? [""] : []),
  ]);
}

function educationLines(education: EducationEntry[] | undefined): string[] {
  return (education ?? []).map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(" in ");
    const when = e.endDate ? ` (${e.endDate.slice(0, 4)})` : "";
    return `- ${degree ? `${mdText(degree)}, ` : ""}${mdText(e.institution)}${when}`;
  });
}

function skillLines(resume: Pick<JsonResume, "skills">): string[] {
  return (resume.skills ?? []).map((s) => `- **${mdText(s.name)}:** ${mdText((s.keywords ?? []).join(", "))}`);
}

function heading(name: string, label: string | undefined, summary: string | undefined): string[] {
  return [`# ${mdText(name)}`, "", ...(label ? [`> ${mdText(label)}`, ""] : []), ...(summary ? [mdText(summary), ""] : [])];
}

function linkLines(profile: Profile, config: SiteConfig): string[] {
  const { email } = profile.basics;
  return [
    `- Website: ${mdUrl(config.url)}`,
    ...(email ? [`- Email: ${mdText(email)}`] : []),
    ...config.socials.map((s) => `- ${mdText(s.network)}: ${mdUrl(s.url)}`),
  ];
}

/** Markdown twin of the home page. */
export function indexMarkdown(profile: Profile, config: SiteConfig, posts: Post[]): string {
  const place = locationLine(profile.basics.location);
  const lines = [
    ...heading(profile.basics.name, profile.basics.label ?? config.title, profile.basics.summary),
    ...(place ? [`Location: ${mdText(place)}`, ""] : []),
    ...section("Experience", workLines(profile.work)),
    ...section("Projects", projectLines(profile.projects)),
    ...section("Writing", posts.map((p) => `- ${link(p.title, absoluteUrl(config, `${postPath(p.slug)}.md`))} (${p.date}): ${mdText(p.description)}`)),
    ...section("Links", linkLines(profile, config)),
    `Full resume: ${mdUrl(absoluteUrl(config, "/resume.md"))}`,
  ];
  return `${lines.join("\n").trimEnd()}\n`;
}

/** Markdown twin of /resume, built from the JSON Resume file. */
export function resumeMarkdown(resume: JsonResume): string {
  const { basics } = resume;
  const place = locationLine(basics.location);
  const lines = [
    ...heading(basics.name, basics.label, basics.summary),
    ...(place ? [`Location: ${mdText(place)}`, ""] : []),
    ...section("Experience", workLines(resume.work)),
    ...section("Education", educationLines(resume.education)),
    ...section("Skills", skillLines(resume)),
    ...section(
      "Certificates",
      (resume.certificates ?? []).map((c) => `- ${mdText([c.name, c.issuer].filter(Boolean).join(", "))}`),
    ),
  ];
  return `${lines.join("\n").trimEnd()}\n`;
}

/** Markdown twin of a post. */
export function postMarkdown(post: Post, config: SiteConfig): string {
  const modified = post.updated ? `, updated ${post.updated}` : "";
  return [
    `# ${mdText(post.title)}`,
    "",
    `> ${mdText(post.description)}`,
    "",
    `By ${mdText(config.name)}. Published ${post.date}${modified}. ${mdUrl(absoluteUrl(config, postPath(post.slug)))}`,
    "",
    post.body,
    "",
  ].join("\n");
}
