# Playbook B: create a custom card

For maintainers and AI agents. Not published.

## Goal

Add a card (or reusable primitive) that looks like the native cards around it and uses only Civica wording.

## Read first, in order

1. `docs/ai/templates/layer-3-custom-card.md`
2. `docs/source/styles/structure-borders-corners-focus.html.md.erb`, then the colour, typography and spacing pages it links to
3. `card/src/styles.ts` (the existing cards read tokens with `var()`)
4. The writing guide index, `states-and-errors`, `numbers-measurements-dates-time`, and `docs/data/ha-terminology.json`

## Steps

1. Pick the name `civica-<thing>`. Add one parent to `docs/data/component-inventory.json` only with Nathan's approval; the inventory is hash-pinned in `scripts/check-components.mjs` and the parent count lives there and in `tests/components-index.browser.spec.mjs`.
2. Write the element in `ui/src` (small cards) or `card/src` (the lighting card). It must:
   - define `setConfig(config)` and validate the config, throwing a message a reader can act on;
   - define `set hass(hass)` when it reads entities;
   - define `getCardSize()`;
   - register with `window.customCards.push({ type, name, description })`, once.
3. Read every colour, size, radius and shadow from a token with `var(--key)`. A fallback value inside `var()` is a hardcoded value: do not add one where the theme sets the key.
4. Write every visible string from the lexicon wording for the state: unavailable, unknown, error and empty never show a raw value.
5. Cover keyboard use, a visible focus ring from the focus keys, 44px targets, accessible names and a forced-colours rule.
6. Add the page `docs/source/components/<name>.html.md.erb` from the template: `component.api` front matter and the sections `when-to-use`, `when-not-to-use`, `api`, `tokens`, `starter-code`, `states`, `accessibility`, plus the six standard sections. List every token the code reads, exactly as written.
7. Use the page pipeline in `CLAUDE.md`: writer, editor, illustrator, data visualiser, editor. An agent never approves its own work.
8. Register the page: `docs/data/design-system-audit.json` page record (and example record if you add an example), `llms.txt`, and any count the checks name. Run the build and checks from playbook A.

## Done when

`npm run check:templates` passes with the new page opted in, the definition of done is met, and the editor has approved.
