// Typed loaders for the generated, privacy-filtered data files. Nothing here reads the private profile.
import profileData from "../data/profile.public.json";
import resumeData from "../data/resume.public.json";

export interface Location {
  city?: string;
  region?: string;
  countryCode?: string;
}
export interface ProfileLink {
  network: string;
  username?: string;
  url: string;
}
export interface Basics {
  name: string;
  label?: string;
  image?: string;
  email?: string;
  url?: string;
  summary?: string;
  location?: Location;
  profiles?: ProfileLink[];
}
export interface WorkEntry {
  name: string;
  position: string;
  url?: string;
  startDate: string;
  endDate?: string;
  summary?: string;
  highlights?: string[];
}
export interface EducationEntry {
  institution: string;
  url?: string;
  area?: string;
  studyType?: string;
  startDate?: string;
  endDate?: string;
}
export interface SkillGroup {
  name: string;
  keywords?: string[];
}
export interface ProjectEntry {
  name: string;
  description?: string;
  url?: string;
  startDate?: string;
  endDate?: string;
  highlights?: string[];
}
export interface CertificateEntry {
  name: string;
  date?: string;
  issuer?: string;
  url?: string;
}
export interface ExternalWriting {
  title: string;
  url: string;
  date?: string;
  description?: string;
}

/** The profile as the site may show it (privacy surface "site"). */
export interface Profile {
  basics: Basics;
  work?: WorkEntry[];
  education?: EducationEntry[];
  skills?: SkillGroup[];
  projects?: ProjectEntry[];
  certificates?: CertificateEntry[];
  "x-careerkit"?: { version?: string; writing?: ExternalWriting[] };
}

/** Pure JSON Resume v1 (surface "resumeJson"): no x-careerkit. */
export interface JsonResume extends Omit<Profile, "x-careerkit"> {
  meta?: { canonical?: string; version?: string; lastModified?: string };
}

export const getProfile = (): Profile => profileData as Profile;
export const getResume = (): JsonResume => resumeData as JsonResume;

const PRESENT = "Present";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2022-03" becomes "Mar 2022"; "2022" stays "2022". */
export function formatMonth(value: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(value);
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  return m && month ? `${month} ${m[1]}` : value;
}

/** "Mar 2022 – Present". */
export function formatRange(start: string | undefined, end: string | undefined): string {
  if (!start) return end ? formatMonth(end) : "";
  return `${formatMonth(start)} – ${end ? formatMonth(end) : PRESENT}`;
}

/** The work entries with no end date (the current role comes first). */
export const currentWork = (profile: Pick<Profile, "work">): WorkEntry[] => (profile.work ?? []).filter((w) => !w.endDate);
export const pastWork = (profile: Pick<Profile, "work">): WorkEntry[] => (profile.work ?? []).filter((w) => w.endDate);

export const locationLine = (location: Location | undefined): string =>
  [location?.city, location?.region, location?.countryCode].filter(Boolean).join(", ");

/** "BSc in Maths", or "" when the entry has neither a degree type nor a field (views then show the institution alone, without a leading comma). */
export const degreeLabel = (entry: Pick<EducationEntry, "studyType" | "area">): string => [entry.studyType, entry.area].filter(Boolean).join(" in ");
