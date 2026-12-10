import { formatMonth } from "@/lib/profile";
import type { ExperienceProps } from "@/theme/contract";

export function Experience({ work }: ExperienceProps) {
  return (
    <section aria-labelledby="experience">
      <h2 id="experience">Experience</h2>
      {work.map((job) => (
        <article key={`${job.name}-${job.startDate}`}>
          <h3>
            {job.position}, {job.url ? <a href={job.url}>{job.name}</a> : job.name}
          </h3>
          <p>
            <time dateTime={job.startDate}>{formatMonth(job.startDate)}</time>
            {" – "}
            {job.endDate ? <time dateTime={job.endDate}>{formatMonth(job.endDate)}</time> : "Present"}
          </p>
          {job.summary ? <p>{job.summary}</p> : null}
          {job.highlights?.length ? (
            <ul>
              {job.highlights.map((h, index) => (
                <li key={`${index}-${h}`}>{h}</li>
              ))}
            </ul>
          ) : null}
        </article>
      ))}
    </section>
  );
}
