# ATS rules

Why a resume is built the way it is, and which `ats-check` finding enforces each rule. An applicant tracking system (ATS) converts the file to text, guesses the sections, and fills a candidate profile from them. Anything that confuses that conversion costs you data in the profile, or the whole application.

Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/ats-check.mjs" <file.docx|file.pdf|file.txt>`. The score starts at 100, loses 25 for each blocking finding and 3 for each warning, and stops at 0. **Target: 90 or more with no blocking findings.**

## Layout (docx structure)

| Rule | Why | Finding id | Severity |
|---|---|---|---|
| One column, no tables | Parsers read tables and columns cell by cell or across the page, so jobs, dates and skills get shuffled or dropped. | `table`, `columns` | blocking |
| No text boxes | Text-box content is stored apart from the body and is often skipped. | `textbox` | blocking |
| No images or icons | Text inside an image cannot be read, and logos add nothing. | `image` | blocking |
| Nothing in the header or footer | Many parsers ignore both areas, so contact details placed there are lost. | `header-footer` | blocking |
| Safe fonts only (Calibri, Arial, Helvetica, Georgia) | Unusual fonts can map to the wrong characters when the file is converted. | `font-unsafe` | warn |
| Body text 9.5 to 11pt | Smaller is hard to read when printed; larger wastes space and looks unprofessional. | `body-size` | warn |

Dates use a right-aligned tab stop (not spaces or a table), and links show their text (`janedoe.example.com`), because a hidden hyperlink disappears in plain text. The presets already do both; `ats-check` cannot see them in a pdf.

## Sections and contact (text level, also pdf and txt)

| Rule | Why | Finding id | Severity |
|---|---|---|---|
| An Experience heading | Parsers find jobs by section name. Use "Experience", "Work Experience" or "Professional Experience". | `heading-experience` | blocking |
| An Education heading | Same: education fields are filled from this section. | `heading-education` | blocking |
| A Skills heading | Keyword matching reads the Skills section first. | `heading-skills` | blocking |
| A Summary or Profile heading | Recommended: gives the parser and the recruiter one short paragraph to read first. | `heading-summary` | warn |
| Email in the body text | The profile is keyed on it. | `contact-email` | blocking |
| Phone in the body text | Recruiters call. Leave it off on purpose if you prefer; the cost is 3 points. | `contact-phone` | warn |

## Dates and length

| Rule | Why | Finding id | Severity |
|---|---|---|---|
| Every role has a date range | Years of experience is computed from dates. | `date-missing` | warn |
| One date format throughout (`Mar 2022 – Present`) | Mixed formats such as `Mar 2022` and `03/2022` break date arithmetic, and "Present" vs "Current" is read as two different end states. | `date-format` | warn |
| One or two pages (pdf only) | Longer resumes are skimmed and sometimes truncated. A docx has no fixed page count, so it is not estimated. | `page-count` | warn |

## Bullets

| Rule | Why | Finding id | Severity |
|---|---|---|---|
| At most about two lines (220 characters) | A wall of text is skipped by readers and mangled by some parsers. | `bullet-long` | warn |
| At least 30 characters | A fragment such as "Did stuff" carries no keyword or result. | `bullet-short` | warn |
| Start with an action verb, not "Responsible for", "Worked on" or "Helped" | Weak openers hide what you did and take up the line. | `bullet-weak-start` | warn |
| At least 40% of bullets contain a number | Quantified results are what recruiters search for. Never invent one: if you do not know the figure, keep the bullet qualitative. | `metrics-low` | warn |

## Fixing findings without inventing anything

- Layout, font, size, heading and date findings are fixed by the **preset** and the **build**, never by editing facts. Rebuild with `build-resume` and the problem usually disappears.
- Bullet findings are fixed in the **profile** (the user's facts), or by a rephrase that passes `apply-tailoring`: same numbers, names and skills, different words.
- `metrics-low` is fixed only with a real figure from the user. If there is none, accept the warning and say so.

## JD tailoring and keywords

An ATS ranks resumes partly by how many of the job's terms appear. Tailoring may **reorder, hide and rephrase** facts the profile already has, so the right keywords come first. It may never add a skill, tool, employer or number the profile does not contain; those go in a gap report for the user to address in a cover letter or interview. `apply-tailoring` enforces this: a rewrite that introduces a new number, a new capitalized name or a new skill from `references/skills-dictionary.json` is rejected.
