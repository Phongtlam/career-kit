// Privacy filter: removes contact details a surface is not allowed to show.
import type { CareerProfile, PrivacyField, PrivacyFlags } from "./profile";

export const SURFACES = ["resume", "site", "resumeJson", "pdf"] as const;
export type Surface = (typeof SURFACES)[number];

const PUBLIC_SURFACES: readonly Surface[] = ["site", "resumeJson", "pdf"];

// Used when x-careerkit.privacy has no flag for the field and surface.
// Phone and address are resume-only; email and location show everywhere.
const DEFAULT_FLAGS: Record<PrivacyField, Required<PrivacyFlags>> = {
  phone: { resume: true, site: false, resumeJson: false, pdf: false },
  address: { resume: true, site: false, resumeJson: false, pdf: false },
  email: { resume: true, site: true, resumeJson: true, pdf: true },
  location: { resume: true, site: true, resumeJson: true, pdf: true },
};

export function isSurface(value: string): value is Surface {
  return (SURFACES as readonly string[]).includes(value);
}

function allowed(profile: CareerProfile, field: PrivacyField, surface: Surface): boolean {
  return profile["x-careerkit"]?.privacy?.[field]?.[surface] ?? DEFAULT_FLAGS[field][surface];
}

export const REDACTION = "[redacted]";
const MIN_PHONE_DIGITS = 6;
const MAX_PHONE_GAP = 3;
const WORD_CHAR = "\\p{L}\\p{N}";

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MAX_COUNTRY_CODE_DIGITS = 3;
const NATIONAL_NUMBER_DIGITS = 10;
const SEPARATORS = "[\\s.\\-()]";

/** The digit strings a phone can appear as: all digits, and the national number once a 1-3 digit country code is removed. */
function phoneDigitForms(digits: string): string[] {
  const forms = new Set([digits]);
  if (digits.length > NATIONAL_NUMBER_DIGITS) forms.add(digits.slice(-NATIONAL_NUMBER_DIGITS));
  for (let cc = 1; cc <= MAX_COUNTRY_CODE_DIGITS; cc += 1) {
    if (digits.length - cc >= MIN_PHONE_DIGITS + 1 && digits.length > NATIONAL_NUMBER_DIGITS - 1) forms.add(digits.slice(cc));
  }
  return [...forms].sort((a, b) => b.length - a.length);
}

/**
 * Matches the phone in any formatting: separators (space . - and brackets) between digits, with or without the country code,
 * and an optional "+" or "00" country prefix that is redacted together with the number.
 */
function phonePattern(phone: string): RegExp | undefined {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < MIN_PHONE_DIGITS) return undefined;
  const gap = `${SEPARATORS}{0,${MAX_PHONE_GAP}}`;
  const forms = phoneDigitForms(digits).map((form) => [...form].join(gap));
  const prefix = `(?:(?:\\+|00)${SEPARATORS}*\\d{1,${MAX_COUNTRY_CODE_DIGITS}}${SEPARATORS}*)?`;
  return new RegExp(`(?<![${WORD_CHAR}])${prefix}\\(?(?:${forms.join("|")})(?![${WORD_CHAR}])`, "gu");
}

function literalPattern(value: string): RegExp | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return new RegExp(`(?<![${WORD_CHAR}])${escapeRegex(trimmed).replace(/\s+/g, "\\s+")}(?![${WORD_CHAR}])`, "giu");
}

/** One pattern per contact value that this surface hides. */
function hiddenValuePatterns(profile: CareerProfile, surface: Surface): RegExp[] {
  const { phone, email, location } = profile.basics;
  const showLocation = allowed(profile, "location", surface);
  const showAddress = showLocation && allowed(profile, "address", surface);
  return [
    !allowed(profile, "phone", surface) && phone ? phonePattern(phone) : undefined,
    !allowed(profile, "email", surface) && email ? literalPattern(email) : undefined,
    !showAddress && location?.address ? literalPattern(location.address) : undefined,
    !showAddress && location?.postalCode ? literalPattern(location.postalCode) : undefined,
  ].filter((p): p is RegExp => p !== undefined);
}

function redactDeep(value: unknown, patterns: RegExp[]): unknown {
  if (typeof value === "string") return patterns.reduce((text, re) => text.replace(re, REDACTION), value);
  if (Array.isArray(value)) return value.map((v) => redactDeep(v, patterns));
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redactDeep(v, patterns)]));
  }
  return value;
}

const PUBLIC_EXTENSION_KEYS = ["version", "site", "writing"] as const;

function stripExtension(ext: NonNullable<CareerProfile["x-careerkit"]>): NonNullable<CareerProfile["x-careerkit"]> {
  return Object.fromEntries(Object.entries(ext).filter(([k]) => (PUBLIC_EXTENSION_KEYS as readonly string[]).includes(k))) as typeof ext;
}

/** Returns a copy of `profile` safe to show on `surface`. Never mutates the input. */
export function privacyFilter(profile: CareerProfile, surface: Surface): CareerProfile {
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
  return redactDeep(out, patterns) as CareerProfile;
}
