import { formatMonth } from "@/lib/profile";
import type { ExperienceProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";
import { MetricText } from "./MetricText";
import { orderOutcomes } from "./outcomes";

export function Experience({ work }: ExperienceProps) {
  if (work.length === 0) return null;
  return (
    <section aria-labelledby="experience" className="pd-section">
      <SectionHeading id="experience">Experience</SectionHeading>
      <div className="pd-stack">
        {work.map((job) => {
          const outcomes = orderOutcomes(job.highlights ?? []);
          return (
            <article key={`${job.name}-${job.startDate}`} className="pd-card pd-case">
              <header className="pd-case-head">
                <h3 className="pd-case-title">{job.position}</h3>
                <p className="pd-meta">
                  <span className="pd-org">{job.url ? <a href={job.url}>{job.name}</a> : job.name}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="pd-dates">
                    <time dateTime={job.startDate}>{formatMonth(job.startDate)}</time>
                    {" – "}
                    {job.endDate ? <time dateTime={job.endDate}>{formatMonth(job.endDate)}</time> : "Present"}
                  </span>
                </p>
              </header>
              {job.summary ? <p className="pd-case-summary">{job.summary}</p> : null}
              {outcomes.length ? (
                <>
                  <p className="pd-subhead">Key outcomes</p>
                  <ul className="pd-outcomes">
                    {outcomes.map((outcome, index) => (
                      <li key={`${index}-${outcome.text}`}>
                        {outcome.badge ? <span className="pd-badge">{outcome.badge}</span> : <span className="pd-dot" aria-hidden="true" />}
                        <span className="pd-outcome-text">
                          <MetricText text={outcome.text} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
