// Node-only: reads a career profile from disk. The browser-safe types and validation live in profile.ts.
import { readFileSync } from "node:fs";
import type { CareerProfile } from "./profile";

export function loadProfile(path: string): CareerProfile {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as CareerProfile;
  } catch (err) {
    throw new Error(`cannot read profile ${path}: ${(err as Error).message}`);
  }
}
