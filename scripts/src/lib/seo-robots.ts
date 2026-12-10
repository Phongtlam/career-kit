// robots.txt parsing for seo-audit: groups of user agents with their rules, and the Sitemap lines.
export interface RobotsGroup {
  agents: string[];
  rules: { type: "allow" | "disallow"; path: string }[];
}
export interface Robots {
  groups: RobotsGroup[];
  sitemaps: string[];
}

export function parseRobots(text: string): Robots {
  const robots: Robots = { groups: [], sitemaps: [] };
  let group: RobotsGroup | undefined;
  let collectingAgents = false;
  for (const raw of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const match = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/.exec(raw.replace(/#.*$/, ""));
    if (!match) continue;
    const field = match[1]!.toLowerCase();
    const value = match[2]!;
    if (field === "sitemap") robots.sitemaps.push(value);
    else if (field === "user-agent") {
      if (!group || !collectingAgents) robots.groups.push((group = { agents: [], rules: [] }));
      group.agents.push(value.toLowerCase());
      collectingAgents = true;
    } else if (group && (field === "allow" || field === "disallow")) {
      group.rules.push({ type: field, path: value });
      collectingAgents = false;
    }
  }
  return robots;
}


const ALL = new Set(["/", "/*"]);

/** `Disallow: /` or `/*` without an `Allow: /` in the same group: the group shuts the whole site. */
export function blocksEverything(group: RobotsGroup): boolean {
  return group.rules.some((r) => r.type === "disallow" && ALL.has(r.path)) && !group.rules.some((r) => r.type === "allow" && ALL.has(r.path));
}

/** `Allow: /` or `/*`, or an empty `Disallow:` (which disallows nothing). */
export function allowsEverything(group: RobotsGroup): boolean {
  return group.rules.some((r) => (r.type === "allow" && ALL.has(r.path)) || (r.type === "disallow" && r.path === ""));
}
