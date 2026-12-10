import type { ReactNode } from "react";
import { theme } from "@theme";

/** One optional module on the home page: the theme's section wrapper and heading around core's module component. */
export function ModuleSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const { SectionHeading, sectionClassName } = theme;
  return (
    <section aria-labelledby={id} className={sectionClassName}>
      <SectionHeading id={id}>{title}</SectionHeading>
      {children}
    </section>
  );
}
