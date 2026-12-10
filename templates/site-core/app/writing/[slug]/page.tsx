import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { blogPostingNode, breadcrumbNode, graph } from "@/lib/jsonld";
import { mdxComponents, mdxOptions } from "@/lib/mdx";
import { postMetadata } from "@/lib/metadata";
import { getAllPosts, siteConfig } from "@/lib/site";
import { getPost } from "@/lib/posts";
import { postPath } from "@/lib/urls";
import { theme } from "@theme";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = getPost((await params).slug);
  return post ? postMetadata(siteConfig, post) : {};
}

export default async function PostPage({ params }: Params) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  const { PostLayout } = theme;
  return (
    <>
      <JsonLd
        data={graph(
          breadcrumbNode(siteConfig, [
            { name: "Writing", path: "/writing" },
            { name: post.title, path: postPath(post.slug) },
          ]),
          blogPostingNode(post, siteConfig),
        )}
      />
      <PostLayout post={post}>
        <MDXRemote source={post.body} components={mdxComponents} options={{ mdxOptions }} />
      </PostLayout>
    </>
  );
}
