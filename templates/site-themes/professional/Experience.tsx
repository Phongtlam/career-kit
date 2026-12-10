import { formatMonth } from "@/lib/profile";
import type { ExperienceProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";
import { MetricText } from "./MetricText";

export function Experience({ work }: ExperienceProps) {
  if (work.length === 0) return null;
  return (
    <section aria-labelledby="experience" className="pro-section">
      <SectionHeading id="experience">Experience</SectionHeading>
      {work.map((job) => (
        <article key={`${job.name}-${job.startDate}`} className="pro-entry">
          <div className="pro-entry-meta">
            <p className="pro-org">{job.url ? <a href={job.url}>{job.name}</a> : job.name}</p>
            <p className="pro-dates">
              <time dateTime={job.startDate}>{formatMonth(job.startDate)}</time>
              {" – "}
              {job.endDate ? <time dateTime={job.endDate}>{formatMonth(job.endDate)}</time> : "Present"}
            </p>
          </div>
          <div className="pro-entry-body">
            <h3 className="pro-entry-title">{job.position}</h3>
            {job.summary ? <p>{job.summary}</p> : null}
            {job.highlights?.length ? (
              <ul className="pro-highlights">
                {job.highlights.map((highlight, index) => (
                  <li key={`${index}-${highlight}`}>
                    <MetricText text={highlight} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </article>
      ))}
    </section>
  );
}
