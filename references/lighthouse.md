# Lighthouse (shared by the audit and website skills)

Lighthouse measures a served page (SEO, accessibility, performance, best practices). It needs a Chrome the user already has. **Never download a browser**, and never pass `--no-sandbox`: if Chrome refuses to start (for example as root in a container), record "Lighthouse: not run (Chrome would not start)" and carry on.

## 1. Is Lighthouse already installed?

Run `npx --no-install lighthouse --version` (this never downloads anything; a global `lighthouse --version` also counts). A version number means it is available: use it in step 3 without the pinned version.

If it is missing, ask the user **once** (one AskUserQuestion call, recommended option first): "Lighthouse is not installed. Download lighthouse@12.8.2 from the npm registry and run it through npx for this audit?" If the user declines, skip Lighthouse and record "Lighthouse: not run (not installed, download declined)" in the report. Do not ask again in the same run.

## 2. Find Chrome

Lighthouse looks for Google Chrome itself. If it cannot find one, set `CHROME_PATH` to the user's browser executable; if there is none, skip and record "Lighthouse: not run (no Chrome found)".

## 3. Run it

Installed: `npx --no-install lighthouse "<url>/" ...`. Approved download: `npx -y lighthouse@12.8.2 "<url>/" ...`. The remaining arguments are the same:

`--output=json --output-path="career/out/<name>-<date>.json" --only-categories=seo,accessibility,performance,best-practices --chrome-flags="--headless=new" --quiet`

The report is saved under `career/out/`. Scores are in `categories.<name>.score` (0 to 1) and failed audits have `score` below 1.
