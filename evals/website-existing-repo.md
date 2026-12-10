# Eval: `website` existing-repo mode (acceptance script)

Checks the claim that `career-kit:website` can add SEO and agent SEO to an existing Next.js App Router site without changing its design (success criterion SC5). Run it by hand on a real repo of your own before a release that touches `skills/website/`, `references/existing-repo-upgrade.md` or `scripts/src/seo-audit.ts`. **Never commit anything this produces**: the target repo, its content, its screenshots and the results stay on your machine. Record only counts and percentages if you log a result.

## Setup

Pick the target repo (any App Router site; one with a few pages, a sitemap and some posts is a good test). Everything happens on a copy:

```bash
WORK="$(mktemp -d)"            # or any scratch folder outside this repository
TARGET="<path to the target repo>"
rsync -a --exclude node_modules --exclude .next --exclude .git --exclude '.env*' --exclude .pnpm-store --exclude .lighthouseci "$TARGET/" "$WORK/site/"
```

The original is read-only for the whole eval. Use the fictional profile (`fixtures/jane-doe/profile.json`) or your own profile for the upgrade data; the eval checks structure and design, not wording.

Prerequisites: Node 20+, pnpm, an installed Google Chrome (`E2E_CHANNEL=chrome`; do not download browsers) and Playwright (`CAREER_KIT_PLAYWRIGHT_DIR` pointing at a folder with `node_modules/playwright`, or a global install).

## 1. Baseline

1. In `"$WORK/site"`: `pnpm install` and `pnpm build`.
2. Serve it on a free port: `pnpm exec next start -p <port>` (background).
3. Audit: `node "scripts/dist/seo-audit.mjs" --url "http://localhost:<port>" > "$WORK/audit-before.json"`. Record the counts `summary.pass`, `summary.warn`, `summary.fail`.
4. Screenshot the home page and one inner page, twice, to measure noise (animations, clocks, carousels):

   ```bash
   E2E_CHANNEL=chrome node evals/shot-compare.mjs capture --url "http://localhost:<port>" --paths "/,/<inner>" --out "$WORK/shots/before"
   E2E_CHANNEL=chrome node evals/shot-compare.mjs capture --url "http://localhost:<port>" --paths "/,/<inner>" --out "$WORK/shots/before2"
   node evals/shot-compare.mjs compare "$WORK/shots/before" "$WORK/shots/before2"
   ```

   The percentage between the two baseline captures is the **noise floor**.
5. Stop the server.

## 2. Upgrade

Follow the skill's existing-repo mode (E1 to E6 in `skills/website/SKILL.md`) against `"$WORK/site"` as the user: detect the stack, write the change plan, stage the files, review the diff, approve, apply. The patterns are in `references/existing-repo-upgrade.md`. The upgrade may add routes, data files, metadata and JSON-LD scripts; it must not add a visible element or edit a component, a stylesheet or the layout's markup.

## 3. After

1. `pnpm build` again in `"$WORK/site"`. It must succeed (and the repo's own lint and type checks if it has them).
2. Serve it, run `seo-audit` to `"$WORK/audit-after.json"` and record the counts.
3. Screenshot the same two pages to `"$WORK/shots/after"` and compare with `"$WORK/shots/before"`:

   ```bash
   node evals/shot-compare.mjs compare "$WORK/shots/before" "$WORK/shots/after"
   ```

## 4. Pass criteria

| Check | Passes when |
|---|---|
| New pieces exist | `/llms.txt`, `/llms-full.txt`, `/resume.json`, the markdown twins (`/index.md`, `/resume.md` and one per post if the site has posts) and the JSON-LD (Person, WebSite, ProfilePage, BlogPosting on posts) are served and the audit reports them as `pass` |
| Audit improved | `summary.fail` after is lower than before, and no item that passed before fails now. Remaining failures are only the report-only kinds (image `alt`, headings, `lang`) |
| Build | the production build succeeds |
| Design unchanged | the home and inner page screenshots differ by no more than the noise floor (plus a small margin, 0.1 percent of pixels). If the plan added a visible element on purpose, pass its rectangle as `--ignore x,y,w,h` and the rest must still match. The expected upgrade adds none, so there is no ignore rectangle |
| No design file touched | `diff -rq "$TARGET" "$WORK/site"` (ignoring build output) lists only the files named in the change plan, and none is a component, stylesheet or image |
| Original untouched | `git -C "$TARGET" status --short` is the same as before the eval |

## 5. Record

Write the result somewhere outside this repository (or as counts only in a progress note): audit counts before and after, noise floor and diff percentage per page, build result, and the list of file kinds changed (routes, data, metadata). Do not paste page content, names, text or screenshots into this repository.
