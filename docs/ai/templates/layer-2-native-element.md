# Template: Layer 2 native element page

For maintainers and AI agents. Not published. Use on a component page whose origin is "Home Assistant" and that records an override.

Keep the existing headings and ids: `purpose`, `anatomy`, `variants`, `usage`, `limits`, `examples`. Add the sections below between `variants` and `usage`.

## Front matter (under `component:`)

```yaml
component:
  parent: "Control circular slider"
  origins: ["Home Assistant"]
  native:
    tag: ha-control-circular-slider
    tier: card-mod            # native-variable | card-mod | unsupported
    keys: [primary-color]     # theme keys that reach the element; may be empty
    scope: card-mod-card-yaml # card-mod-card-yaml | card-mod-more-info-yaml | card-mod-root-yaml | companion-module | none
    shadow_path:              # ordered; write "$" for each shadow boundary crossed
      - ha-card
      - hui-thermostat-card
      - ha-state-control-climate-temperature
      - "$"
      - ha-control-circular-slider
      - "$"
      - svg
    verified:
      core: "2026.11.0"       # Home Assistant Core release the selector was tested on
      frontend_commit: "e32bc0696ebefde323f5b791269ad0c57f3f99d9"
      date: "2026-11-29"
      method: live            # live | source
    performance: "One element selector per card; no wildcards."
    alternative: ""           # required when tier is unsupported
```

Rules:
- `tier: native-variable` needs `keys` and no `shadow_path`.
- `tier: card-mod` needs `scope`, `shadow_path`, `verified` and `performance`.
- `tier: unsupported` needs `alternative` and no CSS.
- Never record a version that was not tested.

## Body sections

- `<h2 id="override">` What the override changes and what it cannot change.
- The exact injected CSS in one code block, using tokens only.
- `<h2 id="performance">` Selector breadth, observer cost, and why the selector is narrow.
- `<h2 id="after-an-update">` What to re-check after a Home Assistant update, and which file records the new version.
