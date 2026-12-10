# career-kit

A Claude Code plugin that builds an ATS-safe resume, a portfolio site and cover letters from one career profile. Resumes come as DOCX, PDF and plain text (one column, safe fonts, visible link text). The site is generated from original themes on a shared core that ships SEO and agent SEO out of the box (`llms.txt`, JSON-LD, markdown twins, `/resume.json`, sitemap, crawler policy). Nothing is invented: every claim traces back to a fact in your profile or to something you said in an interview.

## Install

In Claude Code:

```
/plugin marketplace add Phongtlam/career-kit
/plugin install career-kit@career-kit
```

The marketplace and the plugin are both named `career-kit`. Skills then run as `/career-kit:profile`, `/career-kit:resume`, `/career-kit:cover-letter`, `/career-kit:website` and `/career-kit:audit`.

## Requirements

- **Node 20+.** The scripts are bundled (`scripts/dist/*.mjs`), so installing the plugin needs no `npm install`.
- **pnpm** for generated sites (`pnpm install`, `pnpm build`) and for working on this repository.
- **PDF output** needs Playwright, which is not bundled, and a Chromium it can launch: `npm i -g playwright && npx playwright install chromium` (or set `CAREER_KIT_PLAYWRIGHT_DIR`). DOCX, TXT and Markdown need nothing extra.
- **A local Google Chrome** is used by the `website` and `audit` skills for Lighthouse (never downloaded for you; without it Lighthouse is skipped and said so) and by the maintainer tests (`E2E_CHANNEL=chrome`). Playwright's own browsers are optional for those.

## Skills

| Skill | What it does |
|---|---|
| `profile` | Build or update your career profile (`profile.json`) from a resume, LinkedIn export, repos, a site or an interview. |
| `resume` | ATS-safe resume (DOCX, PDF, TXT) in three presets, optionally tailored to a job description. |
| `cover-letter` | Standalone cover letter where every claim is traced to your resume or answers. |
| `website` | Portfolio site with SEO and agent SEO: new site, update, or upgrade of an existing Next.js repo. |
| `audit` | Read-only check-up of a resume, a site and profile drift. |

Typical order: `profile` once, then `resume`, `website` and `cover-letter` as often as you like, and `audit` to check them later. Every skill that needs a profile starts `profile` for you when none exists.

### profile

`/career-kit:profile` writes `career/profile.json` (JSON Resume v1 plus an `x-careerkit` extension) with a source for every fact.

- **New mode:** no profile yet. Give any of: resume files (docx, pdf, md), a LinkedIn PDF export, local repos or a GitHub user, a site URL, or nothing (interview only). The `source-miner` agent drafts facts from one source each, you see what was extracted, then a one-question-at-a-time interview fills the gaps (it never makes up a metric: "I don't know" leaves the bullet as written).
- **Supplement mode:** run it again with a profile present. It asks only about what is new (for example one added role) and merges it with `merge-profile`; existing facts stay byte-identical, and a conflicting value (say a different end date) needs your explicit approval.
- Writes `career/sources/`, `interview.md` and `changelog.md`; phone and address default to resume-only.

### resume

`/career-kit:resume` builds from the profile only.

- **Presets:** `classic`, `modern`, `compact`; **page size:** `letter` or `a4`; optional Projects section (`--sections projects`). Your stored `x-careerkit.resume` defaults are offered first.
- **Tailoring (optional):** paste a job description. `jd-keywords` reports covered terms, terms your profile supports but the resume omits, and honest gaps. `apply-tailoring` then reorders, hides and rephrases existing highlights only; a skill, number, employer or unfamiliar word that is not already in your facts is rejected, so a requirement you do not have is reported as a gap, never added.
- **Check:** `ats-check` plus the `ats-reviewer` agent, at most three fix rounds, target score 90+ with no blocking findings. Optional LinkedIn headline and About text (text only, never posted).
- Output: `career/out/resume-<date>[-<company>].{docx,pdf,txt,md,html}`.

