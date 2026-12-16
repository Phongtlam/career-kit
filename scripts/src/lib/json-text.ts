// Plain text of a json document (browser-safe): every string value, without the x-careerkit bookkeeping.
const CAREERKIT_EXTENSION = "x-careerkit";

export function jsonStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(jsonStrings);
  if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => (k === CAREERKIT_EXTENSION ? [] : jsonStrings(v)));
  return [];
}
