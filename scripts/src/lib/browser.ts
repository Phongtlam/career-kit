// Browser-safe entry: the plugin's pure logic with no node:* imports, for bundling into a browser extension.
// test/browser-bundle.test.ts bundles this file for the browser and runs it with no Node globals; keep it that way.
// Not a CLI entry (only top-level src/*.ts files are).
export { compareJd, jdBullets, parseJd, type JdReport } from "./jd";
export { findTerms, findTermSpans } from "./terms";
export { applyTailoring, type TailoringInput, type TailoringResult, type Violation, type Change } from "./tailoring";
export { validateProfile, factPointers, type CareerProfile, type ValidationResult } from "./profile";
export { privacyFilter, SURFACES, type Surface } from "./privacy";
export { traceLetterText, type Claim, type CoverageItem, type TraceReport, type TraceTextOptions } from "./claim-trace";
export { jsonStrings } from "./json-text";
export { parseLetter } from "./letter";
export { buildResumeModel, validateVariant, type ResumeModel, type Variant, type ModelOptions } from "./resume-model";
export { getPreset, PRESET_NAMES, type Preset } from "./preset";
export { renderHtml } from "./resume-html";
export { renderMd, renderTxt } from "./resume-text";
export { renderDocx } from "./resume-docx";
export { renderLetterDocx, formatLetterDate, modelFromBody, type LetterModel } from "./letter-docx";
