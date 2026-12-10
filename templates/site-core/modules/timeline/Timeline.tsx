import { formatMonth, type WorkEntry } from "../../lib/profile";
import { timelineEntries, timelineSpan } from "./entries";
import "./timeline.css";

export interface TimelineProps {
  work: WorkEntry[];
}

/**
 * Accessible 2D career timeline: an ordered list, oldest role first. Wide screens scroll sideways with scroll-snap, narrow
 * screens stack vertically. Every entry takes keyboard focus, which also scrolls it into view. CSS only; no client JavaScript.
 * Colours come from the --ck-* variables a theme sets on .ck-module (see each theme's stylesheet).
 */
export function Timeline({ work }: TimelineProps) {
  const entries = timelineEntries(work);
  const span = timelineSpan(entries, 0);
  if (!span) return null;
  return (
    <div className="ck-module ck-timeline">
      <p className="ck-timeline-span">{span.label}</p>
      <ol className="ck-timeline-track" aria-label="Career timeline, oldest role first">
        {entries.map((entry) => (
          <li key={entry.key} className="ck-timeline-item" tabIndex={0}>
            <p className="ck-timeline-year">
              <time dateTime={entry.start}>{entry.startYear}</time>
            </p>
            <div className="ck-timeline-card">
              <p className="ck-timeline-role">{entry.role}</p>
              <p className="ck-timeline-company">{entry.company}</p>
              <p className="ck-timeline-dates">
                <time dateTime={entry.start}>{formatMonth(entry.start)}</time>
                {" – "}
                {entry.end ? <time dateTime={entry.end}>{formatMonth(entry.end)}</time> : "Present"}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
