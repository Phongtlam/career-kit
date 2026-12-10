import { getResume } from "@/lib/profile";
import { TEXT_TYPES, textResponse } from "@/lib/responses";

export const dynamic = "force-static";

export const GET = () => textResponse(`${JSON.stringify(getResume(), null, 2)}\n`, TEXT_TYPES.json);
