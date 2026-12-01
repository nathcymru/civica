// Met Office weather warnings and Natural Resources Wales flood warnings, shown as icon-led alerts.
import { CivicaCard, Variant, WARNING_COLOURS, esc, floodIcon, fmtDateTime, fmtTime, icon, isUnavailable } from './shared.ts';

type Level = 'red' | 'amber' | 'yellow';
interface AlertsConfig {
  type: string; title?: string; variant?: Variant; bare?: boolean;
  metoffice_entity?: string; metoffice_status?: string; nrw_entity?: string; nrw_status?: string;
  show_metoffice?: boolean; show_nrw?: boolean;
}
const D = {
  metoffice_entity: 'sensor.metoffice_direct_warning_level',
  metoffice_status: 'sensor.metoffice_direct_warnings_api_status',
  nrw_entity: 'sensor.nrw_flood_direct_warnings',
  nrw_status: 'sensor.nrw_flood_direct_api_status',
};
const ORDER: Record<Level, number> = { red: 0, amber: 1, yellow: 2 };
// One icon per level, so the level is clear without colour: octagon for red, triangle for amber, circle for yellow.
const LEVEL_ICON: Record<Level, string> = { red: 'alert-octagon', amber: 'alert', yellow: 'alert-circle-outline' };
const LEVEL_WORD: Record<Level, string> = { red: 'Red', amber: 'Amber', yellow: 'Yellow' };
// The NRW severity codes, mapped one to one onto the same three published levels.
const NRW_LEVEL: Record<number, Level> = { 1: 'red', 2: 'amber', 3: 'yellow' };


const STYLES = `
.group { display: flex; flex-direction: column; gap: 10px; }
.group > h3 { margin: 0; font-size: 22px; line-height: 1.25; }
.alert { --tone: var(--info-color); display: grid; grid-template-columns: auto minmax(0, 1fr); background: color-mix(in srgb, var(--tone) 12%, var(--card-background-color)); color: var(--primary-text-color); border: 1px solid var(--tone); }
.alert--neutral { --tone: var(--secondary-text-color); }
.alert-icon { display: flex; align-items: flex-start; justify-content: center; padding: 12px; background: var(--tone); color: var(--on-tone, var(--card-background-color)); }
.alert-body { padding: 12px 15px; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.alert-title { margin: 0; font-size: var(--civica-font-size-body, 19px); font-weight: 700; line-height: 1.3; }
.alert-body p { margin: 0; overflow-wrap: anywhere; }
.alert-body details { margin: 0; }
.alert-body summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; text-decoration: underline; }
.alert-body .full { white-space: pre-line; margin: 0 0 8px; }
.alert-body h5 { margin: 8px 0 2px; font-size: var(--civica-font-size-body, 19px); font-weight: 700; line-height: 1.3; }
.alert-body ul { margin: 0; padding-left: 22px; }
.alert-body .when { margin: 0; }
.none { margin: 0; font-size: var(--civica-font-size-body, 19px); line-height: 1.3; }
.alert-icon--plain { background: color-mix(in srgb, var(--tone) 18%, var(--card-background-color)); align-items: center; }
.flood-icon { display: block; max-width: none; }
.hazard { display: inline-flex; align-items: center; gap: 6px; }
${(Object.keys(WARNING_COLOURS) as Level[]).map((l) => `.alert--${l} { --tone: ${WARNING_COLOURS[l].fill}; --on-tone: ${WARNING_COLOURS[l].on}; }`).join('\n')}
ha-card[data-variant="met-office"] .alert { background: var(--panel); color: #ffffff; border: 1px solid var(--tone); }
ha-card[data-variant="met-office"] .alert--neutral { --tone: rgba(13, 13, 12, 0.5); --on-tone: #ffffff; border-color: rgba(255, 255, 255, 0.4); }
ha-card[data-variant="met-office"] .alert:not(.alert--neutral):not(.alert--red):not(.alert--amber):not(.alert--yellow) { --tone: rgba(13, 13, 12, 0.5); --on-tone: #ffffff; border-color: rgba(255, 255, 255, 0.4); }
ha-card[data-variant="met-office"] .alert-icon--plain { background: rgba(13, 13, 12, 0.5); }
ha-card[data-variant="met-office"] .alert-body a, ha-card[data-variant="met-office"] .alert-body summary { color: #ffffff; }
.alert--neutral { --on-tone: var(--card-background-color); }
`;

interface Section { heading: string; items?: string[]; text?: string }
interface Shown { level?: Level; title: string; lines: string[]; full?: string; sections?: Section[]; link?: { href: string; label: string }; open?: boolean; hazard?: string; neutral?: boolean; flood?: 'alert' | 'warning' | 'severe'; footLink?: boolean }
const NRW_URL = 'https://flood-warning.naturalresources.wales/';
const NRW_ICON: Record<number, 'alert' | 'warning' | 'severe'> = { 1: 'severe', 2: 'warning', 3: 'alert' };

