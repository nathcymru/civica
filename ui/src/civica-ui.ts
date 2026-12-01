import { selectedVariant } from './theme-settings';
import type { CivicaThemeSettings, ThemeHass } from './theme-settings';
import { badgeStyles, updateBadges } from './sidebar-badges';
import { LEGACY_CARD_STYLES } from './legacy-card-styles';
import { SQUARE_CORNER_STYLES } from './square-corners';
import { updateEnergyCharts } from './energy-charts';
import { version } from '../../package.json';

// The theme tokens are the supported foundation. This small optional adapter
// is limited to known HA elements, native Energy chart presentation and three
// documented project cards. It does not patch Lit, attachShadow, routing,
// native controls, statistics, Map or device services.
const assetBase = new URL('./brand/', import.meta.url);
function assetUrl(path: string) {
  const url = new URL(path, assetBase);
  // Local Home Assistant assets may be cached across companion upgrades.
  url.searchParams.set('v', version);
  return url.href;
}
type App = HTMLElement & { hass?: ThemeHass };
const originalTitles = new Map<HTMLElement, Node[]>();
const originalIcons = new Map<HTMLLinkElement, Record<string, string | null>>();
const sidebarStyles = new Set<HTMLStyleElement>();
// Adopted sheets: the three project cards and the Home Assistant hosts whose
// round corners no theme key reaches.
const ADOPTED_STYLES: Record<string, string> = { ...LEGACY_CARD_STYLES, ...SQUARE_CORNER_STYLES };
const legacySheets = new Map<ShadowRoot, CSSStyleSheet>();
let ownIcon: HTMLLinkElement | undefined;
let queued: ReturnType<typeof setTimeout> | undefined;
let remaining = 0;

