import type { ContactProps } from "@/theme/contract";

export function Contact({ profile, config }: ContactProps) {
  const { email } = profile.basics;
  return (
    <section aria-labelledby="contact" className="pro-section">
      <h2 id="contact" className="pro-label">
        Contact
      </h2>
      <ul className="pro-plain pro-contact">
        {email ? (
          <li>
            <span>Email</span> <a href={`mailto:${email}`}>{email}</a>
          </li>
        ) : null}
        {config.socials.map((social) => (
          <li key={social.url}>
            <span>{social.network}</span>{" "}
            <a href={social.url} rel="me">
              {social.url.replace(/^https?:\/\/(www\.)?/, "")}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
