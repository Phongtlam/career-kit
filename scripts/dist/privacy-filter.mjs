#!/usr/bin/env node
import { createRequire as __createRequire } from "node:module";
const require = __createRequire(import.meta.url);

// src/privacy-filter.ts
import { writeFileSync } from "node:fs";

// src/lib/cli.ts
import { realpathSync } from "node:fs";
import { parseArgs as nodeParseArgs } from "node:util";
import { fileURLToPath } from "node:url";
var EXIT = { ok: 0, rejected: 1, usage: 2, runtime: 3 };
function isMain(metaUrl) {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(metaUrl));
  } catch {
    return false;
  }
}
var UsageError = class extends Error {
};
var withUsage = (message, usage) => new UsageError(usage ? `${message}
${usage}` : message);
function parseArgs(argv, spec = {}) {
  const options = {};
  for (const name of spec.string ?? []) options[name] = { type: "string" };
  for (const name of spec.boolean ?? []) options[name] = { type: "boolean" };
  for (const name of spec.multiple ?? []) options[name] = { type: "string", multiple: true };
  let parsed;
  try {
    parsed = nodeParseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (err) {
    throw withUsage(err.message, spec.usage);
  }
  const { min = 0, max = Number.POSITIVE_INFINITY } = spec.positionals ?? {};
  if (parsed.positionals.length < min || parsed.positionals.length > max) throw withUsage("wrong number of arguments", spec.usage);
  const result = { strings: {}, flags: {}, lists: {}, positionals: parsed.positionals };
  for (const [name, value] of Object.entries(parsed.values)) {
    if (Array.isArray(value)) result.lists[name] = value;
    else if (typeof value === "string") result.strings[name] = value;
    else if (value === true) result.flags[name] = true;
  }
  return result;
}
async function execute(body) {
  try {
    return await body();
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(err instanceof UsageError ? message : `\u2718 ${message}`);
    return err instanceof UsageError ? EXIT.usage : EXIT.runtime;
  }
}
async function runMain(main2) {
  process.exitCode = await execute(() => main2(process.argv.slice(2)));
}

// src/lib/privacy.ts
var SURFACES = ["resume", "site", "resumeJson", "pdf"];
var PUBLIC_SURFACES = ["site", "resumeJson", "pdf"];
var DEFAULT_FLAGS = {
  phone: { resume: true, site: false, resumeJson: false, pdf: false },
  address: { resume: true, site: false, resumeJson: false, pdf: false },
  email: { resume: true, site: true, resumeJson: true, pdf: true },
  location: { resume: true, site: true, resumeJson: true, pdf: true }
};
function isSurface(value) {
  return SURFACES.includes(value);
}
function allowed(profile, field, surface) {
  return profile["x-careerkit"]?.privacy?.[field]?.[surface] ?? DEFAULT_FLAGS[field][surface];
}
var REDACTION = "[redacted]";
var MIN_PHONE_DIGITS = 6;
var MAX_PHONE_GAP = 3;
var WORD_CHAR = "\\p{L}\\p{N}";
var escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var MAX_COUNTRY_CODE_DIGITS = 3;
var NATIONAL_NUMBER_DIGITS = 10;
var SEPARATORS = "[\\s.\\-()]";
function phoneDigitForms(digits) {
  const forms = /* @__PURE__ */ new Set([digits]);
  if (digits.length > NATIONAL_NUMBER_DIGITS) forms.add(digits.slice(-NATIONAL_NUMBER_DIGITS));
  for (let cc = 1; cc <= MAX_COUNTRY_CODE_DIGITS; cc += 1) {
    if (digits.length - cc >= MIN_PHONE_DIGITS + 1 && digits.length > NATIONAL_NUMBER_DIGITS - 1) forms.add(digits.slice(cc));
  }
  return [...forms].sort((a, b) => b.length - a.length);
}
function phonePattern(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < MIN_PHONE_DIGITS) return void 0;
  const gap = `${SEPARATORS}{0,${MAX_PHONE_GAP}}`;
  const forms = phoneDigitForms(digits).map((form) => [...form].join(gap));
  const prefix = `(?:(?:\\+|00)${SEPARATORS}*\\d{1,${MAX_COUNTRY_CODE_DIGITS}}${SEPARATORS}*)?`;
  return new RegExp(`(?<![${WORD_CHAR}])${prefix}\\(?(?:${forms.join("|")})(?![${WORD_CHAR}])`, "gu");
}
function literalPattern(value) {
  const trimmed = value.trim();
  if (!trimmed) return void 0;
  return new RegExp(`(?<![${WORD_CHAR}])${escapeRegex(trimmed).replace(/\s+/g, "\\s+")}(?![${WORD_CHAR}])`, "giu");
}
function hiddenValuePatterns(profile, surface) {
  const { phone, email, location } = profile.basics;
  const showLocation = allowed(profile, "location", surface);
  const showAddress = showLocation && allowed(profile, "address", surface);
  return [
    !allowed(profile, "phone", surface) && phone ? phonePattern(phone) : void 0,
    !allowed(profile, "email", surface) && email ? literalPattern(email) : void 0,
    !showAddress && location?.address ? literalPattern(location.address) : void 0,
    !showAddress && location?.postalCode ? literalPattern(location.postalCode) : void 0
  ].filter((p) => p !== void 0);
}
function redactDeep(value, patterns) {
  if (typeof value === "string") return patterns.reduce((text, re) => text.replace(re, REDACTION), value);
  if (Array.isArray(value)) return value.map((v) => redactDeep(v, patterns));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactDeep(v, patterns)]));
  }
  return value;
}
var PUBLIC_EXTENSION_KEYS = ["version", "site", "writing"];
function stripExtension(ext) {
  return Object.fromEntries(Object.entries(ext).filter(([k]) => PUBLIC_EXTENSION_KEYS.includes(k)));
}
function privacyFilter(profile, surface) {
  if (!isSurface(surface)) {
    throw new Error(`unknown surface "${surface}" (expected one of: ${SURFACES.join(", ")})`);
  }
  const out = structuredClone(profile);
  const { basics } = out;
  const patterns = PUBLIC_SURFACES.includes(surface) ? hiddenValuePatterns(profile, surface) : [];
  if (!allowed(profile, "phone", surface)) delete basics.phone;
  if (!allowed(profile, "email", surface)) delete basics.email;
  if (!allowed(profile, "location", surface)) {
    delete basics.location;
  } else if (basics.location && !allowed(profile, "address", surface)) {
    delete basics.location.address;
    delete basics.location.postalCode;
  }
  if (!PUBLIC_SURFACES.includes(surface)) return out;
  delete out.references;
  if (out["x-careerkit"]) out["x-careerkit"] = stripExtension(out["x-careerkit"]);
  return redactDeep(out, patterns);
}

// src/lib/profile-load.ts
import { readFileSync } from "node:fs";
function loadProfile(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new Error(`cannot read profile ${path}: ${err.message}`);
  }
}

// src/privacy-filter.ts
var USAGE = `usage: privacy-filter <profile.json> --surface <${SURFACES.join("|")}> [--out <file>]`;
function main(argv) {
  const { strings, positionals } = parseArgs(argv, { string: ["surface", "out"], positionals: { min: 1, max: 1 }, usage: USAGE });
  const surface = strings["surface"];
  if (!surface) throw new UsageError(USAGE);
  if (!isSurface(surface)) throw new UsageError(`unknown surface "${surface}"
${USAGE}`);
  const json = JSON.stringify(privacyFilter(loadProfile(positionals[0]), surface), null, 2) + "\n";
  const out = strings["out"];
  if (out) writeFileSync(out, json);
  else process.stdout.write(json);
  return EXIT.ok;
}
if (isMain(import.meta.url)) await runMain(main);
export {
  main
};
