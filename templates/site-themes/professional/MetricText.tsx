import { splitMetrics } from "@/components/theme-kit/metrics";

/** Text with its numbers set as metrics (tabular figures, heavier weight). */
export function MetricText({ text }: { text: string }) {
  return (
    <>
      {splitMetrics(text).map((part, index) =>
        part.metric ? (
          <span key={index} className="pro-num">
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
