# Playbook D: repair after a Home Assistant update

For maintainers and AI agents. Not published.

## Goal

Find which documented overrides stopped matching after a Core or frontend update, fix or downgrade them, and move the recorded version forward only for what was re-checked.

## Evidence

- The pinned frontend commit and the files read for theme mappings: `docs/source/reference/upstream-sources.json` (same record as `design-system/upstream-sources.json`).
- Every override record: pages whose front matter has `component.native` with `verified`. List them:

  ```sh
  cd /path/to/civica
  grep -rl "native:" docs/source/components
  ```

## Steps

1. Find the new frontend build. The Core release pins it in `homeassistant/components/frontend/manifest.json` (`home-assistant-frontend==<build>`). Note the Core release, the build and the frontend commit it was cut from.
2. For each override page, re-read the files in its `shadow_path` and the files the record names at the new commit. Compare with the recorded structure:
   - Is each host element still present, and in the same order?
   - Does each element still render into a shadow root, and has any root become closed?
   - Are the inner parts (classes, ids, `svg` structure) and the custom properties it reads unchanged?
   - Does the card now set a property inline that a rule used to win?
3. Classify each page:
   - **Unchanged:** update `verified` (Core, frontend commit, date, method) and the history entry.
   - **Changed but fixable:** correct the `shadow_path`, keys and wording, then update `verified`.
   - **Not fixable or not re-checked:** change the tier to `unsupported` with an alternative, or leave `verified` untouched and say in the pull request that it was not re-checked.
4. If a theme key was removed or renamed, update `design-system/palettes.json` or the generator (playbook A), not the generated YAML.
5. Update `design-system/upstream-sources.json` only when every file listed in it was re-read at the new commit.
6. Test the card-mod selectors on a real dashboard where possible and record `method: live` only for those.
7. Run the build and checks from playbook A, and refresh stored hashes to a fixed point.

## What to put in the pull request

The old and new Core release, build and commit; per page, which of the three outcomes applied; the files compared; and anything not re-checked.

## Rollback

Revert the pull request. Recorded versions never move without a re-check, so a revert restores the previous verified state.
