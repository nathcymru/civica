// Met Office weather warnings and Natural Resources Wales flood warnings in one list of headline banners.
import { CivicaCard, Variant, WARNING_COLOURS, esc, floodIcon, icon } from './shared.ts';
import { LEVEL_ICON, Level, UnifiedAlert, unifyWarnings } from './warnings.ts';

interface AlertsConfig {
  type: string; title?: string; variant?: Variant; bare?: boolean;
  metoffice_entity?: string; metoffice_status?: string; nrw_entity?: string; nrw_status?: string;
  show_metoffice?: boolean; show_nrw?: boolean;
  /** The dashboard path of the Warnings view; each banner opens it with that warning chosen. */
  warnings_path?: string;
}
export const DEFAULT_WARNINGS_PATH = '/dashboard-weather/weather-warnings';

const STYLES = `
.group { display: flex; flex-direction: column; gap: 10px; }
.group > h3 { margin: 0; font-size: 22px; line-height: 1.25; }
.none { margin: 0; font-size: var(--civica-font-size-body, 19px); line-height: 1.3; }
.list { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
.alert { --tone: var(--info-color); display: grid; grid-template-columns: auto minmax(0, 1fr); background: color-mix(in srgb, var(--tone) 12%, var(--card-background-color)); color: var(--primary-text-color); border: 1px solid var(--tone); text-decoration: none; }
.alert--neutral { --tone: var(--secondary-text-color); }
a.alert:hover .alert-title { text-decoration: underline; }
.alert-icon { display: flex; align-items: center; justify-content: center; padding: 8px 10px; background: var(--tone); color: var(--on-tone, var(--card-background-color)); }
.alert-icon--plain { background: color-mix(in srgb, var(--tone) 18%, var(--card-background-color)); }
.alert-body { padding: 8px 12px; min-width: 0; display: flex; flex-direction: column; gap: 2px; justify-content: center; }
.alert-title { margin: 0; font-size: var(--civica-font-size-body, 19px); font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
.alert-title .what { font-weight: 400; }
.alert-body p { margin: 0; overflow-wrap: anywhere; }
.flood-icon { display: block; max-width: none; }
${(Object.keys(WARNING_COLOURS) as Level[]).map((l) => `.alert--${l} { --tone: ${WARNING_COLOURS[l].fill}; --on-tone: ${WARNING_COLOURS[l].on}; }`).join('\n')}
ha-card[data-variant="met-office"] .alert { background: var(--panel); color: #ffffff; border: 1px solid var(--tone); }
ha-card[data-variant="met-office"] .alert--neutral { --tone: rgba(13, 13, 12, 0.5); --on-tone: #ffffff; border-color: rgba(255, 255, 255, 0.4); }
ha-card[data-variant="met-office"] .alert-icon--plain { background: rgba(13, 13, 12, 0.5); }
`;

/** One headline banner: the icon, the type of warning and what it is about, then the time. */
export function bannerHtml(a: UnifiedAlert, href?: string, pick?: { pressed: boolean }): string {
  const ic = a.flood ? `<span class="alert-icon alert-icon--plain">${floodIcon(a.flood, 40)}</span>` : `<span class="alert-icon">${icon(LEVEL_ICON[a.level], 28)}</span>`;
  const body = `<div class="alert-body"><p class="alert-title">${esc(a.type)} <span class="what">${esc(a.subject)}</span></p><p>${esc(a.period)}</p></div>`;
  if (pick) return `<button type="button" class="alert alert--${a.level}" data-key="${esc(a.key)}" aria-pressed="${pick.pressed}">${ic}${body}</button>`;
  return href ? `<a class="alert alert--${a.level}" href="${esc(href)}" data-key="${esc(a.key)}">${ic}${body}</a>` : `<section class="alert alert--${a.level}">${ic}${body}</section>`;
}

function noteHtml(text: string): string {
  return `<section class="alert alert--neutral" role="note"><span class="alert-icon">${icon('information-outline', 28)}</span><div class="alert-body"><p>${esc(text)}</p></div></section>`;
}

export class CivicaWeatherAlertsCard extends CivicaCard<AlertsConfig> {
  protected defaultVariant: Variant = 'civica';
  static getStubConfig() { return { type: 'custom:civica-weather-alerts-card' }; }
  validate(c: Partial<AlertsConfig>) {
    for (const k of ['metoffice_entity', 'metoffice_status', 'nrw_entity', 'nrw_status'] as const) {
      if (c[k] !== undefined && !/^sensor\.[a-z0-9_]+$/.test(c[k]!)) throw new Error(`"${k}" must be a sensor entity ID`);
    }
    if (c.warnings_path !== undefined && !/^\/[A-Za-z0-9_\-/]+$/.test(c.warnings_path)) throw new Error('"warnings_path" must be a dashboard path such as /dashboard-weather/warnings');
  }
  getCardSize() { return 3; }
  draw() {
    const c = this.config; const h = this._hass!;
    const { alerts, metFailed, nrwFailed, stale } = unifyWarnings(h, c);
    const path = c.warnings_path ?? DEFAULT_WARNINGS_PATH;
    const notes = [
      ...(metFailed ? ['Met Office warnings could not be checked. Look at the Met Office website for the latest warnings.'] : []),
      ...(nrwFailed ? ['Flood warnings could not be checked. Look at the Natural Resources Wales website for the latest flood warnings.'] : []),
      ...stale.map((x) => `${x} and may be out of date.`),
    ];
    const list = alerts.length
      ? `<ul class="list">${alerts.map((a) => `<li>${bannerHtml(a, `${path}?alert=${encodeURIComponent(a.key)}`)}</li>`).join('')}</ul>`
      : '<p class="none">None</p>';
    this.paint(`<div class="body"><div class="group"><h3>${esc(c.title ?? 'Warnings')} (${alerts.length})</h3>${list}${notes.map(noteHtml).join('')}</div></div>`, STYLES);
    // A banner opens the Warnings view inside the dashboard rather than reloading the page.
    this.root.querySelectorAll<HTMLAnchorElement>('a.alert').forEach((a) => a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      history.pushState(null, '', a.getAttribute('href')!);
      window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
    }));
  }
}
