# Contributing a theme

A theme owns layout, typography, colour and motion. `templates/site-core` owns routing, metadata, JSON-LD, feeds and every machine-readable surface, so a theme can change how a site looks but never what it says to search engines and agents. Start from `templates/site-themes/fallback/` (unstyled, semantic, accessible) and look at `professional/` for a finished example.

## Folder layout

```
templates/site-themes/<name>/
  theme.json        manifest (required)
  index.tsx         exports the theme object
  Layout.tsx Hero.tsx Experience.tsx Projects.tsx WritingList.tsx
  PostLayout.tsx ResumeView.tsx Contact.tsx NotFound.tsx Heading.tsx
  theme.css         styles (any file names are fine)
  preview.png       1280x800 screenshot of "/" (committed)
```

The folder name equals the theme name. If you add it as a workspace package, give it a `package.json` like the existing themes.

## The contract

The types live in `templates/site-core/theme/contract.ts`; read the comment at its top. A theme's `index.tsx` exports `const theme: Theme` with all of:

| Export | Purpose |
|---|---|
| `Layout`, `Hero`, `Experience`, `Projects`, `WritingList`, `PostLayout`, `ResumeView`, `Contact`, `NotFound` | The page components. |
| `SectionHeading` | The heading that opens a section. Core renders it for the optional modules (`timeline`, `map`, `scheduling`). Defined in `Heading.tsx`. |
| `sectionClassName` | Class name of the `<section>` core wraps around each module, so modules get your section spacing. |

Rules:

- `Layout` renders a skip link to `#main`, a banner, `<main id="main">` around the children and a contentinfo footer.
- Exactly one `h1` per page: `Hero` on the home page, or the component rendered with `headingLevel` 1 on its own page. Use `headingLevel` and `SectionHeading level` as the contract describes.
- Components render content only. They never emit `<html>`, `<head>`, metadata or JSON-LD.
- **No I/O.** No `node:fs`, `node:path`, `process.cwd` or `fetch(` in any theme file. Core computes what a theme needs (for example `hasResumePdf`) and passes it as props. `scripts/test/theme-contract.test.ts` greps for this.
- **Derivation rule: no new facts.** A theme-local derivation (a greeting, KPI tiles, outcome badges) may re-arrange or count data that is in the profile and must never introduce a fact, number or claim it does not contain. Every derivation needs a test that each produced value appears in the source profile text (see `scripts/test/product-theme.test.ts`).
- Share code through `templates/site-core/components/theme-kit/` (below). Do not keep a per-theme copy of `Nav`, `ThemeToggle`, `metrics`, `files` or a module wrapper such as `Timeline.tsx`; the contract test fails if the file exists.
- No runtime requests to third-party hosts (no web fonts from a CDN); the site's Content-Security-Policy is `default-src 'self'`.
- Respect `prefers-reduced-motion`, support light and dark (`prefers-color-scheme`), and keep contrast at WCAG AA.

### theme-kit helpers

`templates/site-core/components/theme-kit/`: `splitMetrics` (splits text into number and plain parts so a theme can highlight metrics), `RESUME_PDF_HREF` (link target when `hasResumePdf` is true), the headless `ThemeToggle` and `Nav` (you pass the `className`), and `ModuleSection` (used by core). Prefer extending theme-kit over copying code into a theme.

## theme.json

| Field | Required | Rule |
|---|---|---|
| `name` | yes | Equals the folder name. |
| `description` | yes | Non-empty string. Shown in the theme picker. |
| `supportedModules` | yes | Array of unique names from `templates/site-core/modules/options.ts` (`timeline`, `map`, `feedImport`, `scheduling`). Core renders every module through `SectionHeading` and `sectionClassName`, so list the ones you have styled and checked. |
| `title` | no | Non-empty string. |
| `bestFor` | no | Array of role or audience strings; the `website` skill matches these against the user's target roles. |
| `preview` | no, but expected | Path of an existing file in the theme folder, normally `preview.png`. |

`node dev/check-themes.mjs` (part of `pnpm check`) and `themeManifestProblems` in `scripts/src/lib/theme-manifest.ts` validate this and report one problem per line.

## Gates a new theme must pass

Run with an installed Chrome: `E2E_CHANNEL=chrome` (no browser download needed). Run `pnpm install` and `pnpm build:scripts` first.

1. `pnpm check`: manifest validation (`dev/check-themes.mjs`), the version bump, the personal-data scan and the other repository checks.
2. `pnpm test`: includes `scripts/test/theme-contract.test.ts` (valid `theme.json`, `SectionHeading` and `sectionClassName` exported, no I/O, no duplicated helpers) and any derivation tests you add.
3. `pnpm test:themes` (or `pnpm test:themes <name>` while developing; the all-themes run also does invariance):
   - scaffolds Jane Doe with your theme, builds it and runs the site-core e2e suite: axe finds no WCAG A/AA violations on every route in **light and dark** (`a11y.spec.ts`, `a11y-dark.spec.ts`), SEO, structured data, agent files and CSP specs;
   - runs Lighthouse on `/` (mobile): **performance 0.9 or higher; accessibility, SEO and best practices 1** (`lighthouserc.json`);
   - runs the **invariance** test: `llms.txt`, `llms-full.txt`, `resume.json`, `robots.txt`, `sitemap.xml`, `rss.xml`, the markdown twins, JSON-LD and page metadata must be **byte-identical** to every other theme's output.
4. `pnpm test:modules`: with all modules on, your theme passes axe in both schemes and Lighthouse.
5. `pnpm test:privacy`: the leak test, which also builds with network access watched.
6. `pnpm theme:preview <name>`: regenerates `preview.png` from the fictional sample. Commit only fictional data (Jane Doe, `example.com`); keep the image small (roughly 100 KB).

### Visual originality

Reviewers check by eye that a new theme is its own design: not a recolour of an existing theme, and not a copy of any real person's site, copy or assets. Describe in the pull request what makes the layout, type and motion distinct, and attach the preview. This gate is a human judgement; no script enforces it.

## Checklist

- [ ] All components and the two extra exports implemented, one `h1` per page
- [ ] `theme.json` valid, `preview.png` committed
- [ ] No I/O, no new facts, derivation tests added
- [ ] `pnpm check`, `pnpm test`, `pnpm test:themes`, `pnpm test:modules`, `pnpm test:privacy` green
- [ ] Plugin version bumped and the themes table in `README.md` updated
