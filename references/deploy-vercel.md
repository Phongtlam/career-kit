# Deploying a career-kit site on Vercel

The `website` skill never deploys, pushes or creates accounts. It prints this guidance so the user can do it. Nothing here is run by the plugin.

## Before you deploy

1. **Set the real site URL in the profile.** `x-careerkit.site.url` (for example `https://your-domain.com`, no path, no trailing slash) is what canonical links, the sitemap, `robots.txt`, `llms.txt`, Open Graph and the JSON-LD use. Then refresh the generated files: run `scaffold-site --update --profile "career/profile.json" --out "<site-dir>"`, or ask the `website` skill to update the site.
2. **Check the site locally:** `pnpm install && pnpm build && pnpm start`, then run the audit against the local server (the `website` skill does this for you). Canonical and sitemap URLs point at your domain even on localhost; that is expected.
3. **Put the site in a Git repository** (a new one is fine) and push it to GitHub, GitLab or Bitbucket yourself.

## Vercel project settings

Import the repository in the Vercel dashboard (Add New, Project).

| Setting | Value |
|---|---|
| Framework Preset | Next.js (detected automatically) |
| Root Directory | the folder that holds `package.json` (the repository root unless the site sits in a subfolder) |
| Install Command | `pnpm install` (default when `pnpm-lock.yaml` exists) |
| Build Command | `pnpm build` (default) |
| Output Directory | leave empty (Next.js default) |
| Node.js Version | 20.x or newer |

### Environment variables

A site scaffolded by career-kit needs **none**: the URL, theme and modules are in `site.config.ts`. The only optional variable is `NEXT_TELEMETRY_DISABLED=1` to turn off Next.js telemetry. If you enabled the `feedImport` module, run `pnpm feed:refresh` locally and commit `data/feed-cache.json`; the build never contacts the network.

### Domain

1. Project Settings, Domains: add your domain (and `www.` if you want it).
2. Add the DNS records Vercel shows (an `A` record for the apex or a `CNAME` for a subdomain) at your registrar.
3. Pick **one** canonical host and set the other to redirect to it (Vercel does this when you mark one domain as the redirect target). The canonical host must be the origin in `x-careerkit.site.url`; a mismatch makes the audit fail the canonical and sitemap checks.
4. HTTPS is automatic. Once the domain works, submit `https://your-domain.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools if you want faster indexing.

### Optional `vercel.json`

Not required. Next.js on Vercel needs no configuration, and security headers already come from `next.config.ts`. Add one only for something specific, for example pinning the framework:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "nextjs"
}
```

Do not set `cleanUrls`, `trailingSlash` or rewrites for the `.md` twins in `vercel.json`: the site already handles them in `next.config.ts` and a second rule can break the canonical URLs.

## After the first deploy

Run the audit against the live site and fix anything it reports:

```bash
node "<career-kit plugin folder>/scripts/dist/seo-audit.mjs" --url "https://your-domain.com"
```

It should report no failures. Warnings about security headers on a custom host are worth a look but never block. Re-run it after every profile update and redeploy.

## Updating later

Change your profile, run the `website` skill (update mode) or `scaffold-site --update`, review the changed files, commit and push. Vercel builds each push; nothing in career-kit deploys for you.
