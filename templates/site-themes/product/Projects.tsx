import { formatRange } from "@/lib/profile";
import type { ProjectsProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";
import { MetricText } from "./MetricText";

export function Projects({ projects, headingLevel }: ProjectsProps) {
  const Title = headingLevel === 1 ? "h2" : "h3";
  return (
    <section aria-labelledby="projects" className="pd-section">
      <SectionHeading level={headingLevel} id="projects">
        Projects
      </SectionHeading>
      {projects.length === 0 ? <p className="pd-empty">No projects yet.</p> : null}
      <div className="pd-grid">
        {projects.map((project) => {
          const range = formatRange(project.startDate, project.endDate);
          return (
            <article key={project.name} className="pd-card pd-project">
              {range ? <p className="pd-dates pd-meta">{range}</p> : null}
              <Title className="pd-case-title">{project.url ? <a href={project.url}>{project.name}</a> : project.name}</Title>
              {project.description ? <p className="pd-project-desc">{project.description}</p> : null}
              {project.highlights?.length ? (
                <ul className="pd-plain pd-project-points">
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
