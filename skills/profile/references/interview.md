# Interview question bank

Used by the `profile` skill (Step 4). Ask **one question per AskUserQuestion call**. Put the recommended option first. Show the facts already extracted before asking, and skip any question the sources already answer. For wording and metric patterns see `references/bullet-guide.md` at the plugin root.

Every answer is logged in `career/interview.md` and becomes a fact with source `interview` and ref `interview.md#<date>-q<n>`.

## Rules for every question

- Free-text answers: offer 2 to 3 concrete options plus "Something else" so the user can type.
- A numeric answer is recorded exactly as given. Never round, estimate or fill in a number the user did not state.
- "Skip" and "I don't know" are always valid. Record the skip; do not ask again in the same session.
- Do not ask for something the sources already contain. Show it and ask only to confirm or correct.

## 1. Target roles

- Which roles are you aiming for? (Offer the title from the latest role, one level up, and an adjacent title.) Records `x-careerkit.targetRoles`.
- What seniority are you targeting: same level, one level up, or a change of track?
- Anything you do not want to be considered for? (Used only to narrow the target roles list.)

## 2. Each role (repeat per role; start with the newest)

Show the extracted header and bullets first, then ask only about what is missing.

**Scope**
- What was the team or company context: team size, who you reported to, who you worked with?
- Was this role for a specific product or domain? (Becomes the `domain` label, for example "E-commerce".)
- What was your main responsibility, in one sentence?

**Stack**
- Which languages, frameworks and tools did you use most here? Only items the user names are recorded.

**Impact (ask once per bullet that lacks a result)**
- What changed after you shipped it? (before and after)
- Who benefited: customers, internal teams, the business?

**Metrics probes (use in order; stop at the first usable number)**
- How many users, requests, records or dollars were involved?
- By what percent or how much did it improve? What was the starting value?
- How much time did it save, for how many people?
- If there is no number: what would a colleague say was different? (Record as a qualitative bullet.)

**Highlights**
- Which one or two things from this role are you proudest of? (If the sources list many bullets, ask which to keep or lead with.)

**Leaving**
- Why did you leave, or is this your current role? (Only used to set the end date; the reason is not stored unless the user asks.)

### When to stop probing

Stop and move on when any of these is true:
- The user gave a number or an honest "no number".
- The user skipped or said "I don't know" once.
- You have asked two follow-ups on the same bullet.
- The role is older than about ten years or not relevant to the target roles: ask scope and one highlight only.

Never guess a number to move on. Never ask the same probe twice.

## 3. Projects

- Which projects (open source, side projects, freelance) should be on your profile? Show repos found by the source-miner and ask which to keep.
- For each: what problem does it solve and who uses it?
- Any adoption numbers you can stand behind (stars, downloads, weekly users)? Link to where they can be checked, if you can.

## 4. Writing and speaking

- Do you have articles, a blog, talks or a newsletter to list? (URL, title, date.) Records `x-careerkit.writing`.
- Which one or two pieces best show your expertise?
- Any speaking, workshops or podcasts?

## 5. Education and certifications

- Confirm the degree, institution and years shown in the sources.
- Any certifications, courses or awards to include? (Name, issuer, date.)
- Do you want education listed before or after experience? (Skip for experienced candidates.)

## 6. Skills

- Show the skill groups found. Ask whether anything is missing, outdated or should be removed.
- Which three skills do you want to be known for? (Used to order the groups.)

## 7. Contacts and privacy

Ask once per field, with the default recommended first. The answer sets `x-careerkit.privacy.<field>` for each surface: `resume`, `site`, `resumeJson`, `pdf`.

| Field | Recommended default |
|---|---|
| Email | Show everywhere (resume, site, resume.json, pdf) |
| Phone | Resume only; hidden on the site, resume.json and public pdf |
| Address | Resume only; hidden elsewhere. Offer "city and region only" |
| Location (city, region) | Show everywhere |

Also ask which profile links to include (LinkedIn, GitHub, others) and the personal website URL. Opt-in for public phone or address must be an explicit yes from the user.

## 8. Site goals (last, and only if the user wants a site)

- Who is the audience: hiring managers, clients, peers, or the general public?
- Which sections do you want: about, experience, projects, writing, contact, others? Offer the sections that have data.
- Which domain will the site use, if any?
- Theme and tone: note the preference and say the `website` skill finalizes the theme. Do not pick one here.
- AI crawler policy: "Allow AI crawlers" (recommended, preselected) so assistants can cite your site, or "Block AI training crawlers". Records `x-careerkit.site.aiCrawlers` as `allow` or `block-training`.
- Optional modules (timeline, map, scheduling link): ask only if the user mentions them; note that some need API keys.