function alertHtml(a: Shown): string {
  const tone = a.level ? `alert--${a.level}` : a.neutral ? 'alert--neutral' : '';
  const ic = a.level ? LEVEL_ICON[a.level] : a.neutral ? 'alert-circle-outline' : 'information-outline';
  return `<section class="alert ${tone}" role="group" aria-label="${esc(a.title)}">
    <span class="alert-icon${a.flood ? ' alert-icon--plain' : ''}">${a.flood ? floodIcon(a.flood, 64) : icon(ic, 28)}</span>
    <div class="alert-body">
      <h4 class="alert-title">${a.hazard ? `<span class="hazard">${icon(a.hazard, 20)}</span> ` : ''}${esc(a.title)}</h4>
      ${a.lines.map((l) => `<p>${esc(l)}</p>`).join('')}
      ${a.footLink ? `<p><a href="${NRW_URL}">Check Natural Resources Wales</a> for information about flood warnings and alerts in this area.</p>` : ''}
      ${a.sections?.length || a.link ? `<details${a.open ? ' open' : ''}><summary>${a.open ? 'Warning details' : 'Read the full warning'}</summary>${(a.sections ?? []).map((x) => `<h5>${esc(x.heading)}</h5>${x.items ? `<ul>${x.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${x.text ? `<p class="full">${esc(x.text)}</p>` : ''}`).join('')}${a.link ? `<p><a href="${esc(a.link.href)}">${esc(a.link.label)}</a></p>` : ''}</details>` : ''}
      ${a.full ? `<details><summary>Read the full message</summary><p class="full">${esc(a.full)}</p></details>` : ''}
    </div>
  </section>`;
}

const GEOHASH = '0123456789bcdefghjkmnpqrstuvwxyz';
/** Geohash of a position, as used in Met Office location page addresses. */
function geohash(lat: number, lon: number, length = 9): string {
  let latR = [-90, 90]; let lonR = [-180, 180]; let bit = 0; let ch = 0; let even = true; let out = '';
  while (out.length < length) {
    const r = even ? lonR : latR; const v = even ? lon : lat; const mid = (r[0] + r[1]) / 2;
    if (v >= mid) { ch = (ch << 1) | 1; r[0] = mid; } else { ch <<= 1; r[1] = mid; }
    even = !even;
    if (++bit === 5) { out += GEOHASH[ch]; bit = 0; ch = 0; }
  }
  return out;
}
const asList = (v: unknown): string[] => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\n+/) : []).map((x) => String(x).trim()).filter(Boolean);

function staleNote(entity: any, h: any): string | null {
  const fetched = Date.parse(entity?.attributes?.fetched_at ?? '');
  const limit = Number(entity?.attributes?.stale_after_seconds);
  if (!Number.isFinite(fetched) || !Number.isFinite(limit)) return null;
  return Date.now() - fetched > limit * 1000 ? `This information was last received at ${fmtTime(new Date(fetched), h)} and may be out of date.` : null;
}

export class CivicaWeatherAlertsCard extends CivicaCard<AlertsConfig> {
  protected defaultVariant: Variant = 'civica';
  static getStubConfig() { return { type: 'custom:civica-weather-alerts-card' }; }
  validate(c: Partial<AlertsConfig>) {
    for (const k of ['metoffice_entity', 'metoffice_status', 'nrw_entity', 'nrw_status'] as const) {
      if (c[k] !== undefined && !/^sensor\.[a-z0-9_]+$/.test(c[k]!)) throw new Error(`"${k}" must be a sensor entity ID`);
    }
  }
  getCardSize() { return 4; }
  draw() {
    const c = this.config;
    const parts: string[] = [];
    if (c.show_metoffice !== false) parts.push(this.metOffice());
    if (c.show_nrw !== false) parts.push(this.nrw());
    this.paint(`<div class="body"><div class="head"><h2 class="title">${esc(c.title ?? 'Weather and flood warnings')}</h2></div>${parts.join('')}</div>`, STYLES);
  }

  private metOffice(): string {
    const h = this._hass!; const c = this.config;
    const s = h.states[c.metoffice_entity ?? D.metoffice_entity];
    const status = h.states[c.metoffice_status ?? D.metoffice_status];
    const heading = '<h3>Met Office weather warnings</h3>';
    // A failed or missing feed is never shown as an all-clear.
    if (isUnavailable(s) || (status && status.state !== 'available' && !Array.isArray(s?.attributes?.warnings))) {
      return `<div class="group">${heading}${alertHtml({ title: 'Warning information is not available', lines: ['The current Met Office warnings could not be checked. Look at the Met Office website for the latest warnings.'], neutral: true })}</div>`;
    }
    const now = Date.now();
    const list = (Array.isArray(s.attributes.warnings) ? s.attributes.warnings : [])
      .filter((w: any) => ORDER[w.level as Level] !== undefined && Date.parse(w.valid_to) > now)
      .sort((a: any, b: any) => ORDER[a.level as Level] - ORDER[b.level as Level] || Date.parse(a.valid_from) - Date.parse(b.valid_from));
    const stale = staleNote(s, h);
    const cards = list.length
      ? list.map((w: any) => {
        const level = w.level as Level; const types = Array.isArray(w.weather_types) ? w.weather_types.join(', ') : '';
        const upcoming = Date.parse(w.valid_from) > now;
        const lines = [
          ...(w.headline && !/warning of/i.test(String(w.headline)) ? [String(w.headline)] : []),
          `${upcoming ? 'Starts' : 'In force from'} ${fmtDateTime(w.valid_from, h)} until ${fmtDateTime(w.valid_to, h)}.`,
        ];
        const expect = asList(w.what_to_expect); const doing = asList(w.what_to_do); const more = String(w.details ?? '').trim();
        const updated = w.update_description ? String(w.update_description).trim() : '';
        const areas = Array.isArray(w.areas) ? w.areas : [];
        const stamp = (w.modified && w.modified !== w.issued && Date.parse(w.modified) > Date.parse(w.issued ?? '') ? `Updated ${fmtDateTime(w.modified, h)}` : w.issued ? `Issued ${fmtDateTime(w.issued, h)}` : '');
        const sections: Section[] = [
          ...(expect.length ? [{ heading: 'What should I expect?', items: expect }] : []),
          ...(doing.length ? [{ heading: 'What should I do?', items: doing }] : []),
          ...(more ? [{ heading: 'Further details', text: more }] : []),
          ...(areas.length ? [{ heading: 'Areas affected', text: areas.join(', ') }] : []),
          ...(stamp ? [{ heading: stamp.startsWith('Updated') ? 'Updated' : 'Issued', text: stamp.replace(/^(Updated|Issued) /, '') }] : []),
          ...(updated ? [{ heading: 'Reason for update', text: updated }] : []),
        ];
        const lat = Number((h as any).config?.latitude); const lon = Number((h as any).config?.longitude);
        const link = Number.isFinite(lat) && Number.isFinite(lon) && w.id ? { href: `https://weather.metoffice.gov.uk/warnings-and-advice/uk-warnings/${geohash(lat, lon)}#${encodeURIComponent(String(w.id))}`, label: 'See this warning on the Met Office website' } : undefined;
        return alertHtml({ level, title: `${LEVEL_WORD[level]} warning${types ? ` of ${types.toLowerCase()}` : ''}${upcoming ? ' (upcoming)' : ''}`, lines, sections, link, open: level !== 'yellow' });
      }).join('')
      : '<p class="none">No warnings</p>';
    return `<div class="group">${heading}${cards}${stale ? alertHtml({ title: 'Information may be out of date', lines: [stale], neutral: true }) : ''}</div>`;
  }

  private nrw(): string {
    const h = this._hass!; const c = this.config;
    const s = h.states[c.nrw_entity ?? D.nrw_entity];
    const status = h.states[c.nrw_status ?? D.nrw_status];
    const heading = '<h3>Natural Resources Wales flood warnings</h3>';
    if (isUnavailable(s) || s.attributes.warnings === null || s.attributes.warnings === undefined || (status && status.state !== 'available' && !Array.isArray(s.attributes.warnings))) {
      return `<div class="group">${heading}${alertHtml({ title: 'Flood warning information is not available', lines: ['Flood warnings could not be checked.'], neutral: true, flood: 'warning', footLink: true })}</div>`;
    }
    const welsh = (h.locale?.language ?? h.language ?? '').startsWith('cy');
    const rows: any[] = Array.isArray(s.attributes.warnings) ? s.attributes.warnings : [];
    const cleared: any[] = Array.isArray(s.attributes.cleared_warnings) ? s.attributes.cleared_warnings : [];
    const stale = staleNote(s, h);
    const cards = rows.length
      ? [...rows].sort((a, b) => a.severity_code - b.severity_code).map((r) => {
        const level = NRW_LEVEL[r.severity_code];
        const raised = r.raised ? `Issued ${fmtDateTime(r.raised, h)}.` : '';
        return alertHtml({
          level, flood: NRW_ICON[r.severity_code], title: `${r.severity ? String(r.severity).replace(/^./, (m: string) => m.toUpperCase()) : 'Flood warning'}: ${r.area_name ?? 'Area not named'}`,
          lines: [...(r.region ? [`Region: ${r.region}.`] : []), ...(r.tidal ? ['This is a tidal flood warning.'] : []), ...(raised ? [raised] : [])],
          full: (welsh && r.message_welsh) || r.message_english || undefined
        });
      }).join('')
      : '<p class="none">No warnings</p>';
    const lifted = cleared.length
      ? `<details><summary>Warnings lifted recently (${cleared.length})</summary>${cleared.map((r) => alertHtml({ neutral: true, title: `${r.area_name ?? 'Area not named'}: no longer in force`, lines: [r.severity_changed ? `Lifted ${fmtDateTime(r.severity_changed, h)}.` : ''].filter(Boolean) })).join('')}</details>`
      : '';
    return `<div class="group">${heading}${cards}${lifted}${stale ? alertHtml({ title: 'Information may be out of date', lines: [stale], neutral: true }) : ''}</div>`;
  }
}
