#!/usr/bin/env bash
# Pre-commit checks for career-kit. Enforces the rules in CLAUDE.md that a
# script can verify. Run from anywhere: dev/check.sh  (or: pnpm check)
set -euo pipefail
cd "$(dirname "$0")/.."

FAIL=0
fail() { echo "✘ $*"; FAIL=1; }
ok() { echo "✔ $*"; }

# 1. Manifests
if command -v claude >/dev/null 2>&1; then
  claude plugin validate . >/dev/null 2>&1 && ok "claude plugin validate passed" || fail "claude plugin validate . failed"
else
  echo "- skipped manifest validation (claude CLI not found)"
fi

# 2. Frontmatter parses, names match folders and files, descriptions exist; every script, skill/agent and
#    ${CLAUDE_PLUGIN_ROOT} path mentioned in skills, agents and references exists (dev/planned-skills.txt allows planned skills)
OUT=$(node dev/frontmatter-check.mjs) && ok "frontmatter valid; script, skill and reference links resolve" || fail "frontmatter or links: $OUT"

# 3. No absolute personal paths in tracked files (this script excluded). Needs a git repository.
if git rev-parse --git-dir >/dev/null 2>&1; then
  HITS=$(git ls-files -z | xargs -0 grep -nI '/Users/' 2>/dev/null | grep -v '^dev/check.sh:' || true)
  [ -z "$HITS" ] && ok "no /Users/ paths" || fail "/Users/ paths found:
$HITS"
else
  echo "- skipped /Users/ path check (not a git repository)"
fi

# 4. Forbidden-token scan (local list: dev/forbidden.local.txt or $CAREER_KIT_FORBIDDEN_LIST; warns and skips if neither exists)
if [ -f scripts/dist/forbidden-scan.mjs ]; then
  node scripts/dist/forbidden-scan.mjs && ok "no forbidden tokens" || fail "forbidden tokens found (see above)"
else
  fail "scripts/dist/forbidden-scan.mjs missing: run pnpm build:scripts"
fi

# 5. scripts/dist is up to date with scripts/src
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
node scripts/build.mjs --out "$TMP/dist" >/dev/null
diff -r "$TMP/dist" scripts/dist >/dev/null && ok "scripts/dist is up to date" \
  || fail "scripts/dist is stale: run pnpm build:scripts and commit the result"

# 5b. Every theme.json is valid (name equals folder, required fields, preview exists, supportedModules are known modules)
OUT=$(node dev/check-themes.mjs 2>&1) && ok "$OUT" || fail "theme manifests: $OUT"

# 6. Version bumped when shipped files changed since HEAD (skipped before the first commit)
if git rev-parse --verify -q HEAD >/dev/null; then
  SHIPPED=(skills agents scripts templates references .claude-plugin)
  if ! git diff --quiet HEAD -- "${SHIPPED[@]}" \
     || [ -n "$(git status --porcelain -- "${SHIPPED[@]}")" ]; then
    OLD=$(git show HEAD:.claude-plugin/plugin.json | sed -nE 's/.*"version": *"([^"]+)".*/\1/p')
    NEW=$(sed -nE 's/.*"version": *"([^"]+)".*/\1/p' .claude-plugin/plugin.json)
    [ "$OLD" != "$NEW" ] && ok "version bumped ($OLD → $NEW)" \
      || fail "shipped files changed but version is still $NEW: bump it in .claude-plugin/plugin.json"
  else
    ok "no shipped changes since HEAD"
  fi
else
  echo "- skipped version check (no commits yet)"
fi

echo
[ $FAIL -eq 0 ] && echo "All checks passed." || echo "Checks failed."
exit $FAIL
