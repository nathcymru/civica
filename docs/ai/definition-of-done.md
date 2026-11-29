# Definition of done

This file is for maintainers and AI agents. It is not published on the site.

A card, override, pattern or page is not complete until every item passes. Record the evidence in the pull request description.

1. **Tokens.** No literal colour, size, radius, shadow or font value where a `--civica-*` or native key exists. Checks: `npm run check:colours`; review dimensions by hand until a scan exists.
2. **Layer 2 overrides.** Each override states its tier (native variable, `card-mod`, or unsupported), the full Shadow DOM path in order, the injected CSS, the Home Assistant Core version it was verified on, and that its selectors are narrow.
3. **Layer 3 cards.** `setConfig`, `set hass`, `getCardSize` and `window.customCards` registration are present. Props, events, slots and consumed tokens are documented. The starter code builds (`npm run build`, `npm run typecheck`).
4. **Wording.** Every visible string follows the writing guide and both A to Z pages, uses British English, writes "Civica" with a capital C, and names no outside source. Check: `npm run check:content`.
5. **States.** Loading, unavailable, unknown, error and empty states are specified. None shows a raw state value.
6. **Accessibility.** Keyboard operation, visible focus, 44px touch targets, 4.5:1 text contrast, accessible names, and no meaning carried by colour alone.
7. **Evidence.** Any claim that a page matches a reference is backed by measurements and screenshots of both at 1280px and 320px.
8. **Repository.** Hashes refreshed to a fixed point, no protected or historical file edited, `npm run check` passes, at most 6 pages per pull request.
9. **Review.** The editor agent has reviewed the work; its author has not approved it.
