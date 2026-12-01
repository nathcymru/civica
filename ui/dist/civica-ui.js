var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// design-system/palettes.json
var palettes_default;
var init_palettes = __esm({
  "design-system/palettes.json"() {
    palettes_default = {
      schemaVersion: 2,
      brand: "civica",
      defaultPalette: "blue",
      source: "GOV.UK Brand Guidelines web and app palettes (https://brand.design-system.service.gov.uk/colour/web/), read 2026-11-18. Values are taken from docs/data/govuk-brand-colours.json.",
      selection: "Theme colours are the GOV.UK primary colours whose contrast with white text is at least 4.5:1: blue, green, teal, purple, magenta, red and black. Brown (4.40:1), orange and yellow are excluded. Owner decision, 2026-11-18.",
      colourSpace: "sRGB",
      darkModeNote: "Dark mode uses neutral dark surfaces and lighter interactive tints derived from the selected colour; the selected colour stays the brand header colour.",
      palettes: [
        {
          id: "blue",
          name: "Blue",
          govukColour: "blue",
          govukName: "Primary blue",
          primary: {
            hex: "#1D70B8",
            rgb: [
              29,
              112,
              184
            ]
          }
        },
        {
          id: "green",
          name: "Green",
          govukColour: "green",
          govukName: "Primary green",
          primary: {
            hex: "#0F7A52",
            rgb: [
              15,
              122,
              82
            ]
          }
        },
        {
          id: "teal",
          name: "Teal",
          govukColour: "teal",
          govukName: "Primary teal",
          primary: {
            hex: "#158187",
            rgb: [
              21,
              129,
              135
            ]
          }
        },
        {
          id: "purple",
          name: "Purple",
          govukColour: "purple",
          govukName: "Primary purple",
          primary: {
            hex: "#54319F",
            rgb: [
              84,
              49,
              159
            ]
          }
        },
        {
          id: "magenta",
          name: "Magenta",
          govukColour: "magenta",
          govukName: "Primary magenta",
          primary: {
            hex: "#CA357C",
            rgb: [
              202,
              53,
              124
            ]
          }
        },
        {
          id: "red",
          name: "Red",
          govukColour: "red",
          govukName: "Primary red",
          primary: {
            hex: "#CA3535",
            rgb: [
              202,
              53,
              53
            ]
          }
        },
        {
          id: "black",
          name: "Black",
          govukColour: "black",
          govukName: "Black",
          primary: {
            hex: "#0B0C0C",
            rgb: [
              11,
              12,
              12
            ]
          }
        }
      ]
    };
  }
});

// ui/src/theme-settings.ts
function selectedVariant(hass) {
  const name = hass?.themes?.theme || hass?.selectedTheme?.theme || hass?.themes?.default_theme;
  const lower = name?.toLowerCase();
  const palette = palettes_default.palettes.find((item) => lower === themeName(item.name).toLowerCase());
  if (palette) return { palette };
  const defaultPalette = palettes_default.palettes.find((item) => item.id === palettes_default.defaultPalette);
  return lower === "govuk" ? { palette: defaultPalette } : void 0;
}
var themeName, CSS2, CivicaThemeSettings, registry;
var init_theme_settings = __esm({
  "ui/src/theme-settings.ts"() {
    init_palettes();
    themeName = (name) => `Civica ${name}`;
    CSS2 = `
:host { display:block; font-family:var(--ha-font-family-body, Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif); font-size:var(--civica-font-size-body, 19px); line-height:1.5; color:var(--primary-text-color); }
* { box-sizing:border-box; }
section { margin:20px 0; padding:20px 0 0; border-top:1px solid var(--civica-border-quiet, var(--divider-color)); background:var(--card-background-color, white); }
h2 { margin:0 0 16px; font-size:var(--civica-font-size-heading, 22px); line-height:1.45; }
p { max-width:65ch; line-height:1.5; margin:12px 0; }
label { display:block; font-weight:700; margin-bottom:8px; }
select { font:inherit; color:inherit; background:var(--input-fill-color, white); border:var(--ha-border-width-md, 2px) solid var(--primary-text-color); border-radius:0; min-height:44px; width:100%; max-width:28rem; padding:6px; }
select:focus-visible { outline:var(--ha-border-width-lg, 3px) solid var(--civica-focus-background, var(--ha-color-focus)); outline-offset:2px; box-shadow:0 0 0 5px var(--civica-focus-text, var(--primary-text-color)); }
.hint { font-size:var(--civica-font-size-small, 16px); color:var(--secondary-text-color); }
[role=status] { font-size:var(--civica-font-size-small, 16px); min-height:1.5em; }
@media(forced-colors:active) { select:focus-visible { outline-color:Highlight; box-shadow:none; } }
`;
    CivicaThemeSettings = class extends HTMLElement {
      current;
      timer;
      select;
      status;
      stateKey = "";
      getCardSize() {
        return 4;
      }
      setConfig(_config) {
      }
      set hass(value) {
        this.current = value;
        this.sync();
      }
      get hass() {
        return this.current;
      }
      constructor() {
        super();
        const root = this.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = CSS2;
        const section = document.createElement("section");
        section.setAttribute("aria-labelledby", "title");
        const title = document.createElement("h2");
        title.id = "title";
        title.textContent = "Civica colours";
        const label = document.createElement("label");
        label.htmlFor = "palette";
        label.textContent = "Theme colour";
        this.select = document.createElement("select");
        this.select.id = "palette";
        this.select.setAttribute("aria-describedby", "hint");
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Choose a theme colour";
        placeholder.disabled = true;
        this.select.append(placeholder);
        for (const p of palettes_default.palettes) {
          const option = document.createElement("option");
          option.value = p.id;
          option.textContent = p.name;
          this.select.append(option);
        }
        const hint = document.createElement("p");
        hint.id = "hint";
        hint.className = "hint";
        hint.textContent = "Changes the header, buttons and highlights. Chart, map, error and success colours stay the same. Your light, dark or automatic mode stays the same.";
        this.status = document.createElement("p");
        this.status.setAttribute("role", "status");
        this.status.setAttribute("aria-live", "polite");
        section.append(title, label, this.select, hint, this.status);
        root.append(style, section);
        this.select.addEventListener("change", () => this.apply());
        this.sync();
      }
      connectedCallback() {
        clearInterval(this.timer);
        this.refresh();
        this.timer = setInterval(() => this.refresh(), 750);
      }
      disconnectedCallback() {
        clearInterval(this.timer);
      }
      refresh() {
        const app = document.querySelector("home-assistant");
        if (app?.hass) this.hass = app.hass;
      }
      sync() {
        if (!this.select) return;
        const loading = !this.current?.themes?.themes;
        const available = this.current?.themes?.themes || {};
        const variant = selectedVariant(this.current);
        const recovery = this.current?.config?.safe_mode || this.current?.config?.recovery_mode;
        const key = `${loading}|${recovery}|${this.current?.selectedTheme?.theme}|${this.current?.themes?.theme}|${Object.keys(available).join("|")}`;
        if (this.stateKey === key) return;
        this.stateKey = key;
        const hasAll = palettes_default.palettes.every((p) => themeName(p.name) in available);
        this.select.disabled = !hasAll || Boolean(recovery);
        this.select.value = variant?.palette.id || "";
        this.status.textContent = recovery ? "Colour controls are unavailable in safe or recovery mode." : loading ? "Colour settings are loading." : !hasAll ? "Install all Civica themes and reload themes to use these controls." : variant ? `${variant.palette.name} theme colour selected.` : "Choose a theme colour to use Civica colours.";
      }
      apply() {
        const palette = palettes_default.palettes.find((p) => p.id === this.select.value);
        if (!palette || this.current?.config?.safe_mode || this.current?.config?.recovery_mode) return;
        const theme = themeName(palette.name);
        if (!this.current?.themes?.themes?.[theme]) {
          this.status.textContent = "This theme is unavailable. Reload themes and try again.";
          return;
        }
        this.dispatchEvent(new CustomEvent("settheme", {
          detail: { theme, primaryColor: void 0, accentColor: void 0 },
          bubbles: true,
          composed: true
        }));
        this.status.textContent = `${palette.name} theme colour selected.`;
      }
    };
    if (!customElements.get("civica-theme-settings")) customElements.define("civica-theme-settings", CivicaThemeSettings);
    registry = window;
    registry.customCards ||= [];
    if (!registry.customCards.some((c) => c.type === "civica-theme-settings")) registry.customCards.push({ type: "civica-theme-settings", name: "Civica colours", description: "Choose the theme colour for Civica." });
  }
});

// ui/src/sidebar-badges.ts
function updateBadges(root, active = true) {
  const restore2 = (badge, original) => {
    badge.removeAttribute("data-civica-count");
    if (original === null) badge.removeAttribute("aria-hidden");
    else badge.setAttribute("aria-hidden", original);
  };
  for (const [oldRoot, state] of states) {
    if (active && oldRoot.host.isConnected) continue;
    state.observer.disconnect();
    for (const [badge, original] of state.originals) {
      restore2(badge, original);
    }
    oldRoot.querySelectorAll(".civica-count-description").forEach((node) => node.remove());
    states.delete(oldRoot);
  }
  if (!active || !root || states.has(root)) return;
  const originals = /* @__PURE__ */ new Map();
  const sync = () => {
    for (const [badge, original] of originals) {
      if (!badge.isConnected || !root.contains(badge) || !/^\d+\+?$/.test(badge.textContent?.trim() || "")) {
        restore2(badge, original);
        originals.delete(badge);
      }
    }
    for (const item of root.querySelectorAll("ha-list-item-button")) {
      const badges = [...item.querySelectorAll(".badge")];
      const source = badges.map((el) => el.textContent?.trim() || "").find((text2) => /^\d+\+?$/.test(text2));
      const count = source ? Number.parseInt(source, 10) : 0;
      for (const badge of badges) {
        if (!/^\d+\+?$/.test(badge.textContent?.trim() || "")) continue;
        if (!originals.has(badge)) originals.set(badge, badge.getAttribute("aria-hidden"));
        const display = count <= 0 ? "" : count >= 99 ? "99+" : String(count);
        if (badge.dataset.civicaCount !== display) badge.dataset.civicaCount = display;
        if (badge.getAttribute("aria-hidden") !== "true") badge.setAttribute("aria-hidden", "true");
      }
      const headline = item.querySelector(".item-text");
      let description = item.querySelector(".civica-count-description");
      if (!count || !headline) {
        description?.remove();
        continue;
      }
      if (!description) {
        description = document.createElement("span");
        description.className = "civica-count-description";
        headline.append(description);
      }
      const text = ` (${count >= 99 ? "99 or more" : count} ${count === 1 ? "item needs" : "items need"} attention)`;
      if (description.textContent !== text) description.textContent = text;
    }
  };
  const observer = new MutationObserver(sync);
  states.set(root, { observer, originals });
  sync();
  observer.observe(root, { subtree: true, childList: true, characterData: true });
}
var states, badgeStyles;
var init_sidebar_badges = __esm({
  "ui/src/sidebar-badges.ts"() {
    states = /* @__PURE__ */ new Map();
    badgeStyles = `
ha-list-item-button .badge[data-civica-count] {
  background:var(--civica-notification-badge-background,#ca3535);
  color:var(--civica-notification-badge-color,#fff);
  /* The source text has zero size. Resolve MOJ's em geometry against the
     visible count font, otherwise 10em becomes a square zero-pixel radius. */
  border-radius:calc(var(--civica-notification-badge-font-size,16px) * 10);
  font-size:0; line-height:0; font-weight:700;
  min-width:0; min-height:0;
  padding:1px calc(var(--civica-notification-badge-font-size,16px) * .25) 0;
  margin-left:calc(var(--civica-notification-badge-font-size,16px) * .5);
  outline:var(--civica-notification-badge-outline,4px solid #ca3535);
  /* The outline offset must use the visible font size, not the hidden source. */
  outline-offset:calc(var(--civica-notification-badge-font-size,16px) * -.1);
  text-align:center; box-sizing:content-box;
}
ha-list-item-button .badge[data-civica-count]::after {
  content:attr(data-civica-count); display:inline-block;
  font-size:var(--civica-notification-badge-font-size,16px);
  font-weight:var(--civica-notification-badge-font-weight,700);
  line-height:var(--civica-notification-badge-line-height,1.25);
  min-width:var(--civica-notification-badge-min-width,.75em);
  min-height:var(--civica-notification-badge-min-height,1.25em);
}
ha-list-item-button .badge[data-civica-count=""] { display:none; }
:host([expanded]) ha-list-item-button .badge[slot="start"],
:host(:not([expanded])) ha-list-item-button .badge[slot="end"] { display:none; }
:host(:not([expanded])) ha-list-item-button .badge[slot="start"] { left:22px; top:0; margin-left:0; }
.civica-count-description { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; border:0; }
@media(forced-colors:active) { ha-list-item-button .badge[data-civica-count] { background:Canvas; color:CanvasText; outline-color:CanvasText; } }
`;
  }
});

