import { locationLine } from "@/lib/profile";
import type { HeroProps } from "@/theme/contract";
import { RESUME_PDF_HREF } from "@/components/theme-kit/resume-pdf";
import { deriveKpis } from "./kpis";

export function Hero({ profile, config, hasResumePdf }: HeroProps) {
  const { basics } = profile;
  const place = locationLine(basics.location);
  const kpis = deriveKpis({ work: profile.work, projects: profile.projects });
  return (
    <section aria-labelledby="about" className={kpis.length ? "pd-hero pd-hero-split" : "pd-hero"}>
      <div className="pd-hero-copy">
        <p className="pd-kicker">{basics.label ?? config.title}</p>
        <h1 id="about" className="pd-name">
          {basics.name}
        </h1>
        {basics.summary ? <p className="pd-summary">{basics.summary}</p> : null}
        {place ? <p className="pd-place">{place}</p> : null}
        <ul className="pd-links" aria-label="Links">
          <li>
            <a href="/resume" className="pd-btn pd-btn-primary">
              Resume
            </a>
          </li>
          {hasResumePdf ? (
            <li>
              <a href={RESUME_PDF_HREF} className="pd-btn">
                Resume PDF
              </a>
            </li>
          ) : null}
          {config.socials.map((social) => (
            <li key={social.url}>
              <a href={social.url} rel="me" className="pd-btn">
                {social.network}
              </a>
            </li>
          ))}
          {basics.email ? (
            <li>
              <a href={`mailto:${basics.email}`} className="pd-btn">
                Email
              </a>
            </li>
          ) : null}
        </ul>
      </div>
      {kpis.length ? (
        <div role="group" aria-label="Impact at a glance" className="pd-kpis">
          <p className="pd-kpis-title" aria-hidden="true">
            Impact at a glance
          </p>
          <ul className="pd-kpi-grid">
            {kpis.map((kpi) => (
              <li key={kpi.id} className="pd-kpi" title={kpi.id.startsWith("metric") ? kpi.caption : undefined}>
                <p className="pd-kpi-value">{kpi.value}</p>
                <p className="pd-kpi-label">{kpi.label}</p>
                <p className="pd-kpi-caption">{kpi.caption}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
