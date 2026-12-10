import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og";
import { ogCard } from "@/lib/og-card";
import { siteConfig } from "@/lib/site";

export const alt = `${siteConfig.name}: ${siteConfig.title}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogCard(siteConfig, siteConfig.name, siteConfig.title);
}
