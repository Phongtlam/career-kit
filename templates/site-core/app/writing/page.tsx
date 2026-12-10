import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbNode, graph } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/metadata";
import { getAllPosts, getExternalPosts, siteConfig } from "@/lib/site";
import { theme } from "@theme";

export const metadata: Metadata = pageMetadata(siteConfig, {
  path: "/writing",
  title: "Writing",
  description: `Articles by ${siteConfig.name}.`,
});

export default function WritingPage() {
  const { WritingList } = theme;
  return (
    <>
      <JsonLd data={graph(breadcrumbNode(siteConfig, [{ name: "Writing", path: "/writing" }]))} />
      <WritingList posts={getAllPosts()} externalPosts={getExternalPosts()} headingLevel={1} />
    </>
  );
}
