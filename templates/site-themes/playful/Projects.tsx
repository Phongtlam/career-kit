import { formatRange } from "@/lib/profile";
import type { ProjectsProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";
import { MetricText } from "./MetricText";

export function Projects({ projects, headingLevel }: ProjectsProps) {
  const Title = headingLevel === 1 ? "h2" : "h3";
  return (
    <section aria-labelledby="projects" className="pl-section">
      <SectionHeading level={headingLevel} id="projects">
        Projects
      </SectionHeading>
      {projects.length === 0 ? <p className="pl-empty">No projects yet.</p> : null}
      <div className="pl-grid">
        {projects.map((project) => {
          const range = formatRange(project.startDate, project.endDate);
          return (
            <article key={project.name} className="pl-card pl-project">
              {range ? <p className="pl-date-pill">{range}</p> : null}
              <Title className="pl-card-title">{project.url ? <a href={project.url}>{project.name}</a> : project.name}</Title>
              {project.description ? <p>{project.description}</p> : null}
              {project.highlights?.length ? (
                <ul className="pl-highlights">
                  {project.highlights.map((highlight, index) => (
                    <li key={`${index}-${highlight}`}>
                      <MetricText text={highlight} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}