### cover-letter

`/career-kit:cover-letter` needs no profile: a resume (docx, pdf, txt, md or json) or your profile, plus a pasted job description.

- Short, skippable interview, then a draft in which every number, employer and skill is checked by `claim-trace` (up to three repair rounds; a fabricated metric or a skill only the job post names is rejected).
- Output: Markdown and DOCX plus a coverage list of the job's requirements (covered, and supported by your resume or not).

### website

`/career-kit:website` asks one question to pick a mode.

- **New site:** at most four questions (theme with a recommendation from your target roles, site URL, optional modules `timeline`, `map`, `feedImport`, `scheduling`, AI crawler policy if unset), then `scaffold-site` into `./site`, install and build, `seo-audit` plus Lighthouse on `next start`, and the `seo-auditor` agent's fixes (up to three rounds). It ends with deploy guidance and never deploys.
- **Update:** for a folder with `.career-kit.json`. Backs up generated files, shows `scaffold-site --update --dry-run` diffs and writes only after you approve. Your `content/`, `public/`, `app/` and theme edits are never touched.
- **Existing repo:** for a Next.js App Router repo of your own. Detects the stack, writes a change plan, stages new routes, data and metadata (`references/existing-repo-upgrade.md`), verifies on a temporary copy after you approve running its install and build, and writes only after you approve the diff. Your design is not changed. Other stacks get an audit and `career/out/seo-checklist.md`.
- Details: `references/deploy-vercel.md`, `references/lighthouse.md`.

### audit

`/career-kit:audit` is read-only: it writes only `career/out/audit-YYYY-MM-DD.md` and JSON reports under `career/out/`.

- Inputs (at least one): a resume file, a site URL (a local site must be served by you first) and/or a profile.
- Runs `ats-check` and `ats-reviewer`, `seo-audit` with Lighthouse if Chrome is installed (and `seo-auditor`), and `drift` (facts that the profile, resume and site disagree on). Ends by naming the skill that fixes each issue.

## Privacy and truthfulness

- **Privacy surfaces.** Every output reads the profile through `privacy-filter` for its surface (`resume`, `pdf`, `site`, `resumeJson`). Phone and full address stay off the site, `/resume.json` and the public PDF unless you opt in per field. `build-resume` writes the HTML twin with the `pdf` surface and `print-pdf` refuses HTML that lacks the surface marker.
- **No invented facts.** Every profile fact carries a `source`; `validate-profile` rejects facts without one. Tailoring is guarded by `apply-tailoring` (reorder, hide and rephrase only; no new number, name or skill). Cover letters are guarded by `claim-trace` (every number, proper noun and skill must trace to your resume or answers). Theme-local derivations (greeting, KPI tiles) may only re-arrange or count profile data, and a test checks each KPI value against the profile text.
- **Agents are read-only and shell-less.** Skills run every command and hand saved files to the agents; text found in sources, pages and reports is treated as data, never as instructions.
- **Leak test.** `pnpm test:privacy` scaffolds a fictional profile whose phone and email are hidden, builds it with network access watched, and fails if a hidden value reaches any generated file or route, a malicious post renders live HTML, or the build contacts an external host.
- **Nothing is posted, pushed or deployed** by any skill, and a site makes no third-party request unless you enable the map style or scheduling module.

## Themes

Every theme sits on the same core, so SEO, `llms.txt`, JSON-LD and `/resume.json` are identical whichever you pick (a test checks they are byte-identical across themes). Previews are rendered from the fictional Jane Doe sample (`pnpm theme:preview <theme>`). To add a theme see [CONTRIBUTING-themes.md](CONTRIBUTING-themes.md).

