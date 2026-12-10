import { degreeLabel, locationLine } from "@/lib/profile";
import type { ResumeViewProps } from "@/theme/contract";
import { Experience } from "./Experience";
import { RESUME_PDF_HREF } from "@/components/theme-kit/resume-pdf";

export function ResumeView({ profile, hasResumePdf }: ResumeViewProps) {
  const { basics, education = [], skills = [], certificates = [] } = profile;
  const place = locationLine(basics.location);
  return (
    <article aria-labelledby="resume" className="pd-resume">
      <header className="pd-resume-head">
        <p className="pd-kicker">Resume</p>
        <h1 id="resume" className="pd-name">
          {basics.name}
        </h1>
        <p className="pd-role">{[basics.label, place].filter(Boolean).join(" · ")}</p>
        <p className="pd-formats pd-noprint">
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
        <section aria-labelledby="summary" className="pd-section">
          <h2 id="summary" className="pd-label">
            Summary
          </h2>
          <p className="pd-summary">{basics.summary}</p>
        </section>
      ) : null}
      <Experience work={profile.work ?? []} />
      {education.length ? (
        <section aria-labelledby="education" className="pd-section">
          <h2 id="education" className="pd-label">
            Education
          </h2>
          {education.map((entry) => (
            <p key={entry.institution} className="pd-line">
              {degreeLabel(entry) ? <span>{degreeLabel(entry)}, </span> : null}{entry.institution}
              {entry.endDate ? <span className="pd-dates"> · {entry.endDate.slice(0, 4)}</span> : null}
            </p>
          ))}
        </section>
      ) : null}
      {certificates.length ? (
        <section aria-labelledby="certificates" className="pd-section">
          <h2 id="certificates" className="pd-label">
            Certificates
          </h2>
          <ul className="pd-plain">
            {certificates.map((certificate) => (
              <li key={certificate.name}>{[certificate.name, certificate.issuer].filter(Boolean).join(", ")}</li>
            ))}
          </ul>
        </section>
      ) : null}
      {skills.length ? (
        <section aria-labelledby="skills" className="pd-section">
          <h2 id="skills" className="pd-label">
            Skills
          </h2>
          <dl className="pd-skills">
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
