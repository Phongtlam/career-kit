import type { ReactNode } from "react";
import type { HeadingLevel } from "@/theme/contract";

/** The small-caps label that opens a section: an h1 on its own page, an h2 inside the home page. */
export function SectionHeading({ level = 2, id, children }: { level?: HeadingLevel; id: string; children: ReactNode }) {
  const Tag = level === 1 ? "h1" : "h2";
  return (
    <Tag id={id} className="pro-label">
      {children}
    </Tag>
  );
}
