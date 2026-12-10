import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { getProfile, siteConfig } from "@/lib/site";
import { theme } from "@theme";

export const metadata: Metadata = pageMetadata(siteConfig, {
  path: "/projects",
  title: "Projects",
  description: `Projects by ${siteConfig.name}.`,
});

export default function ProjectsPage() {
  const { Projects } = theme;
  return (
    <>
      <JsonLd data={graph(breadcrumbNode(siteConfig, [{ name: "Projects", path: "/projects" }]))} />
      <Projects projects={getProfile().projects ?? []} headingLevel={1} />
    </>
  );
}
