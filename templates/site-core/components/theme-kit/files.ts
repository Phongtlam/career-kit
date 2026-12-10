// Server-only file checks that core runs for the themes; themes receive the results as props and do no I/O themselves.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { RESUME_PDF_HREF } from "./resume-pdf";

/** True when the site has a public/resume.pdf (checked when the page is built). */
export const hasResumePdf = (): boolean => existsSync(join(/*turbopackIgnore: true*/ process.cwd(), "public", RESUME_PDF_HREF));