// ui/src/legacy-card-styles.ts
var base, controls, appliances, collection, gasSafety, LEGACY_CARD_STYLES;
var init_legacy_card_styles = __esm({
  "ui/src/legacy-card-styles.ts"() {
    base = `
:host { display: block; min-width: 0; color: var(--primary-text-color); font-family: var(--ha-font-family-body, Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif); font-size: var(--civica-font-size-body, 19px); line-height: 1.5; }
:host *, :host *::before, :host *::after { box-sizing: border-box; }
:host ha-card { border: 1px solid var(--divider-color); border-radius: 0; background: var(--card-background-color); color: var(--primary-text-color); box-shadow: none; }
:host h2 { font-size: var(--civica-font-size-heading, 22px); line-height: 1.45; font-weight: 700; letter-spacing: normal; }
:host h3 { font-size: var(--civica-font-size-body, 19px); line-height: 1.3; font-weight: 700; letter-spacing: normal; }
:host ha-icon { --mdc-icon-size: 24px; }
:host a { color: var(--link-color); text-decoration: underline; text-underline-offset: .16em; }
:host a:hover { text-decoration-thickness: 3px; }
:host [hidden] { display: none; }
`;
    controls = (button, summary) => `
${button} { min-width: 44px; min-height: 44px; padding: 8px 10px 7px; border: 2px solid transparent; border-radius: 0; background: var(--secondary-background-color); color: var(--primary-text-color); box-shadow: 0 2px 0 color-mix(in srgb, var(--primary-text-color) 41%, var(--secondary-background-color)); font: inherit; font-size: var(--civica-font-size-body, 19px); font-weight: 400; line-height: 1.3; text-transform: none; letter-spacing: normal; white-space: normal; overflow-wrap: anywhere; text-decoration: none; }
${button}:hover { background: color-mix(in srgb, var(--primary-text-color) 10%, var(--secondary-background-color)); filter: none; text-decoration: none; }
${button}:focus-visible { outline: 3px solid transparent; border-color: var(--ha-color-focus); background: var(--ha-color-focus); color: var(--civica-focus-text, var(--black-color)); box-shadow: 0 2px 0 var(--civica-focus-text, var(--black-color)); }
${summary} { width: fit-content; max-width: 100%; min-height: 44px; color: var(--link-color); font-size: var(--civica-font-size-small, 16px); line-height: 1.5; list-style: none; text-decoration: underline; text-underline-offset: .16em; }
${summary}::-webkit-details-marker { display: none; }
${summary}::before { content: ''; display: inline-block; flex: 0 0 12px; width: 12px; height: 14px; margin-inline-end: 8px; background: currentColor; clip-path: polygon(0 0, 100% 50%, 0 100%); vertical-align: middle; }
:host details[open] > summary::before { clip-path: polygon(0 10%, 100% 10%, 50% 90%); }
${summary}:focus-visible, :host a:not(.gs-button):not(footer a):focus-visible { outline: 3px solid transparent; background: var(--ha-color-focus); color: var(--civica-focus-text, var(--black-color)); box-shadow: 0 -2px 0 var(--ha-color-focus), 0 4px 0 var(--civica-focus-text, var(--black-color)); text-decoration: none; }
@media (forced-colors: active) { ${button} { border-color: ButtonText; } ${button}:focus-visible, ${summary}:focus-visible { outline: 3px solid Highlight; } ${summary}::before { background: LinkText; } }
`;
    appliances = `${base}
${controls(":host button", ":host summary")}
:host .wrap { padding: 20px; }
:host .header { flex-wrap: wrap; gap: 10px 15px; }
:host .header > div, :host .hero > div { min-width: 0; }
:host .brand, :host .room, :host .eyebrow, :host .subtitle, :host .battery-label, :host .remaining small, :host .metrics dt, :host .metrics dd, :host .footer p, :host .detail-row, :host .note, :host .raw, :host .warning, :host .setting label, :host .setting small, :host .action-notice, :host .feedback, :host .action-help { font-size: var(--civica-font-size-small, 16px); line-height: 1.5; letter-spacing: normal; text-transform: none; }
:host .room { max-width: none; text-align: start; }
:host .hero, :host .dialog-body .hero { grid-template-columns: minmax(80px, 30%) minmax(0, 1fr); gap: 15px; margin-top: 20px; padding: 0; border: 0; border-radius: 0; background: transparent; }
:host .portrait { color: var(--primary-text-color); }
:host .status, :host .unavailable .status, :host .dialog-body .status { font-size: var(--civica-font-size-heading, 22px); line-height: 1.45; font-weight: 700; letter-spacing: normal; }
:host .battery-label strong { font-size: var(--civica-font-size-small, 16px); font-weight: 700; }
:host .battery-track { border-radius: 0; }
:host .remaining { font-size: var(--civica-font-size-body, 19px); line-height: 1.3; }
:host .metrics { margin-top: 15px; gap: 10px 15px; }
:host .metrics dd { font-weight: 700; }
:host .warning { padding: 10px 0 10px 15px; border: 0; border-inline-start: 5px solid var(--warning-color); border-radius: 0; background: transparent; align-items: flex-start; }
:host .warning ha-icon { flex: 0 0 24px; --mdc-icon-size: 24px; }
:host button ha-icon { --mdc-icon-size: 24px; flex: 0 0 24px; }
:host .action-row { gap: 15px; margin-top: 20px; }
:host .action-row .primary { background: var(--primary-color); color: var(--text-primary-color); }
:host .action-row .primary:hover { background: var(--civica-action-hover, var(--dark-primary-color)); }
:host .action-row .primary:focus-visible { background: var(--ha-color-focus); color: var(--civica-focus-text, var(--black-color)); }
:host .detail-row { flex-wrap: wrap; gap: 5px 15px; padding-block: 10px; border-bottom-color: var(--divider-color); }
:host .detail-row strong { font-weight: 700; overflow-wrap: anywhere; }
:host .setting select { min-height: 44px; border: 2px solid var(--primary-text-color); border-radius: 0; background: var(--card-background-color); color: var(--primary-text-color); font-size: var(--civica-font-size-small, 16px); }
:host .setting select:focus-visible { outline: 3px solid var(--ha-color-focus); outline-offset: 0; box-shadow: inset 0 0 0 2px var(--primary-text-color); }
:host .appliance-dialog { border: 1px solid var(--divider-color); border-radius: 0; background: var(--card-background-color); box-shadow: none; overflow-y: auto; }
:host .appliance-dialog::backdrop { background: color-mix(in srgb, var(--black-color) 60%, transparent); }
:host .dialog-header { padding: 20px; border-bottom-color: var(--divider-color); background: var(--card-background-color); flex-wrap: wrap; }
:host .dialog-header h2 { font-size: var(--civica-font-size-heading, 22px); }
:host .dialog-body { padding: 20px; }
:host .dialog-body .hero { margin-top: 0; }
:host .dialog-body h3 { margin-top: 30px; font-size: var(--civica-font-size-body, 19px); font-weight: 700; }
:host .dialog-body .metrics dt, :host .dialog-body .metrics dd, :host .dialog-body .detail-row, :host .dialog-body .note { font-size: var(--civica-font-size-small, 16px); }
:host .dialog-footer { padding: 0 20px 20px; }
@container (max-width: 300px) { :host .hero, :host .dialog-body .hero { grid-template-columns: minmax(0, 1fr); } :host .portrait, :host .dialog-body .portrait { max-height: 125px; } }
@container (max-width: 370px) { :host .setting { grid-template-columns: minmax(0, 1fr); } :host .setting button { justify-self: start; } }
`;
    collection = `${base}
${controls(":host footer a", ":host summary")}
:host ha-card { padding: 20px; }
:host header { gap: 15px; }
:host header > div { min-width: 0; }
:host h2 { margin-block: 5px; overflow-wrap: anywhere; }
:host .kicker, :host .sub, :host .label, :host .caption, :host .hint, :host .empty p, :host details { font-size: var(--civica-font-size-small, 16px); line-height: 1.5; text-transform: none; letter-spacing: normal; }
:host .kicker, :host .label { font-weight: 700; }
:host .calendar-icon { width: 24px; height: 24px; margin-top: 2px; border: 0; border-radius: 0; color: var(--primary-text-color); }
:host .bins { margin-block: 20px; gap: 15px; }
:host .picture { border: 0; border-radius: 0; background: transparent; }
:host .picture::after, :host .combined .label::before { border-radius: 0; }
:host .empty { border: 0; border-inline-start: 5px solid var(--divider-color); border-radius: 0; padding: 0 0 0 15px; }
:host footer { flex-wrap: wrap; gap: 15px; padding-top: 15px; border-top-color: var(--divider-color); }
:host footer a [aria-hidden="true"] { display: none; }
:host details { margin-top: 15px; }
`;
    gasSafety = `${base}
${controls(":host .gs-button", ":host .gs-details summary")}
:host ha-card.gs-card { border-radius: 0; }
:host .gs-face { padding: 20px; border-top: 0; background: var(--card-background-color); color: var(--primary-text-color); }
:host .gs-header { flex-wrap: wrap; gap: 10px 15px; }
:host .gs-heading { font-size: var(--civica-font-size-heading, 22px); font-weight: 700; line-height: 1.45; letter-spacing: normal; }
:host .gs-tag { padding: 2px 8px; border: 0; border-radius: 0; background: var(--secondary-background-color); color: var(--primary-text-color); font-size: var(--civica-font-size-small, 16px); line-height: 1.5; letter-spacing: normal; text-transform: none; white-space: normal; }
:host .gs-date-area { grid-template-columns: minmax(0, 1fr) 48px; gap: 15px; margin-block: 20px; }
:host .gs-kicker, :host .gs-weekday, :host .gs-count-label, :host .gs-recorded, :host .gs-empty-copy, :host .gs-details p, :host .gs-details dl { font-size: var(--civica-font-size-small, 16px); line-height: 1.5; color: var(--secondary-text-color); letter-spacing: normal; text-transform: none; }
:host .gs-kicker { font-weight: 700; }
:host .gs-date, :host .gs-empty, :host .gs-count-number, :host .gs-card[data-state="today"] .gs-count-number { color: var(--primary-text-color); font-size: var(--civica-font-size-heading, 22px); font-weight: 700; line-height: 1.45; letter-spacing: normal; overflow-wrap: anywhere; }
:host .gs-countdown { flex-wrap: wrap; gap: 10px 15px; padding-top: 15px; border-top: 1px solid var(--divider-color); }
:host .gs-recorded { display: flex; flex-wrap: wrap; margin-left: 0; }
:host .gs-recorded svg { width: 20px; height: 20px; }
:host .gs-card[data-state="passed"] .gs-kicker { color: var(--primary-text-color); }
:host .gs-card[data-state="passed"] .gs-tag { color: var(--primary-text-color); }
:host .gs-art { width: 48px; height: 58px; color: var(--secondary-text-color); }
:host .gs-art path[fill^="url("] { fill: currentColor; }
:host .gs-art path[fill]:not([fill^="url("]) { fill: var(--card-background-color); }
:host .gs-art path[stroke] { stroke: currentColor; }
:host .gs-foot { padding: 0 20px 20px; background: var(--card-background-color); }
:host .gs-details summary { display: flex; align-items: center; }
:host .gs-details dt { font-weight: 700; }
:host .gs-details a { color: var(--link-color); }
:host .gs-actions { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 15px; margin-top: 15px; }
:host .gs-button-primary { background: var(--secondary-background-color); color: var(--primary-text-color); border-color: transparent; }
@container (max-width: 370px) { :host .gs-actions { grid-template-columns: minmax(0, 1fr); } }
`;
    LEGACY_CARD_STYLES = Object.freeze({
      "pa-appliance-card": appliances,
      "home-next-collection-card": collection,
      "pa-gas-safety-card": gasSafety
    });
  }
});

// ui/src/square-corners.ts
var SQUARE_CORNER_STYLES;
var init_square_corners = __esm({
  "ui/src/square-corners.ts"() {
    SQUARE_CORNER_STYLES = {
      // The search field above the Entities, Devices, Automations and Helpers tables.
      // HA sets its 10px corner on the field itself above 871px, so the host rule is not enough.
      "hass-tabs-subpage-data-table": "ha-input-search { --ha-input-search-border-radius: 0; }",
      "ha-data-table": "ha-input-search { --ha-input-search-border-radius: 0; }",
      // The selected-state highlight behind the light power button.
      "ha-icon-button-group": ".thumb { border-radius: 0; }",
      // The icon behind each entry in Settings.
      "ha-config-navigation-list": ".icon-background { border-radius: 0; }",
      // The expand arrow of a filter or target group.
      "ha-expansion-panel": ".summary-icon { border-radius: 0; }",
      // The minus and plus buttons beside a thermostat dial draw a 50% circle.
      "ha-outlined-icon-button": "ha-button::part(base), ha-button::after { border-radius: 0; }",
      // The title of the more-info dialog sets its own 20px regular text, so the
      // dialog title keys do not reach it. It takes the card heading role instead.
      "ha-more-info-dialog": ".title { font-size: var(--civica-font-size-heading); font-weight: 700; line-height: 1.45; }",
      // Zoom buttons and attribution on a map; markers stay circles.
      "ha-map": ".maplibregl-ctrl-group, .maplibregl-ctrl-group button, .maplibregl-ctrl-attrib, .maplibregl-ctrl-attrib.maplibregl-compact, .maplibregl-ctrl-attrib-button { border-radius: 0; }"
    };
  }
});

