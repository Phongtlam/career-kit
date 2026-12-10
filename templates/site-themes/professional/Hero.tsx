import { locationLine } from "@/lib/profile";
import type { HeroProps } from "@/theme/contract";
import { RESUME_PDF_HREF } from "@/components/theme-kit/resume-pdf";

export function Hero({ profile, config, hasResumePdf }: HeroProps) {
  const { basics } = profile;
  const place = locationLine(basics.location);
  return (
    <section aria-labelledby="about" className="pro-hero">
      <h1 id="about" className="pro-name">
        {basics.name}
      </h1>
      <p className="pro-role">{basics.label ?? config.title}</p>
      {basics.summary ? <p className="pro-summary">{basics.summary}</p> : null}
      {place ? <p className="pro-place">{place}</p> : null}
      <ul className="pro-links" aria-label="Links">
        <li>
          <a href="/resume">Resume</a>
        </li>
        {hasResumePdf ? (
          <li>
            <a href={RESUME_PDF_HREF}>Resume PDF</a>
          </li>
        ) : null}
        {config.socials.map((social) => (
          <li key={social.url}>
            <a href={social.url} rel="me">
              {social.network}
            </a>
          </li>
        ))}
        {basics.email ? (
          <li>
            <a href={`mailto:${basics.email}`}>Email</a>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
