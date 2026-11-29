# Playbook C: override a native Home Assistant element

For maintainers and AI agents. Not published.

## Goal

Restyle a native element only when a theme key cannot, and record exactly what was checked.

## Decide the tier first

1. **Native variable.** A key in `themes/civica.yaml` or in the Home Assistant frontend reaches the element. Use it. No card-mod.
2. **card-mod.** Only structural CSS (padding, stroke, pseudo-elements) is needed and the element is reachable through ordinary shadow roots. Record a selector path.
3. **Unsupported.** The element sits in a dialog, a closed root or a re-rendered node, or the change is unsafe. Document the nearest accessible alternative and stop.

## Steps

1. Open the element's owning page through `docs/source/reference/component-index.json.erb` (published as `reference/component-index.json`).
2. Read the element's source at the pinned frontend commit in `design-system/upstream-sources.json`:

   ```sh
   curl -s https://raw.githubusercontent.com/home-assistant/frontend/<commit>/src/components/<file>.ts
   ```

   Find the file from the element's imports; do not guess a path. Confirm in source: the host chain from `ha-card`, each shadow boundary, the inner part you will target, which custom properties it reads and whether the card sets them inline.
3. List every hop as `shadow_path`, writing `"$"` for each shadow boundary. Use one narrow selector inside one card. Never use wildcards or match all `svg` elements.
4. Record `verified`: the Core release, the frontend commit, today's date and `method: source` or `live`. Use `live` only after testing on a real dashboard. Never record a version you did not check.
5. Add the `component.native` block and the `override`, `performance` and `after-an-update` sections from `docs/ai/templates/layer-2-native-element.md`. Give CSS only for selectors and properties confirmed in step 2, using tokens only.
6. Run the page pipeline from `CLAUDE.md`, then the checks from playbook A. `npm run check:templates` enforces the front matter.

## Failure modes

- The card sets the property inline: a card-mod rule loses without `!important`; prefer recording the element as native variable or unsupported.
- The element re-renders on state change: say so in `performance`.
- The element is not reachable from the card: tier is unsupported.

## Done when

The page states only what was checked, the checker passes, and the editor has approved.
