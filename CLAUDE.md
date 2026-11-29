# Project rules for Claude

## Published content

NEVER add developer comments, caveats, status notes or explanations of how something is built to anything an end user can see. Always assume the reader is an end user, with no exception. This covers page text, component text, button and message wording, alt text, hidden text, examples and the design system itself. Put developer notes in code comments, commit messages or pull request descriptions only.

## Page text

Never name GOV.UK, ONS or NHS in page text, headings, captions, alt text or examples. The only exceptions are one `<p><small>Source note: ...</small></p>` at the foot of a section index, and the licensing and sources pages. Never say Civica follows, mirrors, matches or adapts an outside source. Write "Civica" with a capital C in user-facing text. Never show internal rule IDs to readers.

## Working method

- Show a plan for approval before big or risky changes. Do not make changes that were not approved.
- Threads merge their own pull requests once checks pass. Do not ask for a merge.
- Keep runs lean: one writer pass and one editor pass per batch, build only what changed, at most 6 pages per pull request.
- Never edit the files listed in `.claude/protected-baseline.json` or in `historical_files` of `docs/data/naming-inventory.json`.
- Before saying a page matches a reference, measure the reference and the built page at 1280px and 320px, and compare screenshots.
- Use the specialist agents in `.claude/agents/` for page work, in the order writer, editor, illustrator, data visualiser, editor. An agent never approves its own work.

## Layers and names

- Layer 1: theme YAML tokens (`themes/civica.yaml`, `design-system/palettes.json`, `design-system/themes.json`). Names are `--civica-*` plus native Home Assistant keys.
- Layer 2: overrides of native Home Assistant elements, through `card-mod` theme keys or the companion module (`ui/src`).
- Layer 3: custom cards and primitives (`card/src`, `ui/src`).
- Order of authority: `docs/source/design-contract.json`, then the page, then the data file.

## Task routing

Load only the files for your task. Component pages are resolved with `docs/source/reference/component-index.json.erb` (the published `reference/component-index.json`): look up the tag, then read the one owning page.

| Task | Read, in order |
| --- | --- |
| Build or change the theme | `design-contract.json`, `design-system/palettes.json`, `docs/source/styles/colour.html.md.erb`, the typography and structure index pages, `themes/civica.yaml`, `docs/ai/playbooks/a-build-theme-and-bundle.md` |
| Override a native element (Layer 2) | the element's owning component page, `docs/ai/playbooks/c-override-native-element.md`, `docs/ai/templates/layer-2-native-element.md`, `design-system/upstream-sources.json`, `docs/ai/definition-of-done.md` |
| Build a custom card or primitive (Layer 3) | `docs/ai/playbooks/b-create-custom-card.md`, `docs/ai/templates/layer-3-custom-card.md`, `card/src/styles.ts`, the token pages above, the writing guide, `docs/data/ha-terminology.json`, `docs/ai/definition-of-done.md` |
| Write any text a user can see | `docs/source/content/index.html.md.erb`, `writing-guidelines/states-and-errors`, `writing-guidelines/numbers-measurements-dates-time`, both A to Z pages, `docs/data/ha-terminology.json`, `docs/ai/templates/lexicon-entry.md` |
| Write or change a pattern | `docs/ai/templates/pattern.md`, the pattern page, the component pages it uses, the writing guide |
| Write or rewrite a docs page | the `civica-docforge` skill and the agent order above |
| Repair after a Home Assistant update | `docs/ai/playbooks/d-repair-after-core-update.md`, `design-system/upstream-sources.json`, the affected component pages, `docs/ai/definition-of-done.md` |

## Never

- Never hardcode a colour, size, radius, shadow or font value where a token exists.
- Never write a `card-mod` selector that was not checked against the pinned frontend source, and never use broad wildcard selectors.
- Never inject styles into Shadow Roots with custom JavaScript.
- Never ship a card without `setConfig`, `set hass`, `getCardSize` and a `window.customCards` entry.
- Never show a raw Home Assistant state value to a reader; use the lexicon wording.
- Never invent a Home Assistant element, key or version; verify it first and say when it is unverified.

## Definition of done

Nothing is complete until it passes `docs/ai/definition-of-done.md`.
