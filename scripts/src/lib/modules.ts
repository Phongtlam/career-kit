// Validation and normalisation of the optional site modules (x-careerkit.site.modules) for site.config.ts.
// The rules live once, in templates/site-core/modules/options.ts (esbuild bundles it into dist); the site re-checks the same
// functions at build and run time. This file only re-exports them and turns a rejection into a UsageError with a message.
import { UsageError } from "./cli";
import {
  MODULE_NAMES,
  SCHEDULING_HOSTS,
  parseFeedUrl,
  parseHttpsOrigin,
  parseMapStyle,
  parseSchedulingUrl,
  type ModuleName,
  type ModuleOptions,
  type ModuleSettings,
} from "../../../templates/site-core/modules/options";

export { MODULE_NAMES, SCHEDULING_HOSTS, parseFeedUrl, parseHttpsOrigin, parseMapStyle, parseSchedulingUrl, type ModuleName, type ModuleOptions, type ModuleSettings };

function checkScheduling(url: string): void {
  if (!parseSchedulingUrl(url)) throw new UsageError(`modules.scheduling.url must be an https link on ${SCHEDULING_HOSTS.join(" or ")}, got "${url}"`);
}

function checkFeed(url: string): void {
  if (!parseFeedUrl(url)) throw new UsageError(`modules.feedImport.url must be an http(s) feed URL, got "${url}"`);
}

function checkMapStyle(style: string): void {
  if (!parseMapStyle(style)) throw new UsageError(`modules.map.style must be an https URL or a path on the site, got "${style}"`);
}

function checkMapHosts(hosts: string[]): void {
  for (const host of hosts) {
    if (!parseHttpsOrigin(host)) throw new UsageError(`modules.map.hosts entries must be https origins like https://tiles.example.org, got "${host}"`);
  }
}

const isObject = <T>(value: boolean | T | undefined): value is T => typeof value === "object" && value !== null;

/** The options of the enabled modules, validated; undefined when no module has any. Throws UsageError for a bad URL. */
export function moduleOptions(modules: ModuleSettings | undefined): ModuleOptions | undefined {
  const options: ModuleOptions = {};
  const map = modules?.map;
  if (isObject(map)) {
    if (map.style !== undefined) checkMapStyle(map.style);
    if (map.hosts !== undefined) checkMapHosts(map.hosts);
    options.map = { ...(map.places ? { places: map.places } : {}), ...(map.style ? { style: map.style } : {}), ...(map.hosts?.length ? { hosts: map.hosts } : {}) };
  }
  const feed = modules?.feedImport;
  if (isObject(feed) && feed.url) {
    checkFeed(feed.url);
    options.feedImport = { url: feed.url };
  }
  const scheduling = modules?.scheduling;
  if (isObject(scheduling) && scheduling.url) {
    checkScheduling(scheduling.url);
    options.scheduling = { url: scheduling.url };
  }
  return Object.keys(options).length ? options : undefined;
}
