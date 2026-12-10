import { indexMarkdown } from "@/lib/markdown";
import { TEXT_TYPES, textResponse } from "@/lib/responses";
import { getAllPosts, getProfile, siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export const GET = () => textResponse(indexMarkdown(getProfile(), siteConfig, getAllPosts()), TEXT_TYPES.markdown);
