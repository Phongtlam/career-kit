import type { MetadataRoute } from "next";
import { buildSitemap } from "@/lib/sitemap";
import { getAllPosts, siteConfig } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap(siteConfig, getAllPosts());
}