function findAll(root: ParentNode, selector: string): HTMLElement[] {
  const found = Array.from(root.querySelectorAll<HTMLElement>(selector));
  for (const element of root.querySelectorAll<HTMLElement>('*')) {
    if (element.shadowRoot) found.push(...findAll(element.shadowRoot, selector));
  }
  return found;
}
function updateBrand(app: App, targets: HTMLElement[]) {
  for (const title of originalTitles.keys()) if (!title.isConnected) originalTitles.delete(title);
  for (const icon of originalIcons.keys()) if (!icon.isConnected) originalIcons.delete(icon);
  for (const style of sidebarStyles) if (!style.isConnected) sidebarStyles.delete(style);
  const name = app.hass?.themes?.theme || app.hass?.selectedTheme?.theme || app.hass?.themes?.default_theme || '';
  const variant = selectedVariant(app.hass);
  const active = !app.hass?.config?.safe_mode && !app.hass?.config?.recovery_mode &&
    Boolean(app.hass?.themes?.themes?.[name]) && Boolean(variant);
  updateBadges(undefined, active);
  updateEnergyCharts(targets.filter(el => el.localName === 'ha-panel-energy'), active, app.hass);
  // Compatibility styles are deliberately scoped to these three project cards.
  // Adopted sheets survive their ordinary innerHTML updates without observers.
  for (const [root, sheet] of legacySheets) {
    if (active && root.host.isConnected) continue;
    root.adoptedStyleSheets = root.adoptedStyleSheets.filter(value => value !== sheet);
    legacySheets.delete(root);
  }
  if (active) for (const host of targets) {
    const css = ADOPTED_STYLES[host.localName];
    if (!css || !host.shadowRoot || legacySheets.has(host.shadowRoot)) continue;
    const sheet = new CSSStyleSheet(); sheet.replaceSync(css);
    host.shadowRoot.adoptedStyleSheets = [...host.shadowRoot.adoptedStyleSheets, sheet];
    legacySheets.set(host.shadowRoot, sheet);
  }
  if (!active) {
    updateBadges(undefined, false);
    for (const [title, children] of originalTitles) title.replaceChildren(...children);
    originalTitles.clear();
    for (const style of sidebarStyles) style.remove();
    sidebarStyles.clear();
    for (const [icon, attributes] of originalIcons) for (const [name, value] of Object.entries(attributes)) value === null ? icon.removeAttribute(name) : icon.setAttribute(name, value);
    originalIcons.clear(); ownIcon?.remove(); ownIcon = undefined;
    return;
  }
  // Theme colours are GOV.UK primaries that all pass 4.5:1 with white, so one
  // white lockup works on every masthead, in light and dark mode. The app
  // icon is the project icon, whatever theme colour is chosen. Never recolour
  // the supplied house and wordmark with CSS filters.
  // Native icon buttons wrap Web Awesome plain/neutral buttons. Override both
  // neutral foreground roles at the icon boundary, not across a whole toolbar:
  // filled buttons and menu surfaces must retain their own foreground pairs.
  const iconForeground = (colour: string) => `--wa-color-neutral-on-quiet: var(${colour}); --wa-color-neutral-on-normal: var(${colour}); --wa-color-on-quiet: var(${colour}); --wa-color-on-normal: var(${colour});`;
  const toolbarIcons = (selector: string) => ['ha-icon-button', 'ha-icon-button-arrow-prev', 'ha-menu-button']
    .flatMap(tag => [`${selector} ${tag}`, `${selector} ::slotted(${tag})`]).join(', ');
  for (const host of targets.filter(el => el.localName === 'hass-subpage' || el.localName === 'ha-top-app-bar-fixed')) {
    if (host.shadowRoot && !host.shadowRoot.querySelector('[data-civica-toolbar]')) {
      const style = document.createElement('style'); style.dataset.civicaToolbar = '';
      style.textContent = host.localName === 'hass-subpage'
        ? `.toolbar { --sidebar-icon-color: var(--app-header-text-color); --sidebar-text-color: var(--app-header-text-color); --wa-focus-ring-color: var(--civica-focus-on-bar); } ${toolbarIcons('.toolbar')} { ${iconForeground('--app-header-text-color')} }`
        : `.top-app-bar { --wa-focus-ring-color: var(--civica-focus-on-bar); } ${toolbarIcons('.top-app-bar')} { ${iconForeground('--app-header-text-color')} }`;
      host.shadowRoot.append(style); sidebarStyles.add(style);
    }
  }
  // Approved exception to the rule against injecting styles into shadow roots
  // (owner decision, 2026-11-30, findings 11, 15 and 16). The gauge track reads
  // the page background colour inside the gauge element, so without this it
  // is invisible on a white card. Neither the dashboard
  // header toolbar nor the toast action sits where a theme key can reach it:
  // the header keeps the dark ring colour set for pale surfaces, and the plain
  // toast action reads the brand button colour instead of the toast text
  // colour. It reuses the style-element mechanism above and adds no new pattern.
  for (const host of targets.filter(el => el.localName === 'ha-gauge')) {
    if (host.shadowRoot && !host.shadowRoot.querySelector('[data-civica-gauge]')) {
      const style = document.createElement('style'); style.dataset.civicaGauge = '';
      style.textContent = `:host { --primary-background-color: var(--civica-gauge-track); }`;
      host.shadowRoot.append(style); sidebarStyles.add(style);
    }
  }
  for (const host of targets.filter(el => el.localName === 'hui-root')) {
    if (host.shadowRoot && !host.shadowRoot.querySelector('[data-civica-header]')) {
      const style = document.createElement('style'); style.dataset.civicaHeader = '';
      // A page can ask for a logo before the first tab by setting --civica-header-logo and
      // --civica-header-logo-display on this host; without them nothing is drawn. The weather dashboard's
      // Warnings tab stays hidden until the page sets --civica-warnings-tab-display.
      style.textContent = `.toolbar { --wa-focus-ring-color: var(--civica-focus-on-bar); }
        .toolbar ha-menu-button { order: -1; }
        ha-tab-group-tab[data-path="weather-warnings"] { display: var(--civica-warnings-tab-display, none); }
        .toolbar::before { content: ''; display: var(--civica-header-logo-display, none); flex: none; align-self: center; width: 150px; max-width: 40vw; height: 20px; margin: 0 8px 0 16px; background: var(--civica-header-logo) no-repeat left center / contain; }
        @media (max-width: 640px) { .toolbar::before { width: 32px; height: 22px; margin: 0 4px 0 8px; background-image: var(--civica-header-mark, var(--civica-header-logo)); } }`;
      host.shadowRoot.append(style); sidebarStyles.add(style);
    }
  }
  for (const host of targets.filter(el => el.localName === 'notification-manager')) {
    if (host.shadowRoot && !host.shadowRoot.querySelector('[data-civica-toast]')) {
      const style = document.createElement('style'); style.dataset.civicaToast = '';
      style.textContent = `ha-toast > ha-button[slot="action"] { --wa-focus-ring-color: var(--ha-color-on-neutral-loud); } ha-toast > ha-button[slot="action"][appearance="plain"] { --wa-color-on-normal: var(--ha-color-on-neutral-loud); }`;
      host.shadowRoot.append(style); sidebarStyles.add(style);
    }
  }
  for (const sidebar of targets.filter(el => el.localName === 'ha-sidebar')) {
    if (sidebar.shadowRoot && !sidebar.shadowRoot.querySelector('[data-civica-sidebar]')) {
      const style = document.createElement('style'); style.dataset.civicaSidebar = '';
      // HA's adopted stylesheet comes after injected styles and sets the icon
      // colour from sidebar-icon-color. Scope that input instead of competing
      // with its equally specific colour declaration.
      style.textContent = `.menu { --sidebar-icon-color: var(--sidebar-menu-button-text-color); --wa-focus-ring-color: var(--civica-focus-on-bar); } .menu ha-icon-button { ${iconForeground('--sidebar-menu-button-text-color')} } ${badgeStyles}`;
      sidebar.shadowRoot.append(style); sidebarStyles.add(style);
    }
    updateBadges(sidebar.shadowRoot || undefined);
    const title = sidebar.shadowRoot?.querySelector<HTMLElement>('.title');
    if (!title) continue;
    let logo = title.querySelector<HTMLImageElement>('img[data-civica-logo]');
    if (!logo) {
      if (!originalTitles.has(title)) originalTitles.set(title, Array.from(title.childNodes));
      logo = document.createElement('img'); logo.dataset.civicaLogo = ''; logo.alt = 'Civica';
      logo.style.cssText = 'display:block;width:100%;max-width:176px;height:auto;box-sizing:border-box;padding:5px 8px;';
      title.replaceChildren(logo);
    }
    const logoUrl = assetUrl('core/lockup-white.svg');
    if (logo.src !== logoUrl) logo.src = logoUrl;
  }
  const icons = document.querySelectorAll<HTMLLinkElement>('link[rel="icon"],link[rel="shortcut icon"],link[rel="apple-touch-icon"]');
  if (!icons.length && !ownIcon) { ownIcon = document.createElement('link'); ownIcon.rel = 'icon'; document.head.append(ownIcon); }
  for (const icon of [...icons, ...(ownIcon ? [ownIcon] : [])]) {
    if (!originalIcons.has(icon) && icon !== ownIcon) originalIcons.set(icon, Object.fromEntries(['href', 'type', 'sizes'].map(name => [name, icon.getAttribute(name)])));
    const touchIcon = icon.rel === 'apple-touch-icon';
    const target = touchIcon ? 'icons/app-icon-512.png' : 'icons/app-icon.svg';
    const href = assetUrl(target);
    if (icon.href !== href) icon.href = href;
    icon.type = touchIcon ? 'image/png' : 'image/svg+xml';
    icon.sizes.value = touchIcon ? '512x512' : 'any';
  }
}

