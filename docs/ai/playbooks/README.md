# Playbooks

For maintainers and AI agents. Not published. Pick the playbook that matches the task; each one ends with the checks to run.

| Playbook | Use it when |
| --- | --- |
| [A: build the theme and bundle](a-build-theme-and-bundle.md) | You change tokens, the companion module or the lighting card, or prepare a release package |
| [B: create a custom card](b-create-custom-card.md) | You add a card or primitive (Layer 3) |
| [C: override a native element](c-override-native-element.md) | You restyle a Home Assistant element (Layer 2) |
| [D: repair after a Home Assistant update](d-repair-after-core-update.md) | A Core or frontend release may have broken a documented override |

Shared rules: read `CLAUDE.md` first, finish with `docs/ai/definition-of-done.md`, and never edit the files listed in `.claude/protected-baseline.json` or in `historical_files` of `docs/data/naming-inventory.json`.
