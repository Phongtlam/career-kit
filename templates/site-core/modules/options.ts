// The single source for the optional modules: their names, option types and every validation rule. Used by site-core at build and
// run time (next.config.ts through lib/csp.ts, the module components) and bundled into scripts/dist by esbuild, so profile-to-site
// and scaffold-site check exactly what the site checks. No imports from "@/" because next.config.ts loads this file.
import type { Profile } from "../lib/profile";

/** Every optional module, in the order the site and the docs list them. */
export const MODULE_NAMES = ["timeline", "map", "feedImport", "scheduling"] as const;
export type ModuleName = (typeof MODULE_NAMES)[number];
export type SiteModuleFlags = Record<ModuleName, boolean>;

export interface MapPlace {
  name: string;
  lat: number;
  lng: number;
}

/** Options of the optional modules. Present only for modules that take options; the flags in `modules` switch them on. */
export interface ModuleOptions {
  /** Places are public by intent: they are written into the page. `style` (a MapLibre style URL) turns on the interactive map. */
  map?: { places?: MapPlace[]; style?: string; hosts?: string[] };
  feedImport?: { url?: string };
  scheduling?: { url?: string };
}

/** What a profile may say per module: on/off, or an object with that module's options. */
export type ModuleSettings = {
  timeline?: boolean;
  map?: boolean | NonNullable<ModuleOptions["map"]>;
  feedImport?: boolean | NonNullable<ModuleOptions["feedImport"]>;
  scheduling?: boolean | NonNullable<ModuleOptions["scheduling"]>;
};

type WithOptions = { moduleOptions?: ModuleOptions };
type WithFlags = { modules: SiteModuleFlags };

/** Hosts a scheduling embed may come from; subdomain "www." and "app." are accepted for each. */
export const SCHEDULING_HOSTS = ["calendly.com", "cal.com"];
const SCHEDULING_PREFIXES = ["", "www.", "app."];
const SCHEDULING_ALLOWED = SCHEDULING_HOSTS.flatMap((host) => SCHEDULING_PREFIXES.map((prefix) => `${prefix}${host}`));

/** The scheduling URL when it is https on calendly.com or cal.com, else undefined. */
export function parseSchedulingUrl(raw: string | undefined): URL | undefined {
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return undefined;
  }
  return url.protocol === "https:" && SCHEDULING_ALLOWED.includes(url.hostname) ? url : undefined;
}

/** A MapLibre style URL: https, or a root-relative path on the site itself ("/map-style.json"). */
export function parseMapStyle(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    return new URL(raw).protocol === "https:" ? raw : undefined;
  } catch {
    return undefined;
  }
}

/** The https origin of a validated style URL; undefined for a same-origin path. */
export function mapStyleOrigin(style: string): string | undefined {
  return style.startsWith("/") ? undefined : new URL(style).origin;
}

/** An https origin ("https://host") from user input, or undefined. Rejects paths, wildcards and anything that is not just an origin. */
export function parseHttpsOrigin(raw: string): string | undefined {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && raw === url.origin ? url.origin : undefined;
  } catch {
    return undefined;
  }
}

/** The feed URL when it is http(s), else undefined. */
export function parseFeedUrl(raw: string | undefined): URL | undefined {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url : undefined;
  } catch {
    return undefined;
  }
}

export interface MapSettings {
  places: MapPlace[];
  /** Validated MapLibre style URL; undefined means the static SVG map only. */
  style: string | undefined;
  /** Extra https origins (tiles, glyphs, sprites) the interactive map may contact. */
  hosts: string[];
}

export function mapSettings(config: WithOptions): MapSettings {
  const options = config.moduleOptions?.map;
  return {
    places: options?.places ?? [],
    style: parseMapStyle(options?.style),
    hosts: (options?.hosts ?? []).flatMap((host) => parseHttpsOrigin(host) ?? []),
  };
}

export const schedulingUrl = (config: WithOptions): URL | undefined => parseSchedulingUrl(config.moduleOptions?.scheduling?.url);

/** Whether each slot has something to show: a module that is on but has no usable data renders no empty section. */
export const showTimeline = (config: WithFlags, profile: Pick<Profile, "work">): boolean => config.modules.timeline && (profile.work?.length ?? 0) > 0;
export const showMap = (config: WithFlags & WithOptions): boolean => config.modules.map && mapSettings(config).places.length > 0;
export const showScheduling = (config: WithFlags & WithOptions): boolean => config.modules.scheduling && schedulingUrl(config) !== undefined;
