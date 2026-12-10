import { buildRss } from "@/lib/rss";
import { TEXT_TYPES, textResponse } from "@/lib/responses";
import { getAllPosts, siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export const GET = () => textResponse(buildRss(siteConfig, getAllPosts()), TEXT_TYPES.rss);
