# Playbook A: build the theme and bundle

For maintainers and AI agents. Not published.

## Goal

Rebuild the theme YAML, the companion module, the lighting card and the installable package from source, and confirm nothing drifted.

## Source of truth

- Theme colours: `design-system/palettes.json`. Never edit `themes/civica.yaml` or `themes/govuk.yaml` by hand; they are generated.
- Generator: `scripts/generate-themes.mjs`. Resolved output for reading: `design-system/themes.json`.
- Companion module sources: `ui/src`. Lighting card sources: `card/src`.

## Steps

1. Install dependencies.

   ```sh
   cd /path/to/civica
   npm ci
   ```

2. Change the source (palettes file, generator, `ui/src` or `card/src`), not the generated output.
3. Build. This runs the licence audit, the roadmap check, the theme generator, the brand check and the bundles, so a failure here names the stale record.

   ```sh
   cd /path/to/civica
   npm run build
   ```

4. Run the unit tests and the type check.

   ```sh
   cd /path/to/civica
   npm test
   npm run typecheck
   ```

5. Build the documentation (Ruby 3.3 and Bundler needed; use `LANG=C.UTF-8`).

   ```sh
   cd /path/to/civica/docs
   bundle config set --local path vendor/bundle
   bundle install
   LANG=C.UTF-8 bundle exec middleman build
   ```

6. Run the checks: `python3 scripts/check-docs.py`, then `npm run check:guidance`, `check:coverage`, `check:naming`, `check:components`, `check:colours`, `check:content`, `check:length`, `check:templates`.
7. For a release, build the package.

   ```sh
   cd /path/to/civica
   npm run package
   ```

## Rules that bite

- A source file listed in `docs/data/design-system-audit.json` has a stored hash. After changing it, refresh the hash in that file, rebuild, and repeat until nothing changes. Do not refresh hashes for files you did not change.
- `docs/Gemfile.lock` is hash-pinned by the licence inventory. If `bundle install` rewrites it, restore it with `git checkout docs/Gemfile.lock`.
- HACS owns the theme YAML for HACS installs. The package's `themes/` folder is for manual installs only; say so in release notes.

## Rollback

Restore the files with `git checkout <file>` before committing, or revert the pull request. Generated files are rebuilt, never patched.

## Done when

`npm run check` passes (this chains every step above) and the definition of done is met.
