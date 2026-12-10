// Pure data for the career timeline: work entries ordered oldest first, with display dates.
import { formatRange, type WorkEntry } from "../../lib/profile";

export interface TimelineEntry {
  key: string;
  role: string;
  company: string;
  url?: string;
  /** YYYY or YYYY-MM, as in the profile. */
  start: string;
  end?: string;
  current: boolean;
  startYear: number;
  endYear: number | undefined;
  /** "Mar 2019 – Aug 2022" */
  range: string;
  summary?: string;
}

const yearOf = (date: string): number => Number.parseInt(date.slice(0, 4), 10);
/** Open-ended roles sort after closed ones that started on the same date. */
const OPEN_END = "9999-99";

export function timelineEntries(work: WorkEntry[]): TimelineEntry[] {
  return [...work]
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || (a.endDate ?? OPEN_END).localeCompare(b.endDate ?? OPEN_END))
    .map((job, index) => ({
      key: `${index}-${job.name}-${job.startDate}`,
      role: job.position,
      company: job.name,
      ...(job.url ? { url: job.url } : {}),
      start: job.startDate,
      ...(job.endDate ? { end: job.endDate } : {}),
      current: !job.endDate,
      startYear: yearOf(job.startDate),
      endYear: job.endDate ? yearOf(job.endDate) : undefined,
      range: formatRange(job.startDate, job.endDate),
      ...(job.summary ? { summary: job.summary } : {}),
    }));
}

export interface TimelineSpan {
  from: number;
  to: number;
  label: string;
}

/** First start year to last end year (or `currentYear` while a role is open). */
export function timelineSpan(entries: TimelineEntry[], currentYear: number): TimelineSpan | undefined {
  const first = entries[0];
  if (!first) return undefined;
  const from = Math.min(...entries.map((e) => e.startYear));
  const to = entries.some((e) => e.current) ? currentYear : Math.max(...entries.map((e) => e.endYear ?? e.startYear));
  return { from, to, label: `${from} – ${entries.some((e) => e.current) ? "Present" : to}` };
}
