import type { ReactNode } from "react";
import type { HeadingLevel } from "@/theme/contract";

/** A section heading that is an h1 on its own page and an h2 inside the home page. */
export function SectionHeading({ level = 2, id, children }: { level?: HeadingLevel; id: string; children: ReactNode }) {
  return level === 1 ? <h1 id={id}>{children}</h1> : <h2 id={id}>{children}</h2>;
}
