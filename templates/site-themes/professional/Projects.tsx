import { formatRange } from "@/lib/profile";
import type { ProjectsProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";
import { MetricText } from "./MetricText";

export function Projects({ projects, headingLevel }: ProjectsProps) {
  const Title = headingLevel === 1 ? "h2" : "h3";
  return (
    <section aria-labelledby="projects" className="pro-section">
      <SectionHeading level={headingLevel} id="projects">
        Projects
      </SectionHeading>
      {projects.length === 0 ? <p className="pro-empty">No projects yet.</p> : null}
      {projects.map((project) => {
        const range = formatRange(project.startDate, project.endDate);
        return (
          <article key={project.name} className="pro-entry">
            <div className="pro-entry-meta">{range ? <p className="pro-dates">{range}</p> : null}</div>
            <div className="pro-entry-body">
              <Title className="pro-entry-title">{project.url ? <a href={project.url}>{project.name}</a> : project.name}</Title>
              {project.description ? <p>{project.description}</p> : null}
              {project.highlights?.length ? (
                <ul className="pro-highlights">
                  {project.highlights.map((highlight, index) => (
                    <li key={`${index}-${highlight}`}>
                      <MetricText text={highlight} />
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </article>
        );
      })}
    </section>
  );
}