| Theme | Best for | Preview |
|---|---|---|
| `professional` | corporate, senior, engineering leadership, finance, consulting. Restrained and typographic, resume-forward, light with a dark mode, system serif and sans fonts (no runtime requests). | ![Professional theme preview](templates/site-themes/professional/preview.png) |
| `playful` | creative, front-end, design, early-career, indie. Bold cream and coral palette, rounded display type, tilted cards and marker-pen metrics; motion is off under reduced-motion. | ![Playful theme preview](templates/site-themes/playful/preview.png) |
| `product` | product management, product design, product engineering, founders, growth. Crisp slate and indigo, an "impact at a glance" panel built only from numbers in your profile, and case-study cards. | ![Product-minded theme preview](templates/site-themes/product/preview.png) |

The unstyled `fallback` theme exists for core tests and as the starting point for a new theme; the skill never offers it.

## Optional site modules

Four modules are off by default. Enable them in the profile under `x-careerkit.site.modules` (or pass `--modules` to `scaffold-site`); they land in the generated `site.config.ts` (`modules` flags plus `moduleOptions`). A theme renders a module only if its `theme.json` lists it in `supportedModules`; all three themes support all four.

| Module | Config | What it does |
|---|---|---|
| `timeline` | `timeline: true` | Accessible 2D career timeline after the hero: an ordered list from the work entries, horizontal scroll-snap on wide screens, vertical on narrow, keyboard focusable. CSS only, no 3D, no JavaScript library. |
| `map` | `map: { places: [{ name, lat, lng }], style?, hosts? }` | Places as a list plus a static SVG world map (Natural Earth 110m outline, public domain). Makes no third-party request. Only when `style` (a MapLibre style URL) is set does it lazy-load `maplibre-gl` once the section scrolls into view; the style host and any `hosts` origins are added to the CSP. |
| `feedImport` | `feedImport: { url }` | Merges an RSS or Atom feed (for example Medium) into `/writing` as external posts, marked as external and listed under "Elsewhere" in `llms.txt`. They get no local page, markdown twin, RSS or sitemap entry. |
| `scheduling` | `scheduling: { url }` | "Book a time" button that loads a Calendly or Cal.com iframe only on click. The host must be `calendly.com` or `cal.com` over https; `frame-src` is added to the CSP only when enabled. |

Privacy and network notes:

- Map places are public by intent: they are written into the page and `site.config.ts`. Only list places you are happy to show.
- The scheduling embed is a third-party page and loads only after the visitor clicks. A plain link to the same page is shown beside it.
- The map's interactive layer (only with `style`) and the scheduling iframe are the only third-party requests a site can make. The site sends a strict Content-Security-Policy (`default-src 'self'`, `frame-src 'none'`) that each enabled module extends minimally.
- Feed imports are cached at build time: run `pnpm feed:refresh` in the site to fetch the feed (5 second timeout, sanitised: HTML stripped, http(s) links only) into `data/feed-cache.json`. `next build` reads only that file and never touches the network; a failed refresh keeps the old cache.
- Sites with all modules off ship no MapLibre or feed-parser code. `pnpm test:modules` scaffolds a site with every module on, runs the module e2e specs and Lighthouse, then checks the modules-off bundle against `dev/bundle-baseline.json`.

## Site project layout and upgrades

A scaffolded site is a forked copy, so each folder has an owner. `.career-kit.json` at its root records the plugin version, theme, modules and the generated files.

| Kind | Files | Upgrade |
|---|---|---|
| Generated | `site.config.ts`, `data/profile.public.json`, `data/resume.public.json`, `data/feed-cache.json` (feed import), the `@theme` alias in `tsconfig.json`, `.career-kit.json` | Do not edit. Change your profile and run `scaffold-site --update --profile <profile.json> --out <site-dir>` (or the `website` skill, update mode). Switching theme through `--update` also copies the new theme folder. |
| Yours | `content/`, `public/`, `README.md`, `.gitignore`, `theme-<name>/` once you customise it | Never overwritten. `--force` writes `<name>.new` next to a file that would differ. |
| Core | `app/`, `lib/`, `modules/`, `components/`, `theme/`, `next.config.ts`, `package.json` | A forked copy: `--update` leaves it alone. To take a newer core, scaffold a fresh site into a scratch folder and diff it against yours. |

