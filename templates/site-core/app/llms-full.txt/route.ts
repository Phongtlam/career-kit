import { llmsFullTxt } from "@/lib/llms";
import { TEXT_TYPES, textResponse } from "@/lib/responses";
import { getAllPosts, getProfile, getResume, siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export const GET = () => textResponse(llmsFullTxt(getProfile(), getResume(), siteConfig, getAllPosts()), TEXT_TYPES.plain);
