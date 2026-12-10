import { locationLine } from "@/lib/profile";
import type { HeroProps } from "@/theme/contract";
import { RESUME_PDF_HREF } from "@/components/theme-kit/resume-pdf";
import { firstName, topSkills } from "./greeting";

export function Hero({ profile, config, hasResumePdf }: HeroProps) {
  const { basics } = profile;
  const place = locationLine(basics.location);
  const skills = topSkills(profile.skills ?? []);
  return (
    <section aria-labelledby="about" className="pl-hero">
      <p className="pl-kicker">{basics.name}</p>
      <h1 id="about" className="pl-greeting">
        Hi, I&rsquo;m <span className="pl-greeting-name">{firstName(basics.name)}</span>.
      </h1>
      <p className="pl-role">{basics.label ?? config.title}</p>
      {basics.summary ? <p className="pl-summary">{basics.summary}</p> : null}
      {place ? <p className="pl-place">{place}</p> : null}
      {skills.length ? (
        <ul className="pl-stickers" aria-label="Top skills">
          {skills.map((skill) => (
            <li key={skill}>{skill}</li>
          ))}
        </ul>
      ) : null}
      <ul className="pl-pills" aria-label="Links">
        <li>
          <a href="/resume" className="pl-pill pl-pill-primary">
            Resume
          </a>
        </li>
        {hasResumePdf ? (
          <li>
            <a href={RESUME_PDF_HREF} className="pl-pill">
              Resume PDF
            </a>
          </li>
        ) : null}
        {config.socials.map((social) => (
          <li key={social.url}>
            <a href={social.url} rel="me" className="pl-pill">
              {social.network}
            </a>
          </li>
        ))}
        {basics.email ? (
          <li>
            <a href={`mailto:${basics.email}`} className="pl-pill">
              Email
            </a>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
