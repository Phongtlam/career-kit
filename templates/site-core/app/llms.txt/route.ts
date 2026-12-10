import { llmsTxt } from "@/lib/llms";
import { TEXT_TYPES, textResponse } from "@/lib/responses";
import { getAllPosts, getExternalPosts, getProfile, siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export const GET = () => textResponse(llmsTxt(getProfile(), siteConfig, getAllPosts(), getExternalPosts()), TEXT_TYPES.plain);