// ui/src/energy-chart-data.ts
function readModel(host, suppliedSeries = host.data) {
  const model = { rows: [], unsupported: false, time: false, category: false, periodStart: false, chartTime: false };
  const options = object(host.options) ?? {};
  const legendItems = array(options.legend).flatMap((legend) => array(object(legend)?.data));
  for (const [index, rawSeries] of array(suppliedSeries).entries()) {
    const series = object(rawSeries);
    if (!series || !Array.isArray(series.data)) {
      model.unsupported = true;
      continue;
    }
    if (!series.data.length) continue;
    if (!["line", "bar"].includes(series.type)) {
      model.unsupported = true;
      continue;
    }
    const x = axis(options, "xAxis", series.xAxisIndex), y = axis(options, "yAxis", series.yAxisIndex);
    const time = x.type === "time";
    const category = x.type === "value" && y.type === "category";
    if (!time && !category) {
      model.unsupported = true;
      continue;
    }
    model.time ||= time;
    model.category ||= category;
    const comparison = string(series.id).startsWith("compare-");
    const name = string(series.name) || string(series.id) || `Series ${index + 1}`;
    const label = comparison ? `${name} (comparison)` : name;
    const unit = string((time ? y : x).name).trim();
    for (const rawPoint of series.data) {
      const point = object(rawPoint);
      const values2 = Array.isArray(rawPoint) ? rawPoint : point?.value;
      if (!Array.isArray(values2)) {
        model.unsupported = true;
        continue;
      }
      if (time) {
        const period = timestamp(values2[2]) ? values2[2] : values2[0];
        if (!timestamp(period)) {
          model.unsupported = true;
          continue;
        }
        model.periodStart ||= timestamp(values2[2]);
        model.chartTime ||= !timestamp(values2[2]);
        model.rows.push({ series: label, period, value: numeric(values2[1]) ? values2[1] : null, unit });
      } else {
        const key = string(values2[1]) || string(point?.name);
        if (!key) {
          model.unsupported = true;
          continue;
        }
        let device = "";
        try {
          device = string(host.sonificationLabelFormatter?.(key));
        } catch {
        }
        if (!device) {
          const legend = legendItems.find((item) => object(item)?.id === key || object(item)?.name === key);
          device = string(object(legend)?.name) || string(point?.name) || key;
        }
        model.rows.push({ series: label, category: device, value: numeric(values2[0]) ? values2[0] : null, unit });
      }
    }
  }
  return model;
}
function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== void 0) node.textContent = text;
  return node;
}
function formats(context2) {
  let locale;
  try {
    locale = new Intl.NumberFormat(context2.locale || "en-GB").resolvedOptions().locale;
  } catch {
    locale = "en-GB";
  }
  const numberLocales = {
    comma_decimal: ["en-US", "en"],
    decimal_comma: ["de", "es", "it"],
    space_comma: ["fr", "sv", "cs"],
    quote_decimal: ["de-CH"],
    none: ["en-US"],
    system: void 0
  };
  const numberLocale = context2.numberFormat && context2.numberFormat in numberLocales ? numberLocales[context2.numberFormat] : locale;
  const nativeZone = globalThis.__haNativeTimeZone;
  const localZone = [nativeZone, Intl.DateTimeFormat().resolvedOptions().timeZone].find((zone) => {
    if (!zone || /^[+-]/.test(zone)) return false;
    try {
      new Intl.DateTimeFormat(locale, { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  });
  let timeZone = (context2.timeZonePreference === "local" && localZone ? localZone : context2.timeZone || localZone) || "UTC";
  try {
    new Intl.DateTimeFormat(locale, { timeZone });
  } catch {
    timeZone = "UTC";
  }
  const hour12 = context2.timeFormat === "12" || context2.timeFormat !== "24" && new Intl.DateTimeFormat(context2.timeFormat === "system" ? void 0 : locale, { hour: "numeric" }).resolvedOptions().hour12;
  return {
    number: new Intl.NumberFormat(numberLocale, { maximumSignificantDigits: 15, ...context2.numberFormat === "none" ? { useGrouping: false } : {} }),
    timeZone,
    date: new Intl.DateTimeFormat(locale, { timeZone, year: "numeric", month: "short", day: "numeric", hour: hour12 ? "numeric" : "2-digit", minute: "2-digit", hourCycle: hour12 ? "h12" : "h23", timeZoneName: "shortOffset" })
  };
}
function render(state, force = false) {
  const model = state.projectionModel ?? readModel(state.host);
  const signature = JSON.stringify([{ ...state.context, series: void 0 }, model]);
  if (!force && signature === state.signature) return;
  const changed = signature !== state.signature;
  state.signature = signature;
  if (changed) state.page = 0;
  const { number, date, timeZone } = formats(state.context);
  state.caption.textContent = `${state.context.title} \u2014 chart values`;
  state.scope.textContent = `Values supplied to this chart for the selected period, including series hidden with the legend. Zoom does not change this table.${model.time ? ` Times are shown in ${timeZone}. Where a period start is supplied, that original time is shown.` : ""} Missing values are shown as \u201CNot available\u201D. This is not a record of every meter reading.`;
  state.message.textContent = model.unsupported ? "Some series use a format this table cannot display. Use the native chart and its controls for those series." : model.rows.length ? "" : "No chart values are available for the selected period.";
  state.message.hidden = !state.message.textContent;
  state.table.hidden = model.rows.length === 0;
  state.table.parentElement.hidden = model.rows.length === 0;
  const headers = state.table.tHead.rows[0];
  headers.cells[1].textContent = model.time && model.category ? "Time or device" : model.category ? "Device" : model.periodStart && model.chartTime ? "Time or period start" : model.periodStart ? "Period start" : "Time";
  state.body.replaceChildren();
  const start = state.page * PAGE_SIZE;
  for (const row of model.rows.slice(start, start + PAGE_SIZE)) {
    const tr = element("tr");
    const name = element("th", row.series);
    name.scope = "row";
    const location2 = element("td", row.period === void 0 ? row.category : date.format(row.period));
    const value = element("td", row.value === null ? "Not available" : number.format(row.value));
    value.className = "number";
    tr.append(name, location2, value, element("td", row.unit || "Not supplied"));
    state.body.append(tr);
  }
  const end = Math.min(start + PAGE_SIZE, model.rows.length);
  state.status.textContent = model.rows.length ? `Rows ${number.format(start + 1)} to ${number.format(end)} of ${number.format(model.rows.length)}` : "";
  state.previous.disabled = state.page === 0;
  state.next.disabled = end >= model.rows.length;
  state.previous.hidden = state.next.hidden = model.rows.length <= PAGE_SIZE;
}
function updateEnergyChartData(host, context2) {
  if (!host.parentNode) return;
  let state = states2.get(host);
  if (!state) {
    const section = element("section");
    section.className = "civica-energy-data";
    section.dataset.civicaEnergyData = "";
    const root = section.attachShadow({ mode: "open" });
    const style = element("style", CSS3);
    const details = element("details"), summary2 = element("summary", "View data");
    const scope = element("p"), message = element("p");
    const region = element("div");
    region.className = "table-region";
    region.tabIndex = 0;
    region.setAttribute("role", "region");
    const table = element("table"), caption = element("caption");
    table.append(caption);
    const headers = table.createTHead().insertRow();
    for (const title of ["Series", "Period start", "Value", "Unit"]) {
      const th = element("th", title);
      th.scope = "col";
      headers.append(th);
    }
    headers.cells[2].className = "number";
    const body = table.createTBody();
    region.append(table);
    const pagination = element("div");
    pagination.className = "pagination";
    const previous = element("button", "Previous rows"), next = element("button", "Next rows");
    previous.type = next.type = "button";
    const status = element("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    pagination.append(previous, status, next);
    details.append(summary2, scope, message, region, pagination);
    root.append(style, details);
    state = { section, details, caption, scope, message, table, body, status, previous, next, host, context: context2, page: 0, signature: "" };
    const entry = state;
    details.addEventListener("toggle", () => {
      if (details.open) render(entry, true);
    });
    previous.addEventListener("click", () => {
      if (entry.page > 0) {
        entry.page--;
        render(entry, true);
      }
    });
    next.addEventListener("click", () => {
      if (!next.disabled) {
        entry.page++;
        render(entry, true);
      }
    });
    states2.set(host, state);
  }
  state.context = context2;
  state.projectionModel = context2.series === void 0 ? void 0 : readModel(host, context2.series);
  const summary = state.details.querySelector("summary");
  summary.setAttribute("aria-label", `View data for ${context2.title}`);
  state.section.shadowRoot.querySelector(".table-region").setAttribute("aria-label", `${context2.title} data table \u2014 scroll to see all columns`);
  if (state.section.previousSibling !== host) host.after(state.section);
  if (state.details.open) render(state);
}
function removeEnergyChartData(host) {
  states2.get(host)?.section.remove();
  states2.delete(host);
}
var states2, PAGE_SIZE, object, array, string, numeric, timestamp, axis, CSS3;
var init_energy_chart_data = __esm({
  "ui/src/energy-chart-data.ts"() {
    states2 = /* @__PURE__ */ new WeakMap();
    PAGE_SIZE = 100;
    object = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : void 0;
    array = (value) => Array.isArray(value) ? value : value === void 0 || value === null ? [] : [value];
    string = (value) => typeof value === "string" ? value : "";
    numeric = (value) => typeof value === "number" && Number.isFinite(value);
    timestamp = (value) => numeric(value) && !Number.isNaN(new Date(value).getTime());
    axis = (options, name, index) => object(array(options[name])[index ?? 0]) ?? {};
    CSS3 = `
:host { display: block; min-width: 0; margin-top: 20px; color: var(--primary-text-color); font: var(--civica-font-size-small, 16px)/1.5 var(--ha-font-family-body, Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif); }
* { box-sizing: border-box; }
summary { width: fit-content; max-width: 100%; min-height: 44px; padding-block: 10px; color: var(--link-color); cursor: pointer; list-style: none; text-decoration: underline; text-underline-offset: .16em; }
summary::-webkit-details-marker { display: none; }
summary::before { content: ''; display: inline-block; width: 12px; height: 14px; margin-inline-end: 10px; background: currentColor; clip-path: polygon(0 0, 100% 50%, 0 100%); vertical-align: middle; }
details[open] > summary::before { clip-path: polygon(0 10%, 100% 10%, 50% 90%); }
summary:focus-visible { outline: 3px solid transparent; background: var(--ha-color-focus); color: var(--civica-focus-text, var(--black-color)); box-shadow: 0 -2px 0 var(--ha-color-focus), 0 4px 0 var(--civica-focus-text, var(--black-color)); text-decoration: none; }
p { margin: 10px 0 15px; }
.table-region { max-width: 100%; max-height: min(60vh, 480px); overflow: auto; }
.table-region:focus-visible { outline: 3px solid var(--ha-color-focus); outline-offset: 2px; }
table { width: 100%; min-width: 520px; border-collapse: collapse; font: inherit; }
caption { padding-block: 10px; text-align: start; font-weight: 700; }
th, td { padding: 10px 15px 10px 0; border-bottom: 1px solid var(--divider-color); vertical-align: top; text-align: start; overflow-wrap: anywhere; }
thead th { font-weight: 700; }
.number { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pagination { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 15px; margin-top: 15px; }
.pagination p { margin: 0; }
button { min-width: 44px; min-height: 44px; padding: 8px 10px 7px; border: 2px solid transparent; border-radius: 0; color: var(--primary-text-color); background: var(--secondary-background-color); box-shadow: 0 2px 0 color-mix(in srgb, var(--primary-text-color) 41%, var(--secondary-background-color)); font: inherit; cursor: pointer; }
button:hover { background: color-mix(in srgb, var(--primary-text-color) 10%, var(--secondary-background-color)); }
button:disabled { opacity: .5; cursor: default; }
button:focus-visible { outline: 3px solid transparent; border-color: var(--ha-color-focus); color: var(--civica-focus-text, var(--black-color)); background: var(--ha-color-focus); box-shadow: 0 2px 0 var(--civica-focus-text, var(--black-color)); }
[hidden] { display: none; }
@media (forced-colors: active) { button { border-color: ButtonText; } summary:focus-visible, button:focus-visible, .table-region:focus-visible { outline: 3px solid Highlight; } }
`;
  }
});

// design-system/chart-colours.json
var chart_colours_default;
var init_chart_colours = __esm({
  "design-system/chart-colours.json"() {
    chart_colours_default = {
      schemaVersion: 2,
      algorithmVersion: "govuk-categorical-v1",
      reviewedOn: "2026-11-18",
      purpose: "Categorical chart colours for Home Assistant charts, taken unchanged from the GOV.UK Brand Guidelines chart palette. The same colours are used in light and dark mode. Each identity also gets a fill pattern, line dash and marker, because six colours cannot tell every series apart.",
      source: {
        url: "https://brand.design-system.service.gov.uk/colour/charts/",
        licence: "Open Government Licence v3.0, Crown copyright",
        read_on: "2026-11-18",
        record: "docs/data/govuk-brand-colours.json"
      },
      categorical: [
        {
          id: "blue",
          name: "Primary blue",
          hex: "#1D70B8"
        },
        {
          id: "blue-shade-50",
          name: "Blue shade 50%",
          hex: "#0F385C"
        },
        {
          id: "magenta",
          name: "Primary magenta",
          hex: "#CA357C"
        },
        {
          id: "purple-tint-25",
          name: "Purple tint 25%",
          hex: "#7F65B7"
        },
        {
          id: "teal-tint-25",
          name: "Teal tint 25%",
          hex: "#50A1A5"
        },
        {
          id: "orange-tint-25",
          name: "Orange tint 25%",
          hex: "#F7996A"
        }
      ],
      axesAndLines: {
        id: "black-tint-80",
        name: "Black tint 80%",
        hex: "#CECECE"
      },
      labels: {
        light: {
          id: "black",
          name: "Black",
          hex: "#0B0C0C"
        },
        dark: {
          id: "white",
          name: "White",
          hex: "#FFFFFF",
          note: "GOV.UK gives no dark-mode chart guidance. Labels and the total consumption line use White on dark surfaces so they stay readable; this is a civica adaptation."
        }
      },
      identity: "Trimmed NFC Unicode string, case-sensitive. Named energy roles have a fixed colour and pattern. Other keys use FNV-1a over UTF-16 code units followed by a 32-bit avalanche, which picks one of the six colours and one of the patterns, line dashes and markers. A recognised role followed by a colon and meter ID, such as gas:meter-two, keeps the role colour and takes its pattern, dash and marker from the key. No series count, order, visibility, theme colour or random input is used, so a series keeps its style when others are added, hidden or reordered.",
      roles: {
        "grid-consumption": {
          colour: "blue",
          pattern: "solid",
          index: 0
        },
        gas: {
          colour: "magenta",
          pattern: "solid",
          index: 1
        },
        "non-fossil": {
          colour: "teal-tint-25",
          pattern: "diagonal",
          index: 2
        },
        "grid-return": {
          colour: "blue-shade-50",
          pattern: "solid",
          index: 3
        },
        solar: {
          colour: "orange-tint-25",
          pattern: "solid",
          index: 4
        },
        water: {
          colour: "teal-tint-25",
          pattern: "solid",
          index: 5
        },
        "battery-in": {
          colour: "purple-tint-25",
          pattern: "solid",
          index: 6
        },
        "battery-out": {
          colour: "purple-tint-25",
          pattern: "reverse-diagonal",
          index: 7
        },
        consumption: {
          colour: "labels",
          pattern: "solid",
          index: 8
        }
      },
      patterns: [
        "solid",
        "diagonal",
        "reverse-diagonal",
        "cross",
        "horizontal",
        "vertical",
        "dots"
      ],
      lineDashes: [
        [],
        [
          6,
          3
        ],
        [
          2,
          3
        ],
        [
          8,
          3,
          2,
          3
        ],
        [
          12,
          4
        ],
        [
          4,
          2,
          1,
          2
        ],
        [
          1,
          3
        ]
      ],
      symbols: [
        "circle",
        "rect",
        "triangle",
        "diamond",
        "roundRect",
        "emptyCircle",
        "emptyTriangle"
      ],
      themeSlots: "The theme defines civica-chart-1 to civica-chart-24 for consumers that accept only numbered variables. Slots 1 to 9 are the energy role colours in role index order (slot 9 is total consumption); slots 10 to 24 repeat the six categorical colours in GOV.UK order.",
      exampleKeys: [
        {
          key: "sensor.washing_machine_energy",
          label: "Washing machine"
        },
        {
          key: "sensor.tumble_dryer_energy",
          label: "Tumble dryer"
        },
        {
          key: "sensor.dishwasher_energy",
          label: "Dishwasher"
        },
        {
          key: "sensor.fridge_freezer_energy",
          label: "Fridge and freezer"
        },
        {
          key: "sensor.oven_energy",
          label: "Oven"
        },
        {
          key: "sensor.hob_energy",
          label: "Hob"
        },
        {
          key: "sensor.kettle_energy",
          label: "Kettle"
        },
        {
          key: "sensor.microwave_energy",
          label: "Microwave"
        },
        {
          key: "sensor.coffee_machine_energy",
          label: "Coffee machine"
        },
        {
          key: "sensor.lighting_energy",
          label: "Lighting"
        },
        {
          key: "sensor.heat_pump_energy",
          label: "Heat pump"
        },
        {
          key: "sensor.immersion_heater_energy",
          label: "Immersion heater"
        },
        {
          key: "sensor.electric_vehicle_energy",
          label: "Electric vehicle"
        },
        {
          key: "sensor.home_office_energy",
          label: "Home office"
        },
        {
          key: "sensor.living_room_energy",
          label: "Living room"
        },
        {
          key: "sensor.network_equipment_energy",
          label: "Network equipment"
        },
        {
          key: "sensor.television_energy",
          label: "Television"
        },
        {
          key: "sensor.robot_vacuum_energy",
          label: "Robot vacuum"
        },
        {
          key: "sensor.dehumidifier_energy",
          label: "Dehumidifier"
        },
        {
          key: "sensor.garden_energy",
          label: "Garden"
        },
        {
          key: "sensor.workshop_energy",
          label: "Workshop"
        },
        {
          key: "sensor.pond_pump_energy",
          label: "Pond pump"
        },
        {
          key: "sensor.air_conditioner_energy",
          label: "Air conditioner"
        },
        {
          key: "sensor.printer_energy",
          label: "Printer"
        }
      ],
      limits: [
        "Six colours cannot tell more than six series apart. Every series also has a pattern, line dash and marker, a readable name and a value in the data table.",
        "GOV.UK advises limiting the number of colours. Prefer fewer visible series, the native legend and device detail views. Never delete readings or merge devices to stay under a limit.",
        "Some colours have low contrast with a white or dark surface (for example Orange tint 25% on white, Blue shade 50% on dark). There the label, pattern or line style carries the meaning."
      ],
      memoization: {
        maximumEntries: 2048,
        eviction: "oldest inserted entry",
        effect: "Performance only; eviction never changes the deterministic assignment."
      }
    };
  }
});

// design-system/chart-colours.mjs
function hash(key) {
  let value = 2166136261;
  for (let i = 0; i < key.length; i++) value = Math.imul(value ^ key.charCodeAt(i), 16777619);
  value ^= value >>> 16;
  value = Math.imul(value, 2246822507);
  value ^= value >>> 13;
  value = Math.imul(value, 3266489909);
  return (value ^ value >>> 16) >>> 0;
}
function resolve(key, mode) {
  const cacheKey = `${mode}\0${key}`;
  if (styleCache.has(cacheKey)) return styleCache.get(cacheKey);
  const family = key.includes(":") ? key.slice(0, key.indexOf(":")) : "";
  const role = roleFor(key) ?? roleFor(family);
  const value = hash(key);
  let colour, pattern, index;
  if (role) {
    colour = role.colour === "labels" ? chartLabelColour(mode) : colourById[role.colour];
    pattern = roleFor(key) ? role.pattern : CHART_COLOUR_SPEC.patterns[1 + hash(`${key}\0pattern`) % (CHART_COLOUR_SPEC.patterns.length - 1)];
    index = roleFor(key) ? role.index : value;
  } else {
    const slot = value % (CATEGORICAL.length * CHART_COLOUR_SPEC.patterns.length);
    colour = CATEGORICAL[slot % CATEGORICAL.length].hex;
    pattern = CHART_COLOUR_SPEC.patterns[Math.floor(slot / CATEGORICAL.length)];
    index = value;
  }
  const exact = roleFor(key)?.index;
  const dashIndex = (exact ?? hash(`${key}\0line`)) % CHART_COLOUR_SPEC.lineDashes.length;
  const symbolIndex = (exact ?? hash(`${key}\0symbol`)) % CHART_COLOUR_SPEC.symbols.length;
  const style = freeze({
    color: colour,
    index,
    pattern,
    lineDash: key === "consumption" ? [7, 2] : [...CHART_COLOUR_SPEC.lineDashes[dashIndex]],
    symbol: CHART_COLOUR_SPEC.symbols[symbolIndex]
  });
  if (styleCache.size >= CACHE_LIMIT) styleCache.delete(styleCache.keys().next().value);
  styleCache.set(cacheKey, style);
  return style;
}
function chartSeriesStyle(key, { mode = "light" } = {}) {
  const style = resolve(normalise(key), checkMode(mode));
  return { ...style, lineDash: [...style.lineDash] };
}
var freeze, CHART_COLOUR_SPEC, styleCache, CACHE_LIMIT, CATEGORICAL, colourById, roleFor, normalise, checkMode, chartLabelColour;
var init_chart_colours2 = __esm({
  "design-system/chart-colours.mjs"() {
    init_chart_colours();
    freeze = (value) => {
      if (value && typeof value === "object") {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
      }
      return value;
    };
    CHART_COLOUR_SPEC = freeze(chart_colours_default);
    styleCache = /* @__PURE__ */ new Map();
    CACHE_LIMIT = CHART_COLOUR_SPEC.memoization.maximumEntries;
    CATEGORICAL = CHART_COLOUR_SPEC.categorical;
    colourById = Object.fromEntries(CATEGORICAL.map((colour) => [colour.id, colour.hex]));
    roleFor = (key) => Object.hasOwn(CHART_COLOUR_SPEC.roles, key) ? CHART_COLOUR_SPEC.roles[key] : void 0;
    normalise = (key) => {
      if (typeof key !== "string" || !key.trim()) throw new TypeError("A non-empty stable chart identity is required");
      return key.trim().normalize("NFC");
    };
    checkMode = (mode) => {
      if (!["light", "dark"].includes(mode)) throw new TypeError("Chart mode must be light or dark");
      return mode;
    };
    chartLabelColour = (mode = "light") => CHART_COLOUR_SPEC.labels[checkMode(mode)].hex;
  }
});

// ui/src/energy-power-series.ts
function projectPowerSeries(source) {
  const output = [...source];
  for (const id of ["grid", "battery"]) {
    const positiveIndex = source.findIndex((series) => series.id === id);
    const negativeIndex = source.findIndex((series) => series.id === `${id}-negative`);
    const positive = source[positiveIndex], negative = source[negativeIndex];
    if (positive?.type !== "line" || negative?.type !== "line" || !positive.data?.length || positive.data.length !== negative.data?.length) continue;
    let previousTime = -Infinity;
    const valid = positive.data.every((point, index) => {
      const a = values(point), b = values(negative.data[index]);
      if (!a || !b || a.length < 2 || a.length !== b.length || !Number.isFinite(a[0]) || a[0] !== b[0] || a[0] <= previousTime || a.slice(2).some((value, i) => value !== b[i + 2])) return false;
      previousTime = a[0];
      if (a[1] == null || b[1] == null) return a[1] == null && b[1] == null;
      return Number.isFinite(a[1]) && Number.isFinite(b[1]) && a[1] >= 0 && b[1] <= 0 && (a[1] === 0 || b[1] === 0);
    });
    if (!valid) continue;
    const data = positive.data.map((point, index) => {
      const a = values(point), b = values(negative.data[index]);
      if (a[1] !== 0 || b[1] === 0) return point;
      const value = [...a];
      value[1] = b[1];
      return Array.isArray(point) ? value : { ...point, value };
    });
    output[positiveIndex] = { ...positive, data };
    output[negativeIndex] = { ...negative, data: [] };
  }
  return output;
}
var values;
var init_energy_power_series = __esm({
  "ui/src/energy-power-series.ts"() {
    values = (point) => Array.isArray(point) ? point : Array.isArray(point?.value) ? point.value : void 0;
  }
});

// ui/src/energy-charts.ts
function keyFor(path, option) {
  const pieces = [...path];
  if (typeof pieces[1] === "number") {
    const component = option[pieces[0]]?.[pieces[1]];
    pieces[1] = JSON.stringify([component?.id ?? pieces[1], component?.type]);
    if (path[0] === "series" && path[2] === "data") {
      const point = component?.data?.[path[3]], value = point?.value ?? point;
      pieces[3] = JSON.stringify([point?.id ?? point?.name ?? value?.[0], value?.[2]]);
    }
  }
  return JSON.stringify(pieces);
}
function writePatch(patch, option, path, value) {
  if (path[0] === "series" && path[2] === "data" && path.length > 3) {
    const index = Number(path[1]);
    patch.series ||= [];
    while (patch.series.length <= index) {
      const native = option.series[patch.series.length];
      patch.series.push(native.id === void 0 ? {} : { id: native.id });
    }
    const series = patch.series[index];
    series.data ||= option.series[index].data.map((point) => point && typeof point === "object" && !Array.isArray(point) ? { ...point } : point);
    let target2 = series.data[Number(path[3])];
    let source2 = option.series[index].data[Number(path[3])];
    for (let i = 4; i < path.length - 1; i++) {
      const key = path[i];
      if (!target2[key] || target2[key] === source2?.[key]) target2[key] = { ...source2?.[key] };
      target2 = target2[key];
      source2 = source2?.[key];
    }
    target2[path[path.length - 1]] = value;
    return;
  }
  let target = patch;
  let source = option;
  for (let i = 0; i < path.length - 1; i++) {
    const part = path[i];
    if (Array.isArray(target) && typeof part === "number") {
      while (target.length <= part) {
        const native = source?.[target.length];
        target.push(native?.id === void 0 ? {} : { id: native.id });
      }
    }
    target[part] ??= typeof path[i + 1] === "number" ? [] : {};
    target = target[part];
    source = source?.[part];
  }
  target[path[path.length - 1]] = value;
}
function crossesVisibleZero(chart, axisName, axis2, option) {
  if (!chart?.convertToPixel || !chart.containPixel || !chart.getWidth || !chart.getHeight || axis2.axisLine?.onZero === false) return false;
  const otherName = axisName === "xAxis" ? "yAxis" : "xAxis";
  const other = array2(option[otherName]);
  const candidates = other.map((value, index) => ({ value, index })).filter((item) => item.value.type === "value");
  const explicit = axis2.axisLine?.onZeroAxisIndex;
  const target = typeof explicit === "number" ? { value: other[explicit], index: explicit } : candidates.length === 1 ? candidates[0] : void 0;
  if (!target?.value || target.value.type !== "value") return false;
  const pixel = chart.convertToPixel({ [`${otherName}Index`]: target.index }, 0);
  if (typeof pixel !== "number" || !Number.isFinite(pixel)) return false;
  const point = otherName === "xAxis" ? [pixel, chart.getHeight() / 2] : [chart.getWidth() / 2, pixel];
  return chart.containPixel({ gridIndex: target.value.gridIndex ?? axis2.gridIndex ?? 0 }, point);
}
function chartContext(style) {
  const mode = style.getPropertyValue("--civica-chart-mode").trim();
  const text = style.getPropertyValue("--primary-text-color").trim().toLowerCase();
  return {
    mode: (mode ? mode === "dark" : context.themes?.darkMode ?? (text === "#ffffff" || text === "#fff")) ? "dark" : "light"
  };
}
function sourceSeries(state, series, index) {
  return state.host.data?.find((value) => value.id !== void 0 && value.id === series.id) || state.host.data?.[index] || series;
}
function seriesPaint(state, series, index, point) {
  const native = sourceSeries(state, series, index);
  const raw = String(native.id ?? native.name ?? series.id ?? `series-${index}`);
  const compare = raw.startsWith("compare-") || /^compare|Compare$/.test(String(native.stack || "")) || state.card.localName === "hui-energy-devices-graph-card" && index === 1;
  const forecast = raw.startsWith("forecast-");
  let key = raw.replace(/^(compare-|forecast-)/, "");
  const power = state.card.localName === "hui-power-sources-graph-card";
  const total = power && key === "usage";
  if (power) key = { grid: "grid-consumption", solar: "solar", battery: "battery-out", usage: "consumption" }[key.replace(/-negative$/, "")] || key.replace(/-negative$/, "");
  else if (state.card.localName === "hui-energy-usage-graph-card") {
    for (const [type, role] of Object.entries(usageRoles)) if (key === type || key.endsWith(`-${type}`)) {
      const statistic = key === type ? "" : key.slice(0, -type.length - 1);
      key = !statistic || [type, "grid", "solar", "battery", role].includes(statistic) ? role : `${role}:${statistic}`;
      break;
    }
  } else if (state.card.localName === "hui-energy-devices-detail-graph-card") key = key.replace(/-\d+$/, "");
  else if (state.card.localName === "hui-energy-gas-graph-card") key = key === "gas" ? "gas" : `gas:${key}`;
  else if (state.card.localName === "hui-energy-water-graph-card") key = key === "water" ? "water" : `water:${key}`;
  else if (state.card.localName === "hui-energy-solar-graph-card") key = key === "solar" ? "solar" : `solar:${key}`;
  if (point) {
    const identity = point.id ?? point.name ?? (typeof point.value?.[1] === "string" ? point.value[1] : void 0);
    if (identity !== void 0) key = String(identity).replace(/^compare-/, "");
  }
  const palette = chartSeriesStyle(key, chartContext(getComputedStyle(state.host)));
  const deviceCategories = ["hui-energy-devices-graph-card", "hui-energy-devices-detail-graph-card"].includes(state.card.localName);
  const basePattern = deviceCategories ? palette.pattern : "solid";
  const pattern = compare ? basePattern === "diagonal" ? "reverse-diagonal" : "diagonal" : basePattern;
  const dash = total ? palette.lineDash : forecast ? [7, 5] : compare ? [4, 3] : palette.lineDash;
  return { ...palette, key, pattern, dash, compare, power, total, forecast };
}
function patternInk(colour) {
  const rgb = colour.match(/[a-f\d]{2}/gi).map((value) => parseInt(value, 16) / 255).map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const luminance = rgb.reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
  return luminance > 0.18 ? "#0B0C0C" : "#FFFFFF";
}
function decal(paint) {
  if (paint.pattern === "solid") return null;
  const vertical = paint.pattern === "vertical", dots = paint.pattern === "dots", cross = paint.pattern === "cross";
  return {
    symbol: dots ? "circle" : cross ? `path://${crossPath}` : "rect",
    symbolSize: 1,
    // ECharts materialises these defaults in getOption(). Include them so the
    // finished-event reconciliation converges after the first paint.
    symbolKeepAspect: true,
    maxTileWidth: 512,
    maxTileHeight: 512,
    color: patternInk(paint.color),
    backgroundColor: "transparent",
    dashArrayX: cross ? [5, 1] : dots ? [2, 4] : vertical ? [1, 5] : [1, 0],
    dashArrayY: cross ? [5, 1] : dots ? [2, 4] : vertical ? [1, 0] : [1, 5],
    rotation: paint.pattern === "diagonal" ? -Math.PI / 4 : paint.pattern === "reverse-diagonal" ? Math.PI / 4 : 0
  };
}
function presentation(state, option) {
  const style = getComputedStyle(state.host);
  const dark = chartContext(style).mode === "dark";
  const colours = dark ? ENERGY_CHART_SPEC.dark : ENERGY_CHART_SPEC.light;
  const fontSize = ENERGY_CHART_SPEC.minimumFontSize * Math.max(1, Number.parseFloat(style.getPropertyValue("--ha-font-size-scale")) || 1);
  const narrow = state.host.clientWidth <= 500;
  const changes = [];
  const set = (path, value) => changes.push({ path, value });
  set(["animation"], false);
  set(["animationDuration"], 0);
  set(["animationDurationUpdate"], 0);
  set(["textStyle", "fontFamily"], ENERGY_CHART_SPEC.fontFamily);
  set(["textStyle", "fontSize"], fontSize);
  set(["textStyle", "color"], colours.text);
  for (const axisName of ["xAxis", "yAxis"]) {
    array2(option[axisName]).forEach((axis2, index) => {
      if (!axis2 || axis2.show === false) return;
      const numeric2 = axis2.type === "value" || axis2.type === "log";
      const path = [axisName, index];
      for (const part of ["axisLabel", "nameTextStyle"]) {
        set([...path, part, "fontFamily"], ENERGY_CHART_SPEC.fontFamily);
        set([...path, part, "fontSize"], fontSize);
        set([...path, part, "lineHeight"], fontSize * 1.2);
        set([...path, part, "color"], numeric2 || axis2.type === "time" ? colours.axis : colours.text);
      }
      set([...path, "axisLabel", "rotate"], 0);
      set([...path, "axisLabel", "hideOverlap"], true);
      set([...path, "splitLine", "show"], numeric2);
      set([...path, "splitLine", "lineStyle", "color"], colours.grid);
      set([...path, "splitLine", "lineStyle", "width"], ENERGY_CHART_SPEC.gridWidth);
      set([...path, "splitLine", "lineStyle", "type"], "solid");
      const zero = !numeric2 && crossesVisibleZero(state.chart, axisName, axis2, option);
      set([...path, "axisLine", "show"], !numeric2);
      set([...path, "axisLine", "lineStyle", "color"], zero ? colours.zero : colours.grid);
      set([...path, "axisLine", "lineStyle", "width"], zero ? ENERGY_CHART_SPEC.zeroLineWidth : ENERGY_CHART_SPEC.gridWidth);
      set([...path, "axisTick", "show"], axis2.type === "time");
      set([...path, "axisTick", "lineStyle", "color"], colours.grid);
      set([...path, "axisTick", "lineStyle", "width"], ENERGY_CHART_SPEC.gridWidth);
    });
  }
  array2(option.series).forEach((series, index) => {
    const path = ["series", index];
    const paint = seriesPaint(state, series, index);
    set([...path, "color"], paint.color);
    for (const statePath of [[], ["emphasis"], ["blur"], ["select"]]) {
      set([...path, ...statePath, "itemStyle", "color"], paint.color);
      set([...path, ...statePath, "itemStyle", "opacity"], 1);
    }
    set([...path, "emphasis", "focus"], "none");
    if (series.type === "line") {
      for (const statePath of [[], ["emphasis"], ["blur"], ["select"]]) {
        set([...path, ...statePath, "lineStyle", "width"], ENERGY_CHART_SPEC.lineWidth);
        set([...path, ...statePath, "lineStyle", "color"], paint.color);
        set([...path, ...statePath, "lineStyle", "opacity"], 1);
        set([...path, ...statePath, "lineStyle", "type"], paint.dash.length ? paint.dash : "solid");
      }
      set([...path, "lineStyle", "cap"], "round");
      set([...path, "emphasis", "scale"], false);
      set([...path, "symbol"], paint.symbol);
      set([...path, "symbolSize"], 6);
      set([...path, "showSymbol"], array2(series.data).filter((point) => Number.isFinite((Array.isArray(point) ? point : point?.value)?.[1])).length === 1);
      if (paint.power) {
        set([...path, "animation"], true);
        set([...path, "animationDuration"], 0);
        set([...path, "animationDurationUpdate"], 0);
        set([...path, "stack"], null);
        set([...path, "areaStyle"], null);
        set([...path, "smooth"], false);
        for (const statePath of [["emphasis"], ["blur"], ["select"]]) set([...path, ...statePath, "areaStyle"], null);
      }
    } else if (series.type === "bar") {
      for (const statePath of [[], ["emphasis"], ["blur"], ["select"]]) {
        set([...path, ...statePath, "itemStyle", "borderRadius"], 0);
        set([...path, ...statePath, "itemStyle", "borderWidth"], 0);
        set([...path, ...statePath, "itemStyle", "borderColor"], paint.color);
        set([...path, ...statePath, "itemStyle", "decal"], decal(paint));
      }
      set([...path, "barMaxWidth"], narrow ? 55 : 75);
      set([...path, "barCategoryGap"], array2(series.data).length >= (narrow ? 10 : 20) ? "20%" : "40%");
    }
    array2(series.data).forEach((point, pointIndex) => {
      if (!point || typeof point !== "object" || Array.isArray(point)) return;
      const pointPaint = state.card.localName === "hui-energy-devices-graph-card" ? seriesPaint(state, series, index, point) : paint;
      const atPoint = [...path, "data", pointIndex];
      for (const statePath of [[], ["emphasis"], ["blur"], ["select"]]) {
        set([...atPoint, ...statePath, "itemStyle", "color"], pointPaint.color);
        set([...atPoint, ...statePath, "itemStyle", "opacity"], 1);
        set([...atPoint, ...statePath, "itemStyle", "borderColor"], pointPaint.color);
        if (series.type === "bar") {
          set([...atPoint, ...statePath, "itemStyle", "borderRadius"], 0);
          set([...atPoint, ...statePath, "itemStyle", "borderWidth"], 0);
          set([...atPoint, ...statePath, "itemStyle", "decal"], decal(pointPaint));
        }
      }
    });
  });
  return changes;
}
function restorePowerProjection(state, option, patch, id, record) {
  const indices = [id, `${id}-negative`].map((key) => array2(option.series).findIndex((series) => series.id === key));
  if (indices.some((index) => index < 0) || !indices.every((index, n) => sameReadings(option.series[index].data, record.applied[n]))) return;
  const latest = [id, `${id}-negative`].map((key) => state.host.data?.find((series) => series.id === key));
  if (latest.some((series) => !Array.isArray(series?.data))) return;
  if (latest.some((series, n) => series.data !== record.source[n] || !sameReadings(series.data, record.readings[n]))) return;
  indices.forEach((index, n) => writePatch(patch, option, ["series", index, "data"], latest[n].data));
}
function applyPowerProjection(state, option, patch) {
  if (state.card.localName !== "hui-power-sources-graph-card") return false;
  const native = state.host.data || [], projected = projectPowerSeries(native);
  for (const [id, record] of state.power) {
    const ids = [id, `${id}-negative`];
    const rendered = ids.map((key) => array2(option.series).find((series) => series.id === key)?.data);
    const latest = ids.map((key) => native.find((series) => series.id === key)?.data);
    if (rendered.every((data, n) => sameReadings(data, record.applied[n])) && latest.some((data, n) => data !== record.source[n] || !sameReadings(data, record.readings[n]))) return true;
  }
  const seen = /* @__PURE__ */ new Set();
  for (const id of ["grid", "battery"]) {
    const sourceIndices = [id, `${id}-negative`].map((key) => native.findIndex((series) => series.id === key));
    if (sourceIndices.some((index) => index < 0) || sourceIndices.some((index) => projected[index] === native[index])) continue;
    const indices = [id, `${id}-negative`].map((key) => array2(option.series).findIndex((series) => series.id === key));
    if (indices.some((index) => index < 0)) continue;
    const source = sourceIndices.map((index) => native[index].data), desired = sourceIndices.map((index) => projected[index].data);
    const previous = state.power.get(id);
    const nativeVisible = indices.every((index, n) => sameReadings(option.series[index].data, source[n]));
    const stillOwned = previous && indices.every((index, n) => sameReadings(option.series[index].data, previous.applied[n]));
    if (!nativeVisible && !(stillOwned && source.every((data, n) => data === previous.source[n]))) {
      if (stillOwned) seen.add(id);
      continue;
    }
    indices.forEach((index, n) => {
      if (sameReadings(option.series[index].data, desired[n])) return;
      const current = patch.series?.[index]?.data || option.series[index].data;
      const data = desired[n].map((point, pointIndex) => {
        const value = pointValues(point), styled = current[pointIndex];
        if (equal(pointValues(styled), value)) return styled;
        return Array.isArray(styled) ? [...value] : { ...styled, value: [...value] };
      });
      writePatch(patch, option, ["series", index, "data"], data);
    });
    state.power.set(id, { source, readings: source.map(readingSnapshot), applied: desired.map(readingSnapshot) });
    seen.add(id);
  }
  for (const [id, record] of state.power) if (!seen.has(id)) {
    restorePowerProjection(state, option, patch, id, record);
    state.power.delete(id);
  }
  return false;
}
function restore(state) {
  if (!state.chart || state.chart.isDisposed?.()) {
    state.owned.clear();
    state.power.clear();
    return;
  }
  const option = state.chart.getOption();
  const patch = {};
  for (const [key, record] of state.owned) {
    if (keyFor(record.path, option) !== key || !equal(at(option, record.path), record.applied)) continue;
    writePatch(patch, option, record.path, record.original === void 0 ? null : record.original);
  }
  for (const [id, record] of state.power) restorePowerProjection(state, option, patch, id, record);
  state.power.clear();
  state.owned.clear();
  if (Object.keys(patch).length) state.chart.setOption(patch, { silent: true });
}
function detachChart(state, reset) {
  try {
    state.chart?.off("finished", state.finished);
  } catch {
  }
  if (reset) {
    try {
      restore(state);
    } catch {
    }
  }
  state.owned.clear();
  state.power.clear();
  state.chart = void 0;
}
function cardTitle(card) {
  const native = card.shadowRoot?.querySelector("ha-card");
  const heading = card.shadowRoot?.querySelector(".card-header") || native?.shadowRoot?.querySelector(".card-header");
  return (heading?.querySelector(":scope > span") || heading)?.textContent?.trim() || native?.header?.trim() || native?.getAttribute("header")?.trim() || "";
}
function svgNode(name, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}
function drawKey(marker, paint, line, singlePoint) {
  marker.replaceChildren();
  if (line) {
    marker.append(svgNode("line", { x1: 2, y1: 8, x2: 22, y2: 8, stroke: paint.color, "stroke-width": ENERGY_CHART_SPEC.lineWidth, "stroke-linecap": "round", "stroke-dasharray": paint.dash.join(" ") }));
    if (singlePoint) {
      const empty = paint.symbol.startsWith("empty");
      const symbol = empty ? paint.symbol.slice(5).toLowerCase() : paint.symbol;
      const attributes = { fill: empty ? "#FFFFFF" : paint.color, stroke: paint.color, "stroke-width": empty ? 1.5 : 0 };
      marker.append(symbol === "rect" || symbol === "roundRect" ? svgNode("rect", { x: 9, y: 5, width: 6, height: 6, rx: symbol === "roundRect" ? 1.5 : 0, ...attributes }) : symbol === "triangle" || symbol === "diamond" ? svgNode("path", { d: symbol === "triangle" ? "M12 4L16 11H8Z" : "M12 4L16 8L12 12L8 8Z", ...attributes }) : svgNode("circle", { cx: 12, cy: 8, r: 3, ...attributes }));
    }
    return;
  }
  marker.append(svgNode("circle", { cx: 12, cy: 8, r: 6, fill: paint.color }));
  if (paint.pattern === "solid") return;
  const id = `civica-chart-pattern-${++markerId}`;
  const defs = svgNode("defs");
  const rotation = paint.pattern === "diagonal" ? -45 : paint.pattern === "reverse-diagonal" ? 45 : 0;
  const pattern = svgNode("pattern", { id, width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: `rotate(${rotation})` });
  pattern.append(paint.pattern === "dots" ? svgNode("circle", { cx: 1, cy: 1, r: 1, fill: patternInk(paint.color) }) : paint.pattern === "cross" ? svgNode("path", { d: crossPath, fill: patternInk(paint.color) }) : svgNode("path", { d: paint.pattern === "vertical" ? "M.5 0V6" : "M0 .5H6", stroke: patternInk(paint.color), "stroke-width": 1 }));
  defs.append(pattern);
  marker.append(defs, svgNode("circle", { cx: 12, cy: 8, r: 6, fill: `url(#${id})` }));
}
function updateLegend(state, option) {
  const seen = /* @__PURE__ */ new Set();
  const rendered = array2(option.series);
  for (const button of state.host.shadowRoot?.querySelectorAll(".chart-legend .legend-toggle[data-id]") || []) {
    const id = button.dataset.id;
    let index = state.host.data?.findIndex((series) => String(series.id ?? series.name) === id) ?? -1;
    let point;
    if (index < 0) index = state.host.data?.findIndex((series) => {
      point = array2(series.data).find((value) => value && !Array.isArray(value) && String(value.id ?? value.name) === id);
      return !!point;
    }) ?? -1;
    if (index < 0) continue;
    const source = state.host.data?.[index];
    const renderedIndex = source?.id === void 0 ? index : rendered.findIndex((series) => series.id === source.id);
    if (renderedIndex < 0 || !rendered[renderedIndex]) continue;
    const current = rendered[renderedIndex];
    const paint = seriesPaint(state, current, renderedIndex, point);
    const line = current.type === "line";
    const singlePoint = line && array2(current.data).filter((value) => Number.isFinite((Array.isArray(value) ? value : value?.value)?.[1])).length === 1;
    const signature = JSON.stringify([paint.color, paint.pattern, paint.dash, paint.symbol, paint.total, paint.forecast, line, singlePoint]);
    let owned = state.keys.get(button);
    if (!owned) {
      const marker = svgNode("svg", { viewBox: "0 0 24 16", "aria-hidden": "true", focusable: "false" });
      marker.classList.add("civica-chart-key");
      owned = { marker, signature: "" };
      state.keys.set(button, owned);
      button.append(marker);
    }
    if (owned.marker.parentElement !== button) button.append(owned.marker);
    if (owned.signature !== signature) {
      drawKey(owned.marker, paint, line, singlePoint);
      owned.signature = signature;
    }
    button.dataset.civicaKey = line ? "line" : "bar";
    seen.add(button);
  }
  for (const [button, owned] of state.keys) if (!seen.has(button)) {
    owned.marker.remove();
    delete button.dataset.civicaKey;
    state.keys.delete(button);
  }
}
function restoreDom(state) {
  for (const [button, owned] of state.keys) {
    owned.marker.remove();
    delete button.dataset.civicaKey;
  }
  state.keys.clear();
  if (state.label && state.label.node.getAttribute("aria-label") === state.label.applied) state.label.node.setAttribute("aria-label", state.label.original);
  state.label = void 0;
  if (state.nativeHeight && state.host.style.getPropertyValue("--civica-energy-native-height") === state.nativeHeight.applied) {
    if (state.nativeHeight.original) state.host.style.setProperty("--civica-energy-native-height", state.nativeHeight.original, state.nativeHeight.priority);
    else state.host.style.removeProperty("--civica-energy-native-height");
  }
  state.nativeHeight = void 0;
}
function updateDom(state, title) {
  const height = state.host.height && CSS.supports("height", state.host.height) ? state.host.height : "0px";
  if (!state.nativeHeight) state.nativeHeight = { original: state.host.style.getPropertyValue("--civica-energy-native-height"), priority: state.host.style.getPropertyPriority("--civica-energy-native-height"), applied: height };
  if (state.host.style.getPropertyValue("--civica-energy-native-height") !== height) state.host.style.setProperty("--civica-energy-native-height", height);
  state.nativeHeight.applied = height;
  const plot = state.host.shadowRoot?.querySelector(".chart[aria-label]");
  if (state.label && (state.label.node !== plot || !title)) {
    if (state.label.node.getAttribute("aria-label") === state.label.applied) state.label.node.setAttribute("aria-label", state.label.original);
    state.label = void 0;
  }
  if (!plot || !title) return;
  const current = plot.getAttribute("aria-label") || "";
  const original = state.label && current === state.label.applied ? state.label.original : current;
  const label = original.toLocaleLowerCase().includes(title.toLocaleLowerCase()) ? original : `${title}. ${original}`;
  if (label !== current) plot.setAttribute("aria-label", label);
  state.label = { node: plot, original, applied: label };
}
function syncChart(state) {
  if (state.stopped || !state.host.isConnected) return;
  const chart = state.host.chart;
  if (chart && chart === state.failedChart) return;
  if (!chart || typeof chart.getOption !== "function" || typeof chart.setOption !== "function" || typeof chart.on !== "function" || typeof chart.off !== "function" || chart.isDisposed?.()) {
    detachChart(state, false);
    restoreDom(state);
    removeEnergyChartData(state.host);
    if (state.host.shadowRoot) removeSheet(state.host.shadowRoot);
    delete state.host.dataset.civicaEnergyChart;
    return;
  }
  if (chart !== state.chart) {
    detachChart(state, true);
    state.failedChart = void 0;
    state.chart = chart;
    chart.on("finished", state.finished);
  }
  const option = chart.getOption();
  const series = array2(option.series);
  if (series.some((item) => !["bar", "line"].includes(item.type))) {
    restore(state);
    removeEnergyChartData(state.host);
    restoreDom(state);
    if (state.host.shadowRoot) removeSheet(state.host.shadowRoot);
    delete state.host.dataset.civicaEnergyChart;
    return;
  }
  if (state.host.shadowRoot) addSheet(state.host.shadowRoot, "chart", state.panel);
  const title = cardTitle(state.card);
  updateDom(state, title);
  updateLegend(state, option);
  const patch = {};
  const visited = /* @__PURE__ */ new Set();
  for (const { path, value } of presentation(state, option)) {
    const key = keyFor(path, option);
    visited.add(key);
    const current = at(option, path);
    const previous = state.owned.get(key);
    if (previous) previous.path = path;
    if (equal(current, value)) continue;
    state.owned.set(key, { path, original: previous && equal(current, previous.applied) ? previous.original : current, applied: value });
    writePatch(patch, option, path, value);
  }
  for (const key of state.owned.keys()) if (!visited.has(key)) state.owned.delete(key);
  const pendingPower = applyPowerProjection(state, option, patch);
  if (Object.keys(patch).length) chart.setOption(patch, { silent: true });
  state.host.dataset.civicaEnergyChart = ENERGY_CHART_SPEC.frontend;
  delete state.host.dataset.civicaEnergyError;
  if (!pendingPower) updateEnergyChartData(state.host, {
    title: title || "Energy chart",
    locale: context.locale?.language,
    timeZone: context.config?.time_zone,
    numberFormat: context.locale?.number_format,
    timeFormat: context.locale?.time_format,
    timeZonePreference: context.locale?.time_zone,
    series: state.card.localName === "hui-power-sources-graph-card" ? projectPowerSeries(state.host.data || []) : void 0
  });
}
function queueChart(state) {
  if (state.queued || state.stopped) return;
  state.queued = true;
  queueMicrotask(() => {
    state.queued = false;
    try {
      syncChart(state);
    } catch {
      const failed = state.chart || state.host.chart;
      detachChart(state, true);
      state.failedChart = failed;
      restoreDom(state);
      if (state.host.shadowRoot) removeSheet(state.host.shadowRoot);
      removeEnergyChartData(state.host);
      delete state.host.dataset.civicaEnergyChart;
      state.host.dataset.civicaEnergyError = "native-chart-contract";
    }
  });
}
function addSheet(root, kind, panel) {
  if (sheets.has(root)) return;
  if (kind === "chart" && !chartSheet) {
    chartSheet = new CSSStyleSheet();
    chartSheet.replaceSync(CHART_CSS);
  }
  if (kind === "card" && !cardSheet) {
    cardSheet = new CSSStyleSheet();
    cardSheet.replaceSync(CARD_CSS);
  }
  const sheet = kind === "chart" ? chartSheet : cardSheet;
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
  sheets.set(root, sheet);
  sheetPanels.set(root, panel);
}
function removeSheet(root) {
  const sheet = sheets.get(root);
  if (sheet) root.adoptedStyleSheets = root.adoptedStyleSheets.filter((item) => item !== sheet);
  sheets.delete(root);
  sheetPanels.delete(root);
}
function stopChart(state) {
  state.stopped = true;
  state.resize.disconnect();
  detachChart(state, true);
  restoreDom(state);
  if (state.host.shadowRoot) removeSheet(state.host.shadowRoot);
  delete state.host.dataset.civicaEnergyChart;
  delete state.host.dataset.civicaEnergyError;
  removeEnergyChartData(state.host);
  charts.delete(state.host);
}
function discover(panel, state) {
  if (!panel.isConnected || !panels.has(panel)) return;
  const seenRoots = /* @__PURE__ */ new Set();
  const seenCharts = /* @__PURE__ */ new Set();
  const walk = (root, card) => {
    seenRoots.add(root);
    if (!state.observers.has(root)) {
      const observer = new MutationObserver(() => {
        if (state.queued) return;
        state.queued = true;
        queueMicrotask(() => {
          state.queued = false;
          discover(panel, state);
        });
      });
      observer.observe(root, { childList: true, subtree: true });
      state.observers.set(root, observer);
    }
    for (const node of root.querySelectorAll("*")) {
      if (node.closest(".civica-energy-data")) continue;
      const owner = ENERGY_CHART_HOSTS.includes(node.localName) ? node : card;
      if (owner && node.localName === "ha-chart-base" && node.shadowRoot) {
        const host = node;
        seenCharts.add(host);
        if (!charts.has(host)) {
          const next = { host, card: owner, panel, owned: /* @__PURE__ */ new Map(), keys: /* @__PURE__ */ new Map(), power: /* @__PURE__ */ new Map(), queued: false, stopped: false };
          next.finished = () => queueChart(next);
          next.resize = new ResizeObserver(() => queueChart(next));
          next.resize.observe(host);
          charts.set(host, next);
        }
        queueChart(charts.get(host));
      }
      if (node.shadowRoot) {
        if (owner && (node === owner || node.localName === "ha-card")) addSheet(node.shadowRoot, "card", panel);
        walk(node.shadowRoot, owner);
      }
    }
  };
  if (panel.shadowRoot) walk(panel.shadowRoot);
  for (const [root, observer] of state.observers) if (!seenRoots.has(root)) {
    observer.disconnect();
    state.observers.delete(root);
  }
  for (const tracked of charts.values()) if (tracked.panel === panel && !seenCharts.has(tracked.host)) stopChart(tracked);
  for (const root of sheets.keys()) if (sheetPanels.get(root) === panel && !seenRoots.has(root)) removeSheet(root);
}
function updateEnergyCharts(roots, active, hass) {
  context = hass || {};
  const current = new Set(active ? roots.filter((panel) => panel.localName === "ha-panel-energy" && panel.isConnected) : []);
  for (const [panel, state] of panels) if (!current.has(panel)) {
    for (const observer of state.observers.values()) observer.disconnect();
    panels.delete(panel);
    for (const tracked of charts.values()) if (tracked.panel === panel) stopChart(tracked);
    for (const root of sheets.keys()) if (sheetPanels.get(root) === panel) removeSheet(root);
  }
  if (!current.size) {
    for (const state of charts.values()) stopChart(state);
    for (const root of sheets.keys()) removeSheet(root);
    return;
  }
  for (const panel of current) {
    if (!panels.has(panel)) panels.set(panel, { observers: /* @__PURE__ */ new Map(), queued: false });
    discover(panel, panels.get(panel));
  }
}
var ENERGY_CHART_SPEC, ENERGY_CHART_HOSTS, panels, charts, sheets, sheetPanels, context, chartSheet, cardSheet, CHART_CSS, CARD_CSS, array2, at, equal, usageRoles, crossPath, pointValues, sameReadings, readingSnapshot, markerId;
var init_energy_charts = __esm({
  "ui/src/energy-charts.ts"() {
    init_energy_chart_data();
    init_chart_colours2();
    init_energy_power_series();
    ENERGY_CHART_SPEC = Object.freeze({
      source: "https://brand.design-system.service.gov.uk/colour/charts/",
      frontend: "20261028.5",
      fontFamily: 'Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif',
      // civica's documented typeface
      minimumFontSize: 14,
      lineWidth: 1.5,
      // Dense native Energy charts use a thinner line than standalone charts.
      gridWidth: 1,
      zeroLineWidth: 1.5,
      minimumPlotHeight: 280,
      light: { text: "#0B0C0C", axis: "#0B0C0C", grid: "#CECECE", zero: "#858686" },
      dark: { text: "#FFFFFF", axis: "#FFFFFF", grid: "#CECECE", zero: "#858686" }
    });
    ENERGY_CHART_HOSTS = Object.freeze([
      "hui-power-sources-graph-card",
      "hui-energy-usage-graph-card",
      "hui-energy-solar-graph-card",
      "hui-energy-gas-graph-card",
      "hui-energy-water-graph-card",
      "hui-energy-devices-graph-card",
      "hui-energy-devices-detail-graph-card"
    ]);
    panels = /* @__PURE__ */ new Map();
    charts = /* @__PURE__ */ new Map();
    sheets = /* @__PURE__ */ new Map();
    sheetPanels = /* @__PURE__ */ new Map();
    context = {};
    CHART_CSS = `
:host { --chart-max-height:none; font-family:Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif; }
.container.has-height { max-height:none; min-height:280px; height:auto!important; }
.chart-container { min-height:max(280px,var(--civica-energy-native-height,0px)); max-height:none; }
.chart-legend { order:-1; padding:0 0 12px; font-family:Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif; font-size:max(14px,calc(14px * var(--ha-font-size-scale,1))); line-height:1.2; }
.chart-legend ul { justify-content:flex-start; gap:4px 12px; }
.chart-legend li { height:auto; min-height:44px; overflow:visible; }
.chart-legend .legend-toggle { width:44px; min-height:44px; padding:10px; margin:0; flex:none; }
.chart-legend .legend-toggle ha-svg-icon { --mdc-icon-size:12px; }
.chart-legend .legend-toggle[data-civica-key] ha-svg-icon { display:none; }
.civica-chart-key { display:block; flex:none; width:24px; height:16px; overflow:visible; }
.chart-legend .legend-toggle[aria-pressed="false"] .civica-chart-key { outline:1px dashed currentColor; outline-offset:1px; }
.chart-legend .label { min-height:44px; line-height:1.2; }
.chart-legend .value { font-size:max(14px,calc(14px * var(--ha-font-size-scale,1))); line-height:1.2; }
.top-controls { position:relative; top:auto; inset-inline:auto; order:-2; min-height:0; }
.chart:focus-visible,.chart-legend .legend-toggle:focus-visible,.chart-legend .label:focus-visible { outline:3px solid var(--ha-color-focus,#ffdd00); outline-offset:2px; box-shadow:0 0 0 5px var(--civica-focus-text,#0b0c0c); border-radius:0; }
@media(forced-colors:active) { .chart:focus-visible,.chart-legend .legend-toggle:focus-visible,.chart-legend .label:focus-visible { outline-color:Highlight; box-shadow:none; } }
`;
    CARD_CSS = `
.card-header,:host ::slotted(.card-header) { font-family:Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif; font-size:var(--civica-font-size-heading,22px); font-weight:700; line-height:1.45; letter-spacing:normal; }
`;
    array2 = (value) => value === void 0 || value === null ? [] : Array.isArray(value) ? value : [value];
    at = (object2, path) => path.reduce((value, key) => value?.[key], object2);
    equal = (one, two) => {
      if (one === two) return true;
      if (!one || !two || typeof one !== "object" || typeof two !== "object") return false;
      if (Array.isArray(one) || Array.isArray(two)) return Array.isArray(one) && Array.isArray(two) && one.length === two.length && one.every((value, i) => equal(value, two[i]));
      const a = Object.keys(one).filter((key) => key !== "dirty"), b = Object.keys(two).filter((key) => key !== "dirty");
      return a.length === b.length && a.every((key) => Object.hasOwn(two, key) && equal(one[key], two[key]));
    };
    usageRoles = {
      from_grid: "grid-consumption",
      used_grid: "grid-consumption",
      to_grid: "grid-return",
      used_solar: "solar",
      to_battery: "battery-in",
      from_battery: "battery-out",
      used_battery: "battery-out",
      used_home: "consumption"
    };
    crossPath = "M0 2H2V0H3V2H5V3H3V5H2V3H0Z";
    pointValues = (point) => Array.isArray(point) ? point : point?.value;
    sameReadings = (one, two) => Array.isArray(one) && Array.isArray(two) && one.length === two.length && one.every((point, index) => equal(pointValues(point), pointValues(two[index])));
    readingSnapshot = (data) => data.map((point) => [...pointValues(point)]);
    markerId = 0;
  }
});

// package.json
var version;
var init_package = __esm({
  "package.json"() {
    version = "1.4.1";
  }
});

// ui/src/civica-ui.ts
var civica_ui_exports = {};
__export(civica_ui_exports, {
  enhance: () => enhance
});
function assetUrl(path) {
  const url = new URL(path, assetBase);
  url.searchParams.set("v", version);
  return url.href;
}
function findAll(root, selector) {
  const found = Array.from(root.querySelectorAll(selector));
  for (const element2 of root.querySelectorAll("*")) {
    if (element2.shadowRoot) found.push(...findAll(element2.shadowRoot, selector));
  }
  return found;
}
function updateBrand(app, targets) {
  for (const title of originalTitles.keys()) if (!title.isConnected) originalTitles.delete(title);
  for (const icon of originalIcons.keys()) if (!icon.isConnected) originalIcons.delete(icon);
  for (const style of sidebarStyles) if (!style.isConnected) sidebarStyles.delete(style);
  const name = app.hass?.themes?.theme || app.hass?.selectedTheme?.theme || app.hass?.themes?.default_theme || "";
  const variant = selectedVariant(app.hass);
  const active = !app.hass?.config?.safe_mode && !app.hass?.config?.recovery_mode && Boolean(app.hass?.themes?.themes?.[name]) && Boolean(variant);
  updateBadges(void 0, active);
  updateEnergyCharts(targets.filter((el) => el.localName === "ha-panel-energy"), active, app.hass);
  for (const [root, sheet] of legacySheets) {
    if (active && root.host.isConnected) continue;
    root.adoptedStyleSheets = root.adoptedStyleSheets.filter((value) => value !== sheet);
    legacySheets.delete(root);
  }
  if (active) for (const host of targets) {
    const css = ADOPTED_STYLES[host.localName];
    if (!css || !host.shadowRoot || legacySheets.has(host.shadowRoot)) continue;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    host.shadowRoot.adoptedStyleSheets = [...host.shadowRoot.adoptedStyleSheets, sheet];
    legacySheets.set(host.shadowRoot, sheet);
  }
  if (!active) {
    updateBadges(void 0, false);
    for (const [title, children] of originalTitles) title.replaceChildren(...children);
    originalTitles.clear();
    for (const style of sidebarStyles) style.remove();
    sidebarStyles.clear();
    for (const [icon, attributes] of originalIcons) for (const [name2, value] of Object.entries(attributes)) value === null ? icon.removeAttribute(name2) : icon.setAttribute(name2, value);
    originalIcons.clear();
    ownIcon?.remove();
    ownIcon = void 0;
    return;
  }
  const iconForeground = (colour) => `--wa-color-neutral-on-quiet: var(${colour}); --wa-color-neutral-on-normal: var(${colour}); --wa-color-on-quiet: var(${colour}); --wa-color-on-normal: var(${colour});`;
  const toolbarIcons = (selector) => ["ha-icon-button", "ha-icon-button-arrow-prev", "ha-menu-button"].flatMap((tag) => [`${selector} ${tag}`, `${selector} ::slotted(${tag})`]).join(", ");
  for (const host of targets.filter((el) => el.localName === "hass-subpage" || el.localName === "ha-top-app-bar-fixed")) {
    if (host.shadowRoot && !host.shadowRoot.querySelector("[data-civica-toolbar]")) {
      const style = document.createElement("style");
      style.dataset.civicaToolbar = "";
      style.textContent = host.localName === "hass-subpage" ? `.toolbar { --sidebar-icon-color: var(--app-header-text-color); --sidebar-text-color: var(--app-header-text-color); --wa-focus-ring-color: var(--civica-focus-on-bar); } ${toolbarIcons(".toolbar")} { ${iconForeground("--app-header-text-color")} }` : `.top-app-bar { --wa-focus-ring-color: var(--civica-focus-on-bar); } ${toolbarIcons(".top-app-bar")} { ${iconForeground("--app-header-text-color")} }`;
      host.shadowRoot.append(style);
      sidebarStyles.add(style);
    }
  }
  for (const host of targets.filter((el) => el.localName === "ha-gauge")) {
    if (host.shadowRoot && !host.shadowRoot.querySelector("[data-civica-gauge]")) {
      const style = document.createElement("style");
      style.dataset.civicaGauge = "";
      style.textContent = `:host { --primary-background-color: var(--civica-gauge-track); }`;
      host.shadowRoot.append(style);
      sidebarStyles.add(style);
    }
  }
  for (const host of targets.filter((el) => el.localName === "hui-root")) {
    if (host.shadowRoot && !host.shadowRoot.querySelector("[data-civica-header]")) {
      const style = document.createElement("style");
      style.dataset.civicaHeader = "";
      style.textContent = `.toolbar { --wa-focus-ring-color: var(--civica-focus-on-bar); }
        .toolbar ha-menu-button { order: -1; }
        ha-tab-group-tab[data-path="weather-warnings"] { display: var(--civica-warnings-tab-display, none); }
        .toolbar::before { content: ''; display: var(--civica-header-logo-display, none); flex: none; align-self: center; width: 150px; max-width: 40vw; height: 20px; margin: 0 8px 0 16px; background: var(--civica-header-logo) no-repeat left center / contain; }
        @media (max-width: 640px) { .toolbar::before { width: 32px; height: 22px; margin: 0 4px 0 8px; background-image: var(--civica-header-mark, var(--civica-header-logo)); } }`;
      host.shadowRoot.append(style);
      sidebarStyles.add(style);
    }
  }
  for (const host of targets.filter((el) => el.localName === "notification-manager")) {
    if (host.shadowRoot && !host.shadowRoot.querySelector("[data-civica-toast]")) {
      const style = document.createElement("style");
      style.dataset.civicaToast = "";
      style.textContent = `ha-toast > ha-button[slot="action"] { --wa-focus-ring-color: var(--ha-color-on-neutral-loud); } ha-toast > ha-button[slot="action"][appearance="plain"] { --wa-color-on-normal: var(--ha-color-on-neutral-loud); }`;
      host.shadowRoot.append(style);
      sidebarStyles.add(style);
    }
  }
  for (const sidebar of targets.filter((el) => el.localName === "ha-sidebar")) {
    if (sidebar.shadowRoot && !sidebar.shadowRoot.querySelector("[data-civica-sidebar]")) {
      const style = document.createElement("style");
      style.dataset.civicaSidebar = "";
      style.textContent = `.menu { --sidebar-icon-color: var(--sidebar-menu-button-text-color); --wa-focus-ring-color: var(--civica-focus-on-bar); } .menu ha-icon-button { ${iconForeground("--sidebar-menu-button-text-color")} } ${badgeStyles}`;
      sidebar.shadowRoot.append(style);
      sidebarStyles.add(style);
    }
    updateBadges(sidebar.shadowRoot || void 0);
    const title = sidebar.shadowRoot?.querySelector(".title");
    if (!title) continue;
    let logo = title.querySelector("img[data-civica-logo]");
    if (!logo) {
      if (!originalTitles.has(title)) originalTitles.set(title, Array.from(title.childNodes));
      logo = document.createElement("img");
      logo.dataset.civicaLogo = "";
      logo.alt = "Civica";
      logo.style.cssText = "display:block;width:100%;max-width:176px;height:auto;box-sizing:border-box;padding:5px 8px;";
      title.replaceChildren(logo);
    }
    const logoUrl = assetUrl("core/lockup-white.svg");
    if (logo.src !== logoUrl) logo.src = logoUrl;
  }
  const icons = document.querySelectorAll('link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]');
  if (!icons.length && !ownIcon) {
    ownIcon = document.createElement("link");
    ownIcon.rel = "icon";
    document.head.append(ownIcon);
  }
  for (const icon of [...icons, ...ownIcon ? [ownIcon] : []]) {
    if (!originalIcons.has(icon) && icon !== ownIcon) originalIcons.set(icon, Object.fromEntries(["href", "type", "sizes"].map((name2) => [name2, icon.getAttribute(name2)])));
    const touchIcon = icon.rel === "apple-touch-icon";
    const target = touchIcon ? "icons/app-icon-512.png" : "icons/app-icon.svg";
    const href = assetUrl(target);
    if (icon.href !== href) icon.href = href;
    icon.type = touchIcon ? "image/png" : "image/svg+xml";
    icon.sizes.value = touchIcon ? "512x512" : "any";
  }
}
function enhance() {
  const app = document.querySelector("home-assistant");
  if (!app?.hass || !app.shadowRoot) return;
  const targets = findAll(app.shadowRoot, ["ha-pick-theme-row", "ha-sidebar", "hass-subpage", "ha-top-app-bar-fixed", "hui-root", "notification-manager", "ha-panel-energy", "ha-gauge", ...Object.keys(ADOPTED_STYLES)].join(","));
  for (const row of targets.filter((el) => el.localName === "ha-pick-theme-row")) {
    const root = row.shadowRoot;
    const native = root?.querySelector("ha-theme-settings");
    if (!root || !native) continue;
    let control = root.querySelector("civica-theme-settings");
    if (!control) {
      control = document.createElement("civica-theme-settings");
      native.after(control);
    }
    control.hass = app.hass;
  }
  updateBrand(app, targets);
}
function tick() {
  enhance();
  if (--remaining > 0) queued = setTimeout(tick, 500);
  else queued = void 0;
}
function schedule() {
  remaining = 12;
  clearTimeout(queued);
  queued = setTimeout(tick, 0);
}
var assetBase, originalTitles, originalIcons, sidebarStyles, ADOPTED_STYLES, legacySheets, ownIcon, queued, remaining, runtime;
var init_civica_ui = __esm({
  "ui/src/civica-ui.ts"() {
    init_theme_settings();
    init_sidebar_badges();
    init_legacy_card_styles();
    init_square_corners();
    init_energy_charts();
    init_package();
    assetBase = new URL("./brand/", import.meta.url);
    originalTitles = /* @__PURE__ */ new Map();
    originalIcons = /* @__PURE__ */ new Map();
    sidebarStyles = /* @__PURE__ */ new Set();
    ADOPTED_STYLES = { ...LEGACY_CARD_STYLES, ...SQUARE_CORNER_STYLES };
    legacySheets = /* @__PURE__ */ new Map();
    remaining = 0;
    runtime = window;
    if (!runtime.__civicaUiInstalled) {
      runtime.__civicaUiInstalled = true;
      for (const event of ["location-changed", "popstate", "settheme", "hass-notification"]) window.addEventListener(event, schedule);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) schedule();
      });
      customElements.whenDefined("ha-pick-theme-row").then(schedule);
      customElements.whenDefined("ha-sidebar").then(schedule);
      customElements.whenDefined("ha-gauge").then(schedule);
      let themeTick;
      new MutationObserver(() => {
        clearTimeout(themeTick);
        themeTick = setTimeout(enhance, 100);
      }).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });
      schedule();
    }
  }
});

