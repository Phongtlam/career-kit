// Page-level data helpers shared by routes, so every route reads the same sources.
import { siteConfig } from "@/site.config";
import type { NavItem } from "@/theme/contract";
import { loadExternalPosts, type ExternalPost } from "../modules/feed-import/external";
import { getAllPosts } from "./posts";
import { getProfile, getResume } from "./profile";

export { siteConfig };
export { getAllPosts, getProfile, getResume };

/** Posts imported from the configured feed (empty unless the feedImport module is on and `pnpm feed:refresh` has run). */
export const getExternalPosts = (): ExternalPost[] => loadExternalPosts(siteConfig);

export const NAV: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Resume", href: "/resume" },
  { label: "Projects", href: "/projects" },
  { label: "Writing", href: "/writing" },
];

export const LATEST_POSTS_ON_HOME = 3;
