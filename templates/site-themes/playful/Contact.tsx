import type { ContactProps } from "@/theme/contract";

export function Contact({ profile, config }: ContactProps) {
  const { email } = profile.basics;
  return (
    <section aria-labelledby="contact" className="pl-section">
      <h2 id="contact" className="pl-heading">
        Say hello
      </h2>
      <ul className="pl-contact">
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
