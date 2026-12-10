import { resumeMarkdown } from "@/lib/markdown";
import { TEXT_TYPES, textResponse } from "@/lib/responses";
import { getResume } from "@/lib/site";

export const dynamic = "force-static";

export const GET = () => textResponse(resumeMarkdown(getResume()), TEXT_TYPES.markdown);