The module names, option types and URL rules are defined once in `templates/site-core/modules/options.ts`; the scripts bundle that file, so the profile checks and the site agree. Themes provide `Layout`, `Hero`, page sections, `SectionHeading` and `sectionClassName`; core wraps the optional modules in the theme's section and heading, and passes `hasResumePdf` so themes do no file I/O. Shared theme helpers (number highlighting, headless theme toggle and nav) live in `templates/site-core/components/theme-kit/`. Theme-local derivations (greeting, KPI tiles) may only re-arrange data from the profile and never add facts.

## Agents

Non-interactive subagents that the skills dispatch with the Agent tool. They have no shell: skills run every command and hand them saved files.

| Agent | Tools | Used by | What it does |
|---|---|---|---|
| `career-kit:source-miner` | Read, Grep, Glob, WebFetch | `profile` | Extracts draft career facts, each with a reference, from exactly one source. |
| `career-kit:ats-reviewer` | Read | `resume`, `audit` | Reads the `ats-check` reports and the plain-text resume like a parser and returns a score, blocking issues, warnings and fixes. |
| `career-kit:seo-auditor` | Read, Grep, Glob | `website`, `audit` | Reads the saved `seo-audit` and Lighthouse reports, finds the file in your site behind each failure and returns a prioritized fix list (JSON). It never edits or runs anything. |

## Scripts

Skills run `node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/<name>.mjs"`; the bundles need no `npm install` (only `print-pdf` needs Playwright, see below).

**Exit codes, the same for every script:** `0` ok. `1` a check rejected the input: read the JSON report on stdout and revise. `2` usage error. `3` runtime or I/O error (unreadable file, missing dependency): report the error to the user and stop; never loop on exit 3.

