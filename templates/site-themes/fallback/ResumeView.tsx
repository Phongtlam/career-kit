import { degreeLabel } from "@/lib/profile";
import type { ResumeViewProps } from "@/theme/contract";
import { Experience } from "./Experience";

export function ResumeView({ profile }: ResumeViewProps) {
  const { basics, education = [], skills = [], certificates = [] } = profile;
  return (
    <article aria-labelledby="resume">
      <h1 id="resume">Resume: {basics.name}</h1>
      <p>
        <a href="/resume.json">resume.json</a> (JSON Resume) · <a href="/resume.md">resume.md</a> (markdown)
      </p>
      {basics.summary ? <p>{basics.summary}</p> : null}
      <Experience work={profile.work ?? []} />
      {education.length ? (
        <section aria-labelledby="education">
          <h2 id="education">Education</h2>
          {education.map((e) => (
            <p key={e.institution}>
              {degreeLabel(e) ? `${degreeLabel(e)}, ` : ""}{e.institution}
              {e.endDate ? ` (${e.endDate.slice(0, 4)})` : ""}
            </p>
          ))}
        </section>
      ) : null}
      {certificates.length ? (
        <section aria-labelledby="certificates">
          <h2 id="certificates">Certificates</h2>
          <ul>
            {certificates.map((c) => (
              <li key={c.name}>{[c.name, c.issuer].filter(Boolean).join(", ")}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {skills.length ? (
        <section aria-labelledby="skills">
          <h2 id="skills">Skills</h2>
          <dl>
            {skills.map((group) => (
              <div key={group.name}>
                <dt>{group.name}</dt>
                <dd>{(group.keywords ?? []).join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </article>
  );
}
