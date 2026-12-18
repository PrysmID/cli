# Releasing `@prysmid/cli`

Publication runs through GitHub Actions on tag push (`.github/workflows/publish.yml`). There is no manual `npm publish`.

## TL;DR

```bash
git checkout main && git pull
npm version <patch|minor|major> --no-git-tag-version
NEW=$(node -p "require('./package.json').version")
git add package.json package-lock.json
git commit -m "release: v$NEW — <one-line summary of what changed>"
git tag -a "v$NEW" -m "v$NEW"
git push origin main "v$NEW"
gh run watch -R PrysmID/cli "$(gh run list -R PrysmID/cli --workflow publish.yml -L 1 --json databaseId -q '.[0].databaseId')" --exit-status
npm view @prysmid/cli version   # should equal $NEW
```

## Versioning

Semver against the **command surface**: patch = fix in an existing command; minor = new command or flag; major = removed/renamed command or flag. Pre-1.0, breaking changes are minor bumps.

## How it authenticates: npm Trusted Publishing (OIDC)

There is **no npm token**. The workflow requests a GitHub OIDC token (`id-token: write`) and npm exchanges it for a short-lived publish credential valid only for this repo and this workflow file. Provenance is attached automatically. The job upgrades npm to `^11.5.1`, the first version with trusted publishing (Node 22 ships an older one).

### One-time setup on npmjs.com (owner of the `@prysmid` scope)

1. Sign in to npmjs.com with the account that owns the `prysmid` organization.
2. Package `@prysmid/cli` → **Settings** → **Trusted Publisher** → **GitHub Actions**.
3. Organization or user **`PrysmID`**, Repository **`cli`**, Workflow filename **`publish.yml`**, Environment **(empty)**. Save.
4. Optional: **Publishing access** → *Require two-factor authentication and disallow tokens*.

### `404 Not Found - PUT /@prysmid%2fcli`

npm answers 404 (not 401/403) whenever it can't authenticate the publish. Check that the Trusted Publisher fields match exactly (`PrysmID` / `cli` / `publish.yml`) and that the job has `id-token: write` and npm >= 11.5.1.

## Quick verification after release

```bash
npm view @prysmid/cli version
npx -y @prysmid/cli@<version> --version
```
