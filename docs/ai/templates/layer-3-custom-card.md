# Template: Layer 3 custom card or primitive page

For maintainers and AI agents. Not published. Use on a component page whose origin is "Civica".

Keep the existing headings and ids. Add the sections below between `variants` and `usage`.

## Front matter (under `component:`)

```yaml
component:
  parent: "Pill button"
  origins: ["Civica"]
  api:
    element: civica-pill-button       # custom element tag
    kind: primitive                   # primitive | card
    props:
      - { name: label, type: string, required: true }
    events:
      - { name: civica-press, detail: "{ id: string }" }
    slots:
      - { name: icon, purpose: "One icon, decorative." }
    tokens: ["--civica-colour-primary"]   # every token the element reads
    registration:
      custom_cards: true              # true for kind: card
      get_card_size: true             # true for kind: card
```

Rules:
- A `card` must set `custom_cards` and `get_card_size` to true and document `setConfig` and `set hass`.
- `tokens` lists every key the element reads. No literal colour or size values.
- Every prop has a name, a type and `required`.

## Body sections

- `<h2 id="when-to-use">` and `<h2 id="when-not-to-use">`.
- `<h2 id="api">` Props, events and slots in tables.
- `<h2 id="tokens">` The tokens above, with the role of each.
- `<h2 id="starter-code">` Complete TypeScript with imports, `setConfig`, `set hass`, `getCardSize` and `window.customCards.push`. It must build.
- `<h2 id="states">` Loading, unavailable, unknown, error and empty, each with its wording from the lexicon.
- `<h2 id="accessibility">` Keyboard, focus, target size, accessible name.
