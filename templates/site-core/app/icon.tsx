import { ImageResponse } from "next/og";
import { ogColors } from "@/lib/og";
import { iconInitial } from "@/lib/og-text";
import { siteConfig } from "@/lib/site";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** A default favicon: the first letter of the site name on the OG colours; a plain disc when the letter is not Latin (no font download). */
export default function Icon() {
  const { background, foreground } = ogColors(siteConfig);
  const initial = iconInitial(siteConfig.name);
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background, color: foreground, fontSize: 22 }}>{initial ?? <div style={{ width: 14, height: 14, borderRadius: 7, background: foreground }} />}</div>,
    size,
  );
}
