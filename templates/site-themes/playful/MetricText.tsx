import { splitMetrics } from "@/components/theme-kit/metrics";

/** Text with its numbers highlighted like marker pen. */
export function MetricText({ text }: { text: string }) {
  return (
    <>
      {splitMetrics(text).map((part, index) =>
        part.metric ? (
          <mark key={index} className="pl-mark">
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
