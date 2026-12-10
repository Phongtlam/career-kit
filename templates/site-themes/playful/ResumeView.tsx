import { degreeLabel, locationLine } from "@/lib/profile";
import type { ResumeViewProps } from "@/theme/contract";
import { Experience } from "./Experience";
import { RESUME_PDF_HREF } from "@/components/theme-kit/resume-pdf";

export function ResumeView({ profile, hasResumePdf }: ResumeViewProps) {
  const { basics, education = [], skills = [], certificates = [] } = profile;
  const place = locationLine(basics.location);
  return (
    <article aria-labelledby="resume" className="pl-resume">
      <header className="pl-resume-head">
        <p className="pl-kicker">Resume</p>
        <h1 id="resume" className="pl-heading pl-resume-name">
          {basics.name}
        </h1>
        <p className="pl-role">{[basics.label, place].filter(Boolean).join(" · ")}</p>
        <p className="pl-formats pl-noprint">
          Also available as <a href="/resume.json">JSON Resume</a>, <a href="/resume.md">Markdown</a>
          {hasResumePdf ? (
            <>
              {" "}
              and <a href={RESUME_PDF_HREF}>PDF</a>
            </>
          ) : null}
          .
        </p>
      </header>
      {basics.summary ? (
        <section aria-labelledby="summary" className="pl-section">
          <h2 id="summary" className="pl-heading">
            Summary
          </h2>
          <p className="pl-summary">{basics.summary}</p>
        </section>
      ) : null}
      <Experience work={profile.work ?? []} />
      {education.length ? (
        <section aria-labelledby="education" className="pl-section">
          <h2 id="education" className="pl-heading">
            Education
          </h2>
          {education.map((entry) => (
            <p key={entry.institution} className="pl-line">
              {degreeLabel(entry) ? <span>{degreeLabel(entry)}, </span> : null}{entry.institution}
              {entry.endDate ? <span className="pl-muted"> · {entry.endDate.slice(0, 4)}</span> : null}
            </p>
          ))}
        </section>
      ) : null}
      {certificates.length ? (
        <section aria-labelledby="certificates" className="pl-section">
          <h2 id="certificates" className="pl-heading">
            Certificates
          </h2>
          <ul className="pl-plain">
            {certificates.map((certificate) => (
              <li key={certificate.name}>{[certificate.name, certificate.issuer].filter(Boolean).join(", ")}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {skills.length ? (
        <section aria-labelledby="skills" className="pl-section">
          <h2 id="skills" className="pl-heading">
            Skills
          </h2>
          <dl className="pl-skills">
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
