import { splitMetrics } from "@/components/theme-kit/metrics";

export interface Outcome {
  text: string;
  /** The first number in the highlight, shown as a badge; undefined when the highlight has no number. */
  badge?: string;
}

/** Highlights that contain numbers first (each tagged with its first number), the rest after, original order kept. */
export function orderOutcomes(highlights: string[]): Outcome[] {
  const tagged = highlights.map((text): Outcome => {
    const metric = splitMetrics(text).find((part) => part.metric);
    return metric ? { text, badge: metric.text } : { text };
  });
  return [...tagged.filter((o) => o.badge), ...tagged.filter((o) => !o.badge)];
}
