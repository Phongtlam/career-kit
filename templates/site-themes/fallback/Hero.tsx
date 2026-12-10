import { locationLine } from "@/lib/profile";
import type { HeroProps } from "@/theme/contract";

export function Hero({ profile, config }: HeroProps) {
  const { basics } = profile;
  const place = locationLine(basics.location);
  return (
    <section aria-labelledby="about">
      <h1 id="about">{basics.name}</h1>
      <p>{basics.label ?? config.title}</p>
      {place ? <p>{place}</p> : null}
      {basics.summary ? <p>{basics.summary}</p> : null}
    </section>
  );
}
