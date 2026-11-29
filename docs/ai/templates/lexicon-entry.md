# Template: lexicon entry wording by slot

For maintainers and AI agents. Not published. Extends a record in `docs/data/ha-terminology.json` (`native_values` first); existing fields stay.

```json
{
  "slots": {
    "state_line": "Unlocked since {since}",
    "accessible_name": "{name}, unlocked",
    "hint": "Lock it before you leave.",
    "error_banner": "{name} did not lock. Check that it is closed."
  }
}
```

Slots:
- `state_line` (required): the words shown beside the entity name for this state.
- `accessible_name` (required): the words a screen reader announces for the entity in this state.
- `hint` (optional): one line of next-step help, only where the state needs action.
- `error_banner` (optional): banner wording, only for states that are faults.

Placeholders: `{name}`, `{value}`, `{unit}` and `{since}`. Nothing else.

Rules:
- Every slot is final wording, not a pattern for a person to finish, except the named placeholders.
- Never state that a device changed. Use the meanings in the Writing guide's states and errors page.
- Wording follows the Writing guide and both A to Z pages, in British English.
- `node scripts/check-templates.mjs` validates every record that has `slots`.
