// "Impact at a glance": the tiles in the hero are derived from the profile and nothing else. Every number is counted
// from the data or copied from a highlight; with nothing to show the list is empty (no placeholder tiles).
import { splitMetrics } from "@/components/theme-kit/metrics";

export interface KpiWork {
  startDate?: string;
  endDate?: string;
  highlights?: string[];
}
export interface KpiProject {
  highlights?: string[];
}
export interface KpiInput {
  work?: KpiWork[];
  projects?: KpiProject[];
}
export interface Kpi {
  id: "years" | "roles" | "projects" | "metric-1" | "metric-2";
  value: string;
  label: string;
  /** Short supporting text; for metric tiles the full source highlight (the page truncates it visually). */
  caption: string;
}

const MAX_TILES = 4;
const MAX_METRIC_TILES = 2;
const MONTHS_PER_YEAR = 12;
// A percent or a currency sign always reads as an outcome; a bare K/M/B/x magnitude (4K video, Windows 10x) needs an outcome word nearby.
const SELF_EVIDENT_METRIC = /%$|^\$/;
const MAGNITUDE_METRIC = /[kKMBx]$/;
const OUTCOME_CUE = /\b(?:cut|reduc|increas|grew|grow|improv|lift|boost|sav|drop|decreas|faster|slower|by\b|from\b)/i;
const CUE_WINDOW_BEFORE = 40;
const CUE_WINDOW_AFTER = 8;

/** Months since year 0 for "2022", "2022-03" or "2022-03-15"; undefined when the value is not a date. */
function monthIndex(value: string | undefined): number | undefined {
  const match = value ? /^(\d{4})(?:-(\d{2}))?/.exec(value) : null;
  if (!match) return undefined;
  return Number(match[1]) * MONTHS_PER_YEAR + (match[2] ? Number(match[2]) - 1 : 0);
}

/** Whole years covered by the roles: overlapping roles count once and gaps between roles are left out. */
function experienceYears(work: KpiWork[], now: Date): number | undefined {
  const today = now.getUTCFullYear() * MONTHS_PER_YEAR + now.getUTCMonth();
  const spans = work
    .map((w) => ({ start: monthIndex(w.startDate), end: w.endDate ? (monthIndex(w.endDate) ?? today) : today }))
    .filter((span): span is { start: number; end: number } => span.start !== undefined)
    .sort((a, b) => a.start - b.start);
  if (spans.length === 0) return undefined;
  let months = 0;
  let coveredTo = -Infinity;
  for (const { start, end } of spans) {
    const from = Math.max(start, coveredTo);
    if (end > from) months += end - from;
    coveredTo = Math.max(coveredTo, end);
  }
  return Math.floor(months / MONTHS_PER_YEAR);
}

/** True when `text` (a number part) at `offset` in `highlight` reads as an outcome rather than a product name or format. */
function isOutcome(text: string, offset: number, highlight: string): boolean {
  if (SELF_EVIDENT_METRIC.test(text)) return true;
  if (!MAGNITUDE_METRIC.test(text)) return false;
  const near = highlight.slice(Math.max(0, offset - CUE_WINDOW_BEFORE), offset + text.length + CUE_WINDOW_AFTER);
  return OUTCOME_CUE.test(near);
}

function outcomeMetrics(profile: KpiInput): { value: string; highlight: string }[] {
  const highlights = [...(profile.work ?? []), ...(profile.projects ?? [])].flatMap((entry) => entry.highlights ?? []);
  const seen = new Set<string>();
  const found: { value: string; highlight: string }[] = [];
  for (const highlight of highlights) {
    const key = highlight.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    let offset = 0;
    for (const part of splitMetrics(highlight)) {
      if (part.metric && isOutcome(part.text, offset, highlight)) {
        found.push({ value: part.text, highlight });
        break;
      }
      offset += part.text.length;
    }
  }
  return found;
}

export function deriveKpis(profile: KpiInput, now: Date = new Date()): Kpi[] {
  const work = profile.work ?? [];
  const projects = profile.projects ?? [];
  const tiles: Kpi[] = [];
  const years = experienceYears(work, now);
  if (years !== undefined && years >= 1) {
    tiles.push({ id: "years", value: String(years), label: years === 1 ? "Year of experience" : "Years of experience", caption: `Across ${work.length} ${work.length === 1 ? "role" : "roles"}` });
  } else if (work.length > 0) {
    tiles.push({ id: "roles", value: String(work.length), label: work.length === 1 ? "Role" : "Roles", caption: "Experience to date" });
  }
  if (projects.length > 0) {
    tiles.push({ id: "projects", value: String(projects.length), label: projects.length === 1 ? "Project" : "Projects", caption: "Case studies below" });
  }
  outcomeMetrics(profile)
    .slice(0, MAX_METRIC_TILES)
    .forEach((metric, index) => tiles.push({ id: index === 0 ? "metric-1" : "metric-2", value: metric.value, label: "Impact", caption: metric.highlight }));
  return tiles.slice(0, MAX_TILES);
}
