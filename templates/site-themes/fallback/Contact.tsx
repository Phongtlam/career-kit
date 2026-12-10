import type { ContactProps } from "@/theme/contract";

export function Contact({ profile, config }: ContactProps) {
  const { email } = profile.basics;
  return (
    <section aria-labelledby="contact">
      <h2 id="contact">Contact</h2>
      <ul>
        {email ? (
          <li>
            Email: <a href={`mailto:${email}`}>{email}</a>
          </li>
        ) : null}
        {config.socials.map((s) => (
          <li key={s.url}>
            <a href={s.url} rel="me">
              {s.network}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
