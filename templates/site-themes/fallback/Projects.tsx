import type { ProjectsProps } from "@/theme/contract";
import { SectionHeading } from "./Heading";

export function Projects({ projects, headingLevel }: ProjectsProps) {
  const sub = headingLevel === 1 ? "h2" : "h3";
  const Item = sub;
  return (
    <section aria-labelledby="projects">
      <SectionHeading level={headingLevel} id="projects">
        Projects
      </SectionHeading>
      {projects.map((project) => (
        <article key={project.name}>
          <Item>{project.url ? <a href={project.url}>{project.name}</a> : project.name}</Item>
          {project.description ? <p>{project.description}</p> : null}
          {project.highlights?.length ? (
            <ul>
              {project.highlights.map((h, index) => (
                <li key={`${index}-${h}`}>{h}</li>
              ))}
            </ul>
          ) : null}
        </article>
      ))}
    </section>
  );
}
