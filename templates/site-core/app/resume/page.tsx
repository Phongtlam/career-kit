import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { hasResumePdf } from "@/components/theme-kit/files";
import { breadcrumbNode, graph } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { getProfile, siteConfig } from "@/lib/site";
import { theme } from "@theme";

export const metadata: Metadata = pageMetadata(siteConfig, {
  path: "/resume",
  title: "Resume",
  description: `Resume of ${siteConfig.name}: ${siteConfig.title}.`,
  markdownPath: "/resume.md",
});

export default function ResumePage() {
  const { ResumeView } = theme;
  return (
    <>
      <JsonLd data={graph(breadcrumbNode(siteConfig, [{ name: "Resume", path: "/resume" }]))} />
      <ResumeView profile={getProfile()} hasResumePdf={hasResumePdf()} />
    </>
  );
}
