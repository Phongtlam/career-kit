import { formatMonth } from "@/lib/profile";
import type { ExperienceProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";
import { MetricText } from "./MetricText";

export function Experience({ work }: ExperienceProps) {
  if (work.length === 0) return null;
  return (
    <section aria-labelledby="experience" className="pl-section">
      <SectionHeading id="experience">Experience</SectionHeading>
      <div className="pl-stack">
        {work.map((job) => (
          <article key={`${job.name}-${job.startDate}`} className="pl-card pl-job">
            <div className="pl-card-top">
              <p className="pl-org">{job.url ? <a href={job.url}>{job.name}</a> : job.name}</p>
              <p className="pl-date-pill">
                <time dateTime={job.startDate}>{formatMonth(job.startDate)}</time>
                {" – "}
                {job.endDate ? <time dateTime={job.endDate}>{formatMonth(job.endDate)}</time> : "Present"}
              </p>
            </div>
            <h3 className="pl-card-title">{job.position}</h3>
            {job.summary ? <p>{job.summary}</p> : null}
            {job.highlights?.length ? (
              <ul className="pl-highlights">
                {job.highlights.map((highlight, index) => (
                  <li key={`${index}-${highlight}`}>
                    <MetricText text={highlight} />
                  </li>
                ))}
              </ul>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
