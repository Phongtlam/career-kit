// Usage: drift --profile <profile.json> [--resume <docx|pdf|txt|md>] [--site-data <profile.public.json>] [--site-url <origin>]
//              [--surface resume|pdf] [--timeout-ms 10000] [--max-bytes 2000000]
// Compares the career profile with a resume file, a site's data/profile.public.json and/or the live /resume.json, by facts:
// work (company, position, dates), education, skills, projects, contacts, name, label and summary. Matching ignores case,
// spacing, punctuation, date formats and company suffixes (Inc, LLC). The profile is filtered for each source's privacy
// surface first, so a field hidden there is not drift (and one that shows up anyway is reported as extra).
// Prints { ok, sources, summary: {missing, extra, different}, items: [{ source, kind, path, profileValue, sourceValue }] }.
// --surface says which privacy surface a resume file was built for (default: pdf for .pdf, else resume).
// --site-url fetches only <origin>/resume.json (http or https, timeout, byte limit, same origin).
// Exit codes: 0 no drift, 1 drift found (report on stdout), 2 usage, 3 unreadable input or fetch failure.
import { extname } from "node:path";
import { EXIT, UsageError, isMain, parseArgs, parseHttpOrigin, parsePositiveInt, runMain } from "./lib/cli";
import { detectDrift, type DriftInput } from "./lib/drift-compare";
import { fetchResumeJson, readJsonFile, readResumeFile } from "./lib/drift-sources";
import { loadProfile } from "./lib/profile-load";
import { DEFAULT_MAX_BYTES, DEFAULT_TIMEOUT_MS } from "./lib/http-fetch";

const USAGE = "usage: drift --profile <profile.json> [--resume <docx|pdf|txt|md>] [--site-data <profile.public.json>] [--site-url <http(s)://origin>] [--surface resume|pdf] [--timeout-ms <ms>] [--max-bytes <n>]";
const RESUME_SURFACES = ["resume", "pdf"] as const;

function resumeSurface(value: string | undefined, path: string): (typeof RESUME_SURFACES)[number] {
  if (value === undefined) return extname(path).toLowerCase() === ".pdf" ? "pdf" : "resume";
  const surface = RESUME_SURFACES.find((s) => s === value);
  if (!surface) throw new UsageError(`--surface must be one of ${RESUME_SURFACES.join(", ")}, got "${value}"`);
  return surface;
}

export async function main(argv: string[]): Promise<number> {
  const { strings } = parseArgs(argv, { string: ["profile", "resume", "site-data", "site-url", "surface", "timeout-ms", "max-bytes"], positionals: { max: 0 }, usage: USAGE });
  const [profilePath, resume, siteData, siteUrl] = [strings["profile"], strings["resume"], strings["site-data"], strings["site-url"]];
  if (!profilePath) throw new UsageError(`--profile is required\n${USAGE}`);
  if (!resume && !siteData && !siteUrl) throw new UsageError(`give at least one of --resume, --site-data, --site-url\n${USAGE}`);
  const limits = { timeoutMs: parsePositiveInt(strings["timeout-ms"], "timeout-ms", DEFAULT_TIMEOUT_MS), maxBytes: parsePositiveInt(strings["max-bytes"], "max-bytes", DEFAULT_MAX_BYTES) };
  const surface = resume ? resumeSurface(strings["surface"], resume) : "resume";
  const origin = siteUrl ? parseHttpOrigin(siteUrl, "site-url") : undefined;
  const inputs: DriftInput[] = [];
  const profile = loadProfile(profilePath);
  if (resume) inputs.push({ source: "resume", surface, doc: await readResumeFile(resume) });
  if (siteData) inputs.push({ source: "site-data", surface: "site", data: readJsonFile(siteData) });
  if (origin) inputs.push({ source: "site-url", surface: "resumeJson", data: await fetchResumeJson(origin, limits) });
  const report = detectDrift(profile, inputs);
  console.log(JSON.stringify(report, null, 2));
  return report.ok ? EXIT.ok : EXIT.rejected;
}

if (isMain(import.meta.url)) await runMain(main);
