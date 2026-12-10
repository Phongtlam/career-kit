// The shape of a theme's theme.json. Dependency-free (no "@/" imports) so scripts/ can import the type; theme/contract.ts re-exports it.
import type { ModuleName } from "../modules/options";

export interface ThemeManifest {
  /** Equals the theme's folder name in templates/site-themes. */
  name: string;
  /** Human-readable name shown in the theme picker. */
  title?: string;
  description: string;
  /** Roles or audiences the theme suits, used to recommend a theme. */
  bestFor?: string[];
  /** Path of a preview image relative to the theme folder. */
  preview?: string;
  /** The optional modules whose sections the theme styles (SectionHeading and sectionClassName are enough for all of them). */
  supportedModules: ModuleName[];
}
