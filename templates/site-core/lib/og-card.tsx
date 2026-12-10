import { ImageResponse } from "next/og";
import { OG_SIZE, ogColors } from "./og";
import { ogLines } from "./og-text";
import type { SiteConfig } from "./site-config-types";

const HEADLINE_SIZE = 72;
const SUBLINE_SIZE = 36;
const PADDING = 80;

/** A text-only card: headline and subline on the configured colours. No external fonts or images (see lib/og-text.ts). */
export function ogCard(config: SiteConfig, requestedHeadline: string, requestedSubline: string) {
  const { headline, subline } = ogLines(config, requestedHeadline, requestedSubline);
  const { background, foreground } = ogColors(config);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: PADDING, background, color: foreground }}>
        <div style={{ display: "flex", fontSize: HEADLINE_SIZE, fontWeight: 700, lineHeight: 1.15 }}>{headline}</div>
        {subline ? <div style={{ display: "flex", fontSize: SUBLINE_SIZE, marginTop: 24, opacity: 0.85 }}>{subline}</div> : null}
      </div>
    ),
    { ...OG_SIZE },
  );
}
