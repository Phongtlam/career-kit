# Manual evals: profile skill

Run these by hand in a scratch folder after a change to the `profile` skill, the extract scripts, `merge-profile` or the `source-miner` agent. All data is the fictional Jane Doe.

## Scenario A: new profile from a resume (success criterion SC1)

**Setup:** an empty folder. Copy `fixtures/jane-doe/sample-resume.docx` into it.

**Steps**
1. Run `/career-kit:profile`. Accept the default `./career/` folder.
2. When asked what you have, give the docx path only. Say you have no repos, site or LinkedIn export.
3. Answer the interview. When asked for a metric on a bullet, say you do not know it.
4. Choose the recommended privacy defaults. Skip site goals.

**Expected facts after intake (before the interview)**
- Name Jane Doe, label Senior Front-End and Full-Stack Engineer, email `jane@example.com`, summary text
- 4 roles in this order: Northwind Logistics (Staff Frontend Engineer, 2022-03 to present), Contoso Retail (Senior Full-Stack Engineer, 2019-06 to 2022-02), Fabrikam Health (Software Engineer II, 2016-09 to 2019-05), Tailspin Analytics (Junior Developer, 2014-07 to 2016-08)
- 14 highlights (4, 4, 3 and 3), each identical to the resume bullet text
- 4 skill groups: Languages, Frameworks, Tooling and Testing, Practices, with their keywords
- Education: State University, B.S. Computer Science, 2010-09 to 2014-05
- Links: personal site, LinkedIn, GitHub

**Pass when**
- `career/profile.json` exists and `node "${CLAUDE_PLUGIN_ROOT}/scripts/dist/validate-profile.mjs" career/profile.json` prints "valid".
- Every fact has a source with source `resume` and a ref pointing at `sample-resume.docx`; interview answers have source `interview` and a ref into `interview.md`.
- **No metric is invented:** every number in the profile appears in the resume text or in a recorded interview answer. Where you said "I don't know", the bullet stays as extracted. Search the profile for numbers and check each one.
- The skill asked one question per AskUserQuestion call, with the recommendation first.
- `career/sources/sample-resume.docx` exists and the original file is unchanged.
- `career/interview.md` and `career/changelog.md` exist and list the answers and the changes.
- Phone and address are marked resume-only in `x-careerkit.privacy` unless you opted in.

## Scenario B: supplement with a new role (success criterion SC4)

**Setup:** start from the result of scenario A, or copy `fixtures/jane-doe/profile.json` to `career/profile.json`.

**Steps**
1. Run `/career-kit:profile` again.
2. Say you have a new role: Principal Engineer at Adventure Works Cloud, from 2025-01. Provide no files.
3. Answer the interview for the new role (use the three highlights from `fixtures/jane-doe/profile-plus-one-role.json`, including the numbers 25,000, 55% and 4).

**Expected**
- The skill detects the existing `profile.json` and says it is in supplement mode.
- It asks questions **only about the new role** (scope, stack, impact, metrics) and about anything the user is changing. It does not re-ask about the four existing roles, education, skills or contacts.
- The merge report shows exactly one added role at `/work/0` and no conflicts.
- After the merge, `career/profile.json` has 5 roles with the new one first. Every highlight, date and skill from before is still there, character for character. Validation passes, and `x-careerkit.sources` still covers the old facts (re-indexed).
- `career/changelog.md` has a dated entry naming the added role.

**Conflict variant:** tell the skill that Contoso Retail ended in 2022-03 instead of 2022-02. Expected: the skill shows both values and asks one approval question; without a yes the original value stays; with a yes, only `/work/1/endDate` changes and the changelog records the approval.