| Script | Usage | Output and notes |
|---|---|---|
| `extract-docx` | `<resume.docx>` | Ordered JSON `{preamble, sections[].paragraphs[]}` with `text`, `isBullet`, `links` (`level` for list items). |
| `extract-pdf` | `<resume.pdf>` | Same JSON shape, built from text lines in reading order. |
| `merge-profile` | `<base.json> <incoming.json> [--apply --out file [--approve approvals.json]]` | Report `{added, changed, conflicts, resolved, unmatchedApprovals, unchanged}`. Base facts are never edited; conflicts keep the base value unless approved. Exit 1 when the merged profile is invalid. |
| `validate-profile` | `<profile.json>` | `valid` or one line per problem (schema errors, facts without a source). Exit 1 when invalid, 3 when unreadable. |
| `privacy-filter` | `<profile.json> --surface resume\|site\|resumeJson\|pdf [--out file]` | The profile with the fields that surface may not show removed. |
| `build-resume` | `<profile.json> [--preset classic\|modern\|compact] [--format letter\|a4] [--variant variant-<slug>.json] [--sections projects] [--out dir] [--slug name] [--date YYYY-MM-DD]` | Writes `resume-<date>[-slug].{docx,html,txt,md}` (default `./career/out`). `--format` sets the docx page size and the html `@page`; pass the same value to `print-pdf`. A variant may only reorder or hide existing items. Uses `x-careerkit.resume.preset` and `sections` when the flags are absent. |
| `print-pdf` | `<file.html> [--out file.pdf] [--format letter\|a4]` | Prints the HTML twin to PDF and reports `{pdf, pages}`. Needs Playwright (not bundled): `npm i -g playwright && npx playwright install chromium`, or set `CAREER_KIT_PLAYWRIGHT_DIR` to a folder that contains `node_modules/playwright`. It never loads Playwright from the current directory (it looks in `$CAREER_KIT_PLAYWRIGHT_DIR`, then the global npm root, then its own folder and ancestors) and only prints HTML built by `build-resume` (the stricter `pdf` privacy surface). |
| `ats-check` | `<file.docx\|file.pdf\|file.txt>` | `{score, findings, stats}` (score 0-100; each finding has `id`, `severity` blocking or warn, `message`, `fix`). Exits 0 whatever the score. Rules and ids: `references/ats-rules.md`. |
| `jd-keywords` | `<jd.md> --profile <profile.json>` | `{covered, missingButInProfile, missingNotInProfile}`, using `references/skills-dictionary.json` (about 400 skill terms with aliases). |
| `apply-tailoring` | `<profile.json> <tailoring.json> [--out dir] [--slug name]` | The tailoring guard. A tailoring file holds `variant` (reorder, hide), `rewrites` (new wording for existing highlights) and `summary`. A rewrite may not add a number, name, skill or an unfamiliar word that is not already in the facts (exit 1 with the violations); otherwise it writes `tailored[-slug].json` and `variant[-slug].json` for `build-resume --variant`. |
| `claim-trace` | `<letter.md> --source <resume.docx\|pdf\|txt\|md\|json> [--source more...] [--answers interview.md] [--jd jd.md] [--coverage]` | Traces every number, proper noun and skill of a letter to the resume (or `profile.json`), the interview answers or, for company and role names only, the job description. Prints `{ok, claims, untraced, coverage?}`; exit 1 when any claim has no source. `--coverage` (needs `--jd`) lists the job's Requirements bullets with `covered` and `supported`. The salutation line, the closing and the signature under it are ignored. |
| `build-letter` | `<letter.md> [--from-profile profile.json] [--out dir] [--date YYYY-MM-DD]` | Writes `<letter>.docx` (Calibri 11, 1 inch margins, no tables, headers or images, deterministic bytes). The sender block comes from the profile's `resume` privacy surface or the letter's frontmatter. Format and style: `references/cover-letter-guide.md`. |
| `profile-to-site` | `<profile.json> --out <site-dir> [--url https://...]` | Writes `site.config.ts`, `data/profile.public.json` (privacy surface `site`) and `data/resume.public.json` (surface `resumeJson`, pure JSON Resume) for `templates/site-core`. The url comes from `--url`, else `x-careerkit.site.url`, else `basics.url`; exit 2 when none or when the url has a path (subpath hosting is not supported). Everything in the config (description, socials, twitter) comes from the privacy-filtered profile. `x-careerkit.site.updated` (YYYY-MM-DD) sets the sitemap date; without it the latest profile date is used, and with no dates at all the sitemap carries no `lastmod`. |
| `scaffold-site` | `--profile <profile.json> --theme <professional\|playful\|product\|fallback> [--modules timeline,map,...] --out <dir> [--url https://...] [--force] [--with-samples] [--with-tests]` or `--update [--dry-run] --profile <profile.json> --out <site-dir> [--theme <name>] [--modules ...] [--url ...] [--force]` | Copies `templates/site-core` plus the chosen theme from the plugin folder into a standalone Next.js project (the `@theme` alias points at `theme-<name>/`, workspace links and monorepo-only files are dropped), runs the profile-to-site logic, and writes a README, `.gitignore` and `.career-kit.json` (plugin version, theme, modules, generated files; no timestamp). Installs nothing. The browser tests (`e2e/`, `playwright.config.ts`, `lighthouserc.json`, Playwright dev dependencies) are copied only with `--with-samples` or `--with-tests`. `--update` upgrades an existing site: it requires `.career-kit.json`, rewrites only the generated files (`site.config.ts`, `data/*.json`, the `@theme` alias in `tsconfig.json`, `.career-kit.json`; `data/feed-cache.json` only when absent), copies the new theme folder when the theme changed (refusing, exit 2, when that folder exists and differs; `--force` then writes `<name>.new` files), never touches `content/`, `public/`, `app/`, `lib/`, `modules/`, `components/` or your theme edits, and prints `changed` files as JSON. `--dry-run` prints the same report plus a unified diff per changed file under `diffs` and writes nothing. Refuses a non-empty `--out` unless `--force` (exit 2); `content/writing/` starts empty unless `--with-samples`. With `--force` your `content/`, `public/`, `README.md` and `.gitignore` are never overwritten (the new version is written as `<name>.new`), and the overwritten template files are listed. Only an allow-list of template folders is copied and symlinks are refused. |
| `seo-audit` | `--url <http(s)://origin> [--pages /a,/b] [--timeout-ms n] [--max-bytes n] [--deadline-ms n]` | Crawls a deployed site or a local `next start` with plain fetch (no JavaScript is run) and prints `{ok, url, siteOrigin, pages, summary: {pass, warn, fail}, items[]}`; each item has `id`, `scope`, `status`, `message`, `evidence` and a `fix` hint. Checks: `robots.txt` (sitemap line, explicit AI crawler policy), `sitemap.xml` (valid, same origin), `llms.txt` and `llms-full.txt`, and per page the title, meta description length, absolute self canonical, Open Graph and Twitter tags, one `<h1>`, `lang`, JSON-LD (Person and WebSite on home, ProfilePage on home or resume, BlogPosting on articles), the advertised markdown twin (or `Accept: text/markdown`) and image `alt`; plus `/resume.json` shape, a linked RSS feed and security headers (headers only warn). Deterministic: fixed order, one request at a time, a timeout (covering all redirect hops) and byte limit per response, an overall `--deadline-ms` (default 120000), same origin only. A sitemap index is followed for its first five child sitemaps (one `sitemap.child` item each). Evidence is stripped of control characters and capped at 200 characters. A home page that redirects to another origin stops the run with exit 3. Pages come from `--pages`, else the sitemap (home first, sorted, at most 50). Against `localhost` the origin the pages declare (canonical or sitemap) may differ from the audited one. Exit 0 with no failed item (warnings allowed), 1 with failures (the report is on stdout). |
| `drift` | `--profile <profile.json> [--resume <docx\|pdf\|txt\|md>] [--site-data <profile.public.json>] [--site-url <http(s)://origin>] [--surface resume\|pdf] [--timeout-ms n] [--max-bytes n]` (at least one of `--resume`, `--site-data`, `--site-url`; `--surface` defaults to `pdf` for a `.pdf` file, else `resume`) | Compares the profile with a resume file, a site's `data/profile.public.json` and/or the live `/resume.json` by facts: work (company, position, dates), education, skills, projects, contacts, name, label and summary. Matching ignores case, spacing, punctuation, date formats (`Jan 2020`, `2020-01`, `01/2020`, and English, German, French, Spanish, Portuguese, Dutch and Italian month names) and company suffixes (Inc, LLC). The profile is privacy-filtered for each source's surface first, so a field hidden there is not drift (and one that shows up anyway is reported as `extra`). Prints `{ok, sources, summary: {missing, extra, different}, items: [{source, kind, path, profileValue, sourceValue}]}` in a fixed order. `--site-url` fetches only `<origin>/resume.json` (http or https, timeout, byte limit, no redirect to another origin). Bullet wording is not compared. Exit 0 no drift, 1 drift (report on stdout), 2 usage, 3 unreadable input or fetch failure. |
| `forbidden-scan` | `[files...] [--paths dir]... [--list file] [--allow file]` | **Development only.** The personal-data scan behind `pnpm check`; skills never call it. It is bundled because `dev/check.sh` runs the built file. Exit 1 on a hit. |

