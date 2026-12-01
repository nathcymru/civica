// Met Office weather warnings and Natural Resources Wales flood warnings in one list of headline banners.
import { CivicaCard, Variant, WARNING_COLOURS, esc, floodIcon, icon } from './shared.ts';
import { LEVEL_ICON, Level, Problem, UnifiedAlert, unifyWarnings } from './warnings.ts';

interface AlertsConfig {
  type: string; title?: string; variant?: Variant; bare?: boolean;
  metoffice_entity?: string; metoffice_status?: string; nrw_entity?: string; nrw_status?: string;
  show_metoffice?: boolean; show_nrw?: boolean;
  /** The dashboard path of the Warnings view; each banner opens it with that warning chosen. */
  warnings_path?: string;
}
/** The error banner shown above all other page content when a warnings source cannot be checked. */
export const PROBLEM_STYLES = `.problem { display: flex; flex-direction: column; gap: 4px; padding: 12px 16px; margin: 0; background: var(--civica-danger-fill, #ca3535); color: var(--civica-on-danger, #ffffff); border-bottom: 4px solid #ffffff; }
.problem p { margin: 0; font-size: var(--civica-font-size-body, 19px); line-height: 1.3; overflow-wrap: anywhere; }
.problem .problem-title { font-weight: 700; }
.problem a { color: inherit; font-weight: 700; }`;
export function problemsHtml(problems: Problem[]): string {
  if (!problems.length) return '';
  return `<div class="problem" role="alert">${problems.map((p) => `<p class="problem-title">${esc(p.title)}</p><p>${esc(p.detail)}</p>`).join('')}<p><a href="/config/repairs">Open Repairs</a></p></div>`;
}

export const DEFAULT_WARNINGS_PATH = '/dashboard-weather/weather-warnings';

/** The look shared by every banner, on the Daily forecast page and in the Warnings view. */
export const BANNER_STYLES = `.alert { --tone: var(--info-color); --on-tone: #0d0d0c; --alert-border: 4px; --alert-icon-width: 64px; display: grid; grid-template-columns: var(--alert-icon-width) minmax(0, 1fr); background: #0d0d0c; color: #ffffff; border: var(--alert-border) solid var(--tone); text-decoration: none; }
.alert--neutral { --tone: #6f777b; --on-tone: #ffffff; }
a.alert:hover .alert-title { text-decoration: underline; }
.alert-icon { display: flex; align-items: center; justify-content: center; padding: 8px 0; background: var(--tone); color: var(--on-tone); }
.alert-icon--plain { background: #ffffff; }
.alert-body { padding: 8px 12px; min-width: 0; display: flex; flex-direction: column; gap: 2px; justify-content: center; }
.alert-title { margin: 0; font-size: var(--civica-font-size-body, 19px); font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
.alert-title .what { font-weight: 400; }
.alert-body p { margin: 0; overflow-wrap: anywhere; }
.flood-icon { display: block; max-width: none; }
${(Object.keys(WARNING_COLOURS) as Level[]).map((l) => `.alert--${l} { --tone: ${WARNING_COLOURS[l].fill}; --on-tone: ${WARNING_COLOURS[l].on}; }`).join('\n')}
.alert--flood-alert { --tone: ${WARNING_COLOURS.amber.fill}; } .alert--flood-warning, .alert--flood-severe { --tone: ${WARNING_COLOURS.red.fill}; }
`;

const STYLES = `.group { display: flex; flex-direction: column; gap: 10px; }
.group > h3 { margin: 0; font-size: 22px; line-height: 1.25; }
.none { margin: 0; font-size: var(--civica-font-size-body, 19px); line-height: 1.3; }
.list { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
${BANNER_STYLES}
`;

/** One headline banner: the icon, the type of warning and what it is about, then the time. */
export function bannerHtml(a: UnifiedAlert, href?: string, pick?: { pressed: boolean }): string {
  const ic = a.flood ? `<span class="alert-icon alert-icon--plain">${floodIcon(a.flood, 52)}</span>` : `<span class="alert-icon">${icon(LEVEL_ICON[a.level], 28)}</span>`;
  const body = `<div class="alert-body"><p class="alert-title">${esc(a.type)} <span class="what">${esc(a.subject)}</span></p><p>${esc(a.period)}</p></div>`;
  if (pick) return `<button type="button" class="alert alert--${a.level}${a.flood ? ` alert--flood-${a.flood}` : ''}" data-key="${esc(a.key)}" aria-pressed="${pick.pressed}">${ic}${body}</button>`;
  return href ? `<a class="alert alert--${a.level}${a.flood ? ` alert--flood-${a.flood}` : ''}" href="${esc(href)}" data-key="${esc(a.key)}">${ic}${body}</a>` : `<section class="alert alert--${a.level}${a.flood ? ` alert--flood-${a.flood}` : ''}">${ic}${body}</section>`;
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
    const { alerts, metFailed, nrwFailed, problems } = unifyWarnings(h, c);
    const path = c.warnings_path ?? DEFAULT_WARNINGS_PATH;
    const unchecked = alerts.length === 0 && (metFailed || nrwFailed);
    const list = alerts.length
      ? `<ul class="list">${alerts.map((a) => `<li>${bannerHtml(a, `${path}?alert=${encodeURIComponent(a.key)}`)}</li>`).join('')}</ul>`
      : `<p class="none">${unchecked ? 'Not available' : 'None'}</p>`;
    this.paint(`${c.bare ? '' : problemsHtml(problems)}<div class="body"><div class="group"><h3>${esc(c.title ?? 'Warnings')}${unchecked ? '' : ` (${alerts.length})`}</h3>${list}</div></div>`, STYLES + PROBLEM_STYLES);
    // A banner opens the Warnings view inside the dashboard rather than reloading the page.
    this.root.querySelectorAll<HTMLAnchorElement>('a.alert').forEach((a) => a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      history.pushState(null, '', a.getAttribute('href')!);
      window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
    }));
  }
}
