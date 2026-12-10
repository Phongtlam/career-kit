# Cover letter guide

Used by the `cover-letter` skill. The goal is a letter a hiring manager reads in under a minute and believes. Every fact comes from the resume or from the candidate's own interview answers; `claim-trace` checks that.

## Structure

1. **Salutation.** Use the hiring manager's name when known ("Dear Ms. Rivera,"). Otherwise "Dear Woodgrove Payments Hiring Team,". Avoid "To whom it may concern".
2. **Hook (2 to 3 sentences).** Name the company and role, and say in specific terms why this job: a product, a problem, a value. Tie it to one thing in the candidate's history. It is the answer to "why this company", not praise.
3. **Evidence paragraph 1.** The strongest achievement, with its real number, mapped to the job's top requirement. Use the shape: where, what you did, the result. One achievement per paragraph.
4. **Evidence paragraph 2.** A second achievement that answers a different requirement (for example accessibility, GraphQL, mentoring). Mirror the job's own words only when the resume says the same thing.
5. **Honest-gap or learning line (optional).** One sentence if a requirement is unsupported. Say what the candidate has done that is closest, without naming a skill the resume does not show. Example: "I have not worked on the Android side; I have shipped the shared logic behind web and mobile clients." (Only if true.)
6. **Close.** One sentence with a call to action (a conversation, a portfolio walk-through), then thanks. End with "Sincerely," and the name.

## Length

| Words | When |
|---|---|
| 250 | Short and direct: startups, referrals, a clear one-achievement story |
| 350 | Default: hook, two evidence paragraphs, close |
| 450 | Senior or career-change roles that need more context; still two evidence paragraphs plus a short third |

Stay within about 10 percent. One page in Calibri 11 holds roughly 400 words.

## Voice

Plain, specific, first person, active. Prefer a number or a named thing over an adjective. Short sentences next to one longer one.

Avoid these (the skill rewrites any it finds):

- "I am writing to express my interest"
- "passionate", "passion for"
- "synergy", "leverage", "dynamic", "results-driven", "detail-oriented"
- "team player", "self-starter", "go-getter", "think outside the box"
- "hit the ground running"
- "I believe I would be a great fit", "perfect fit"
- "proven track record", "extensive experience" (state the years or the result instead)
- "Please find attached my resume"
- Opening with "My name is" or restating the resume line by line

## Tone by company type

- **Formal**: banks, law, government, large enterprises. Full sentences, no contractions, "Dear Hiring Committee".
- **Warm**: startups, mission-led teams, small companies. First names when known, one human detail, contractions allowed.
- **Direct**: engineering-led product companies. Lead with the result, then the context.

## Example (fictional)

Jane Doe applying to Woodgrove Payments for Senior Frontend Engineer. The full letter is `fixtures/jane-doe/cover-letter.md`.

Hook:

> Woodgrove Payments puts checkout and billing tools in front of online shoppers every day, and that is the product work I want to do next. I am applying for the Senior Frontend Engineer role because it joins customer-facing interfaces, accessibility and measurable performance, which is where I have spent the last decade.

Evidence, with each claim traceable to the resume:

> At Northwind Logistics I led a team of 6 engineers rebuilding the shipment tracking app in React and TypeScript, which cut page load time 42%.

What gets rejected:

> At Litware I cut checkout errors by 63% across the payment flow.

`claim-trace` flags both "Litware" (an employer the resume does not contain) and "63%" (a metric no source has). The fix is to delete the sentence, not to add the fact to the resume.

Skill from the job description that the resume lacks:

> My Kotlin experience will help with the Android companion app.

Flagged as a `skill` claim with no source. Rewrite or remove it; if the candidate has real Kotlin work, they add it to their resume or interview answers first.

## Letter file format

```
---
name: Jane Doe
email: jane@example.com
phone: (555) 010-0199
city: Springfield, CA
date: 2026-12-08
recipient:
  - Hiring Manager Name
  - Company
---

Dear ...,

Paragraphs separated by blank lines.

Sincerely,
Jane Doe
```

`date`, `phone` and the recipient list are optional. `build-letter --date` overrides `date`. The salutation and the closing block are not checked as claims.
