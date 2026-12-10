// Resume presets: layout and typography shared by the docx and HTML writers.
import classic from "../../../templates/resume/presets/classic.json";
import compact from "../../../templates/resume/presets/compact.json";
import modern from "../../../templates/resume/presets/modern.json";
import { MAX_BODY_PT, MIN_BODY_PT, SAFE_FONTS } from "./ats-constants";


export interface Preset {
  name: string;
  font: (typeof SAFE_FONTS)[number];
  sizes: { name: number; label: number; heading: number; body: number };
  marginsIn: { top: number; bottom: number; left: number; right: number };
  heading: { caps: boolean; rule: boolean; color?: string };
  spacing: { afterHeadingPt: number; betweenRolesPt: number; bulletIndentIn: number };
  page: PageFormat;
}

export const PAGE_FORMATS = ["letter", "a4"] as const;
export type PageFormat = (typeof PAGE_FORMATS)[number];
export const isPageFormat = (v: string): v is PageFormat => (PAGE_FORMATS as readonly string[]).includes(v);

export const PAGE_SIZES_IN = { letter: { width: 8.5, height: 11 }, a4: { width: 8.27, height: 11.69 } } as const;

const PRESETS: Record<string, Preset> = { classic, modern, compact } as Record<string, Preset>;
export const PRESET_NAMES = Object.keys(PRESETS);

/** Throws when a preset breaks the ATS rules (font list, body size range). */
export function assertAtsSafe(p: Preset): void {
  if (!(SAFE_FONTS as readonly string[]).includes(p.font)) throw new Error(`preset ${p.name}: font "${p.font}" is not ATS-safe`);
  if (p.sizes.body < MIN_BODY_PT || p.sizes.body > MAX_BODY_PT) {
    throw new Error(`preset ${p.name}: body size ${p.sizes.body}pt is outside ${MIN_BODY_PT}-${MAX_BODY_PT}pt`);
  }
}

export function getPreset(name: string): Preset {
  const preset = PRESETS[name];
  if (!preset) throw new Error(`unknown preset "${name}" (expected one of: ${PRESET_NAMES.join(", ")})`);
  assertAtsSafe(preset);
  return preset;
}

/** Text width between the margins, in inches. */
export function textWidthIn(p: Preset): number {
  return PAGE_SIZES_IN[p.page].width - p.marginsIn.left - p.marginsIn.right;
}
