import { notFound } from "next/navigation";
import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og";
import { ogCard } from "@/lib/og-card";
import { getPost } from "@/lib/posts";
import { getAllPosts, siteConfig } from "@/lib/site";

export const alt = `Article by ${siteConfig.name}`;
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export const generateStaticParams = () => getAllPosts().map((p) => ({ slug: p.slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return ogCard(siteConfig, post.title, siteConfig.name);
}
