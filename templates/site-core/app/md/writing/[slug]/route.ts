import { postMarkdown } from "@/lib/markdown";
import { getPost } from "@/lib/posts";
import { TEXT_TYPES, textResponse } from "@/lib/responses";
import { getAllPosts, siteConfig } from "@/lib/site";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => getAllPosts().map((p) => ({ slug: p.slug }));

// Served publicly as /writing/<slug>.md through the rewrite in next.config.ts.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  return post ? textResponse(postMarkdown(post, siteConfig), TEXT_TYPES.markdown) : textResponse("Not found\n", TEXT_TYPES.plain, 404);
}