// ui/src/action-links.ts
var action_links_exports = {};
__export(action_links_exports, {
  CivicaActionLinks: () => CivicaActionLinks
});
function readConfig(value) {
  const links = value?.links;
  if (!Array.isArray(links) || !links.length) throw new Error("Add at least one link with a name and a local path.");
  return { links: links.map((link, index) => {
    if (!link || typeof link.name !== "string" || !link.name.trim()) throw new Error(`Link ${index + 1} needs a name.`);
    const path = link.path;
    if (typeof path !== "string" || /[\s\\\u0000-\u001f\u007f]/.test(path) || !(path.startsWith("/") && !path.startsWith("//") || path.startsWith("#") && path.length > 1)) {
      throw new Error(`Link ${index + 1} needs a local path beginning with / or a fragment beginning with #.`);
    }
    const destination = new URL(path, location.href);
    if (destination.origin !== location.origin) throw new Error(`Link ${index + 1} must stay on this Home Assistant site.`);
    return { name: link.name.trim(), path };
  }) };
}
var CSS4, CivicaActionLinks, registry2;
var init_action_links = __esm({
  "ui/src/action-links.ts"() {
    CSS4 = `
:host { display:block; font:700 var(--civica-font-size-body,19px)/1.3 var(--ha-font-family-body,Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif); }
* { box-sizing:border-box; }
ul { display:flex; flex-wrap:wrap; gap:12px 32px; list-style:none; padding:0; margin:0; }
li { min-width:0; max-width:100%; }
a, a:visited { display:flex; align-items:center; gap:12px; min-height:44px; max-width:100%; padding:2px 0; color:var(--link-color, var(--primary-color)); text-decoration:none; }
.label { text-decoration:underline; text-decoration-thickness:1px; text-underline-offset:.16em; overflow-wrap:anywhere; }
.circle { display:flex; align-items:center; justify-content:center; flex:0 0 40px; width:40px; height:40px; border-radius:50%; color:var(--primary-text-color); background:color-mix(in srgb, var(--civica-brand-primary, var(--primary-color)) 20%, var(--card-background-color)); }
svg { display:block; width:24px; height:24px; }
a:hover, a:active { color:var(--civica-action-hover, var(--dark-primary-color)); }
a:hover .label, a:active .label { text-decoration-thickness:3px; }
a:focus-visible { color:var(--civica-focus-text, var(--primary-text-color)); background:var(--civica-focus-background, var(--ha-color-focus)); outline:3px solid var(--civica-focus-background, var(--ha-color-focus)); box-shadow:0 3px 0 var(--civica-focus-text, var(--primary-text-color)); }
a:focus-visible .label { text-decoration:none; }
a:focus-visible .circle { color:var(--civica-focus-background, var(--ha-color-focus)); background:var(--civica-focus-text, var(--primary-text-color)); }
@media (forced-colors:active) {
  a, a:visited, a:hover { color:LinkText; }
  .circle, a:focus-visible .circle { color:LinkText; background:Canvas; border:1px solid LinkText; }
  a:focus-visible { color:LinkText; background:Canvas; outline-color:Highlight; box-shadow:none; }
}
`;
    CivicaActionLinks = class extends HTMLElement {
      links = [];
      list;
      constructor() {
        super();
        const root = this.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = CSS4;
        this.list = document.createElement("ul");
        this.list.setAttribute("role", "list");
        root.append(style, this.list);
      }
      setConfig(value) {
        const config = readConfig(value);
        this.links = config.links;
        this.list.replaceChildren(...this.links.map(({ name, path }) => {
          const item = document.createElement("li");
          const link = document.createElement("a");
          link.setAttribute("href", path);
          const circle = document.createElement("span");
          circle.className = "circle";
          circle.setAttribute("aria-hidden", "true");
          const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("viewBox", "0 0 24 24");
          svg.setAttribute("focusable", "false");
          const arrow = document.createElementNS("http://www.w3.org/2000/svg", "path");
          arrow.setAttribute("d", "M5 12h14m-6-6 6 6-6 6");
          arrow.setAttribute("fill", "none");
          arrow.setAttribute("stroke", "currentColor");
          arrow.setAttribute("stroke-width", "2");
          svg.append(arrow);
          circle.append(svg);
          const label = document.createElement("span");
          label.className = "label";
          label.textContent = name;
          link.append(circle, label);
          item.append(link);
          return item;
        }));
      }
      getCardSize() {
        return Math.max(1, Math.ceil(this.links.length / 2));
      }
    };
    if (!customElements.get("civica-action-links")) customElements.define("civica-action-links", CivicaActionLinks);
    registry2 = window;
    registry2.customCards ||= [];
    if (!registry2.customCards.some((card) => card.type === "civica-action-links")) registry2.customCards.push({
      type: "civica-action-links",
      name: "Civica action links",
      description: "Clear, labelled links to Home Assistant pages and dashboard pop-ups."
    });
  }
});

// ui/src/index.ts
await customElements.whenDefined("home-assistant");
await Promise.resolve().then(() => (init_civica_ui(), civica_ui_exports));
await Promise.resolve().then(() => (init_action_links(), action_links_exports));
