const MAX_BADGES = 6;

const HONORIFICS = new Set(["dr", "mr", "mrs", "ms", "mx", "prof", "sir", "dame"]);

/** The first word of a full name, skipping honorifics (Dr, Prof, Sir...); a one-word name is returned as is. */
export function firstName(name: string): string {
  const words = name.trim().split(/\s+/);
  const word = words.find((w, i) => i === words.length - 1 || !HONORIFICS.has(w.replace(/\.$/, "").toLowerCase()));
  return word ?? name;
}

/** Skill keywords across every group, without duplicates, capped for the hero's sticker row. */
export function topSkills(groups: { keywords?: string[] }[]): string[] {
  const all = groups.flatMap((group) => group.keywords ?? []);
  return [...new Set(all)].slice(0, MAX_BADGES);
}
