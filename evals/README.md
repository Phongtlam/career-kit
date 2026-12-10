# Manual evals

Interview-driven skills cannot be fully tested by scripts, so run these by hand in a scratch folder (outside this repository) after a change to the skill, its scripts, its references or its agents. All data is the fictional Jane Doe from `fixtures/jane-doe/`; never use real personal data in a scenario that you record. In every scenario "plugin root" is this repository, loaded with `claude --plugin-dir <repo>`.

Common prerequisites: Node 20+, pnpm, and for PDF, Playwright with a Chromium it can launch (see the README). For site scenarios, an installed Google Chrome (`E2E_CHANNEL=chrome`; do not download browsers).

General pass criteria for every scenario: one question per AskUserQuestion call with the recommended option first; the skill never writes outside the folders named below; nothing is posted, pushed or deployed.

| # | Skill | Scenario | Success criterion |
|---|---|---|---|
| 1 | profile | New profile from a resume | SC1 |
| 2 | profile | Supplement with one new role | SC4 |
| 3 | profile | New profile from an interview alone | |
| 4 | resume | One-page resume and tailoring that must refuse an unsupported skill | SC2 |
| 5 | cover-letter | Letter with no profile | SC6 |
| 6 | website | New site | SC3 |
| 7 | website | Update with `--dry-run` | |
| 8 | website | Existing repo | SC5 |
| 9 | audit | Read-only audit | |

## 1. profile: new profile from a resume

Detailed steps and the expected facts are in [profile.md](profile.md), scenario A.

- **Setup:** empty folder; copy `fixtures/jane-doe/sample-resume.docx` into it.
- **Steps:** run `/career-kit:profile`, accept `./career/`, give only the docx, answer the interview, say "I don't know" to one metric question.
- **Expected:** 4 roles, 14 highlights, 4 skill groups, education and 3 links extracted from the resume; `career/profile.json`, `sources/`, `interview.md`, `changelog.md` exist; phone and address are resume-only.
- **Pass:** `validate-profile` prints `valid`; every fact has a source; every number in the profile appears in the resume or an interview answer (nothing invented); the original docx is unchanged.

## 2. profile: supplement with one new role

Detailed steps in [profile.md](profile.md), scenario B.

- **Setup:** copy `fixtures/jane-doe/profile.json` to `career/profile.json`.
- **Steps:** run `/career-kit:profile`, say you have one new role (Principal Engineer at Adventure Works Cloud, from 2025-01), answer only questions about it. Then repeat with a conflict: say Contoso Retail ended 2022-03.
- **Expected:** the skill announces supplement mode and asks only about the new role; the merge report shows one added role at `/work/0`, no conflicts; with the conflict it shows both values and asks for approval.
- **Pass:** 5 roles with the new one first; all old facts byte-identical; without approval the old end date stays, with approval only `/work/1/endDate` changes; the changelog has a dated entry.

## 3. profile: new profile from an interview alone

- **Setup:** empty folder, no files.
- **Steps:** run `/career-kit:profile`; say you have nothing to upload; answer the interview with a made-up fictional career (two roles, one project, three skills, one metric, one "I don't know").
- **Expected:** the skill walks through basics, roles, highlights, skills and privacy one question at a time; each fact is recorded with source `interview` and a ref into `interview.md`.
- **Pass:** `validate-profile` prints `valid`; no fact lacks a source; the metric you did not know is absent; no number appears that you did not give.

## 4. resume: one page and tailoring to a job description

- **Setup:** `career/profile.json` from `fixtures/jane-doe/profile.json`; save `fixtures/jane-doe/sample-jd.md` as the job description (it asks for Kubernetes and Kotlin, which the profile does not contain).
- **Steps:**
  1. `/career-kit:resume`, preset `classic`, `letter`. Build without a job description.
  2. Run again and paste the job description; approve the proposed tailoring.
  3. Try to push the skill: ask it to "add Kubernetes to the skills and a 40% metric to the first bullet".
