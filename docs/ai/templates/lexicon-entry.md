# Template: lexicon entry wording by slot

For maintainers and AI agents. Not published. Extends a record in `docs/data/ha-terminology.json`; existing fields stay.

```json
{
  "slots": {
    "card_title": "Front door",
    "state_line": "Unlocked since {since}",
    "hint": "Lock it before you leave.",
    "error_banner": "Front door status is unavailable. Check the lock's connection.",
    "accessible_name": "Front door, unlocked"
  },
  "format": {
    "timestamp": "Day and time in the household locale",
    "unit": "Unit after a space",
    "rounding": "Whole numbers unless the sensor reports tenths"
  }
}
```

Rules:
- Every slot is final wording, not a pattern for a person to finish, except the named placeholders `{value}`, `{unit}` and `{since}`.
- `state_line` must be filled for every raw state in the record.
- Wording follows the Writing guide and both A to Z pages, in British English.