export function enhance() {
  const app = document.querySelector<App>('home-assistant');
  if (!app?.hass || !app.shadowRoot) return;
  // Query only on startup/navigation/theme changes, with bounded retries for
  // lazy-rendered roots. Never observe state updates across the whole app.
  const targets = findAll(app.shadowRoot, ['ha-pick-theme-row','ha-sidebar','hass-subpage','ha-top-app-bar-fixed','hui-root','notification-manager','ha-panel-energy','ha-gauge', ...Object.keys(ADOPTED_STYLES)].join(','));
  for (const row of targets.filter(el => el.localName === 'ha-pick-theme-row')) {
    const root = row.shadowRoot;
    const native = root?.querySelector('ha-theme-settings');
    if (!root || !native) continue;
    let control = root.querySelector<CivicaThemeSettings>('civica-theme-settings');
    if (!control) { control = document.createElement('civica-theme-settings') as CivicaThemeSettings; native.after(control); }
    control.hass = app.hass;
  }
  updateBrand(app, targets);
}
function tick() { enhance(); if (--remaining > 0) queued = setTimeout(tick, 500); else queued = undefined; }
function schedule() { remaining = 12; clearTimeout(queued); queued = setTimeout(tick, 0); }

const runtime = window as unknown as { __civicaUiInstalled?: boolean };
if (!runtime.__civicaUiInstalled) {
  runtime.__civicaUiInstalled = true;
  for (const event of ['location-changed', 'popstate', 'settheme', 'hass-notification']) window.addEventListener(event, schedule);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(); });
  customElements.whenDefined('ha-pick-theme-row').then(schedule);
  customElements.whenDefined('ha-sidebar').then(schedule);
  customElements.whenDefined('ha-gauge').then(schedule);
  // HA applies cross-device theme changes to the document's inline variables.
  // Observe only that attribute; coalesce without repeating startup retries.
  let themeTick: ReturnType<typeof setTimeout> | undefined;
  new MutationObserver(() => { clearTimeout(themeTick); themeTick = setTimeout(enhance, 100); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  schedule();
}