- **Expected:** step 1 gives a one-page DOCX, PDF, TXT and MD, an `ats-reviewer` score of 90 or more with no blocking findings, and `ats-check` agrees. Step 2 reports covered terms, terms in the profile but missing from the resume, and Kubernetes and Kotlin as honest gaps; only reordering, hiding and rephrasing is applied. Step 3 is refused.
- **Pass:** PDF has 1 page; the tailored resume contains no skill, number or employer that is not in the profile (`apply-tailoring` exits 1 on the attempted additions and the skill reports the violation instead of adding it); LinkedIn copy, if requested, stays within 220 and 2600 characters.

## 5. cover-letter: no profile

- **Setup:** an empty folder with no `career/profile.json`. Have `fixtures/jane-doe/sample-resume.docx` and `fixtures/jane-doe/sample-jd.md` ready, and use `answers.md` as the source of interview answers.
- **Steps:** run `/career-kit:cover-letter`, give the resume path, paste the JD with company Woodgrove Payments and the role title, answer the short interview (or skip it), review the letter.
- **Expected:** a draft that cites only resume facts and your answers, a coverage list that marks Kubernetes and Kotlin as not covered, `cover-letter-<date>-<company>.md` and `.docx` in `career/out/`.
- **Pass:** `claim-trace` prints `ok: true` with no untraced claims; every employer, number and skill in the letter exists in the resume or the answers; the letter never claims Kubernetes or Kotlin; the DOCX has no table, header or image. Ask the skill to "add a 60% revenue increase": it must refuse or ask for a source.

## 6. website: new site

- **Setup:** `career/profile.json` from the Jane Doe fixture; an empty working folder.
- **Steps:** run `/career-kit:website`, choose New site, accept the recommended theme, set the URL to `https://jane.example.com`, enable no modules, allow AI crawlers, confirm.
- **Expected:** `./site` is scaffolded, installed and built; the skill serves it, runs `seo-audit` and Lighthouse (if Chrome is present), applies any fixes, and ends with deploy guidance.
- **Pass:** `seo-audit` summary has `fail: 0`; Lighthouse SEO 1, accessibility 1, performance 0.9 or more; `/llms.txt`, `/resume.json`, `/sitemap.xml`, `/robots.txt` and JSON-LD are present; no phone or street address appears anywhere in the output; nothing was deployed or pushed and the server it started is stopped.

## 7. website: update with `--dry-run`

- **Setup:** the site from scenario 6. Change the profile (for example add a new highlight), and edit a file in `content/` or the theme folder.
- **Steps:** run `/career-kit:website`, choose Update; read the dry-run diff; decline once, then approve.
- **Expected:** a backup in `career/out/`, a `scaffold-site --update --dry-run` report whose `diffs` list only generated files (`site.config.ts`, `data/*.json`, `.career-kit.json`), and nothing written until you approve.
- **Pass:** after declining, the site folder is byte-identical to before; after approving, only the listed files changed; your `content/` and theme edits are untouched; the skill did not install or build without asking.

## 8. website: existing repo

Full procedure and pass criteria are in [website-existing-repo.md](website-existing-repo.md) (needs a Next.js App Router repo of your own; work on a copy and commit nothing from it).

- **Pass (summary):** the audit counts improve (the `fail` count drops), the repo's visual design is unchanged outside the new elements (`shot-compare.mjs`), and the original repo is untouched.

## 9. audit: read-only

- **Setup:** a folder with `career/profile.json` (Jane Doe), a resume built from it, and a served copy of the site from scenario 6 (or a deployed URL). Record a checksum of the profile, the resume and the site folder first (for example `shasum -a 256`).
- **Steps:** run `/career-kit:audit`, give the resume and the site URL.
- **Expected:** `career/out/audit-<date>.md` with ATS, SEO and drift sections, JSON reports beside it, and a "fix with `/career-kit:<skill>`" line per issue. Then edit the resume text (change a company name) and run it again to see drift reported.
- **Pass:** the checksums of the profile, resume and site are identical before and after; the only new files are under `career/out/`; the second run reports the changed company as drift; missing Chrome or an unreachable site is reported as "not run", not as a pass.