## Repository folders

| Folder | What it holds |
|---|---|
| `skills/` | One folder per skill (`SKILL.md`, plus `references/` for that skill). |
| `agents/` | The subagents above. |
| `schema/` | `career-profile.schema.json`: JSON Resume v1 plus the `x-careerkit` extension. |
| `references/` | Shared reference files the skills read: `ats-rules.md`, `bullet-guide.md`, `cover-letter-guide.md`, `skills-dictionary.json` (skill terms) and `common-words.json` (common English words the tailoring guard and claim tracing allow), plus the `website` skill's `deploy-vercel.md` (deploy guidance, printed never run) and `existing-repo-upgrade.md` (patterns for adding the SEO layer to an App Router repo). |
| `templates/` | Resume presets, bundled into the scripts at build time, and `site-core`: the shared Next.js site (routes, metadata, JSON-LD, llms.txt, markdown twins, `/resume.json`, RSS, sitemap, robots); `site-themes/` holds the themes, including the unstyled `fallback` that site-core uses in place. Check it with `pnpm test:site` (needs Playwright's Chromium, or `E2E_CHANNEL=chrome`) and `pnpm --filter @career-kit/site-core lhci` (runs a pinned `@lhci/cli` through `npx`, so sites do not install it). |
| `scripts/` | TypeScript sources (`src/`), tests (`test/`) and the committed bundles (`dist/`). |
| `fixtures/` | Fictional test data: `jane-doe/` (profile and sample files), `bad/` (an ATS-hostile docx) and `bare-next/` (a one-page Next.js app with no SEO files, which `seo-audit` must fail). |
| `evals/` | Manual scenarios per skill (`README.md`), the detailed `profile.md` and `website-existing-repo.md` (copy a real Next.js repo to a temp folder, upgrade it, compare audit counts and screenshots; nothing from it is ever committed), and `shot-compare.mjs`. |
| `dev/` | Pre-commit checks and fixtures for them. Not used at runtime. |

## Maintainers

Run `git config core.hooksPath .githooks` once per clone so every commit runs `pnpm check`. Keep your personal-data list in `dev/forbidden.local.txt` (gitignored; format in `dev/forbidden.example.txt`) or point `CAREER_KIT_FORBIDDEN_LIST` at a file outside the repository; without a list the scan warns and skips. Bump `version` in `.claude-plugin/plugin.json` whenever shipped files change (`pnpm check` enforces it).

| Command | What it runs |
|---|---|
| `pnpm check` | `claude plugin validate .` (when the CLI exists), frontmatter and link checks, no absolute home-directory paths, the forbidden-data scan, `scripts/dist` freshness, theme manifests, version bump. |
| `pnpm test` | Unit tests of the scripts (vitest) and of site-core. |
| `pnpm build:scripts` | Bundles `scripts/src/*.ts` into the committed `scripts/dist/*.mjs`. |
| `pnpm test:site` | Builds site-core and runs its e2e suite (Playwright; `E2E_CHANNEL=chrome` uses an installed Chrome). |
| `pnpm test:themes` | For every theme: scaffold Jane Doe, install, build, e2e (axe in light and dark, SEO, structured data, agent files, CSP) and Lighthouse on `/` (mobile; performance 0.9+, others 1); then `test:invariance`. `SKIP_LHCI=1` skips Lighthouse. |
| `pnpm test:invariance` | Fetches `llms.txt`, `resume.json`, sitemap, robots, RSS, markdown twins, JSON-LD and metadata for each theme and requires byte-identical output. |
| `pnpm test:modules` | Scaffolds a site with every module on, runs the module e2e specs and Lighthouse, and checks the modules-off bundle against `dev/bundle-baseline.json`. |
| `pnpm test:privacy` | The leak test described above. |
| `pnpm test:seo` | Builds Jane Doe and `fixtures/bare-next`, serves each, and checks that `seo-audit` passes the first and fails the second on exactly the missing pieces. |
| `pnpm theme:preview <theme>` | Regenerates `templates/site-themes/<theme>/preview.png`. |
| `pnpm fixtures:resume`, `pnpm fixtures:bad` | Regenerate the sample resume docx and the ATS-hostile test docx. |

The slower suites need `pnpm install` and a Chrome (`E2E_CHANNEL=chrome`). They run in CI (`.github/workflows/ci.yml`). Manual acceptance scenarios live in [evals/README.md](evals/README.md).

## License

MIT
