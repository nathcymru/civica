// One list for Met Office weather warnings and Natural Resources Wales flood warnings and alerts.
import { Hass, WARNING_COLOURS, esc, fmtDateTime, fmtTime, isUnavailable } from './shared.ts';

export type Level = 'red' | 'amber' | 'yellow';
export type Source = 'met' | 'nrw';

export interface WarningEntities {
  metoffice_entity?: string; metoffice_status?: string; nrw_entity?: string; nrw_status?: string;
}
export const DEFAULT_ENTITIES = {
  metoffice_entity: 'sensor.metoffice_direct_warning_level',
  metoffice_status: 'sensor.metoffice_direct_warnings_api_status',
  nrw_entity: 'sensor.nrw_flood_direct_warnings',
  nrw_status: 'sensor.nrw_flood_direct_api_status',
};

export const ORDER: Record<Level, number> = { red: 0, amber: 1, yellow: 2 };
export const LEVEL_ICON: Record<Level, string> = { red: 'alert-outline', amber: 'alert-outline', yellow: 'alert-outline' };
export const LEVEL_WORD: Record<Level, string> = { red: 'Red', amber: 'Amber', yellow: 'Yellow' };
// The NRW severity codes map one to one onto the three published levels.
export const NRW_LEVEL: Record<number, Level> = { 1: 'red', 2: 'amber', 3: 'yellow' };
export const NRW_FLOOD: Record<number, 'severe' | 'warning' | 'alert'> = { 1: 'severe', 2: 'warning', 3: 'alert' };
export const NRW_TYPE: Record<number, string> = { 1: 'Severe flood warning', 2: 'Flood warning', 3: 'Flood alert' };
export const NRW_URL = 'https://flood-warning.naturalresources.wales/';

/** Impact and likelihood as the Met Office writes them, from the 1 to 4 values the warning feed carries. */
export const IMPACTS = ['Minor', 'Moderate', 'Significant', 'Extreme'];
export const LIKELIHOODS = [
  { word: 'Low', band: '10-25%' }, { word: 'Medium', band: '25-50%' }, { word: 'High', band: '50-75%' }, { word: 'Very high', band: '>75%' },
];

export interface UnifiedAlert {
  key: string; source: Source; level: Level; rank: number;
  type: string; subject: string; period: string; start: number; end: number | null;
  flood?: 'severe' | 'warning' | 'alert'; raw: any;
}
export interface UnifiedWarnings {
  alerts: UnifiedAlert[]; metFailed: boolean; nrwFailed: boolean; stale: string[];
  /** What a person needs to be told when a source cannot be checked: what is wrong and how to put it right. */
  problems: Problem[];
}
export interface Problem { key: string; title: string; detail: string }

/** True when the status sensor says the provider turned the API key down, rather than being briefly unreachable. */
const keyRejected = (status: any): boolean => /authori[sz]ation|api key|\b40[13]\b|forbidden|unauthori[sz]ed|denied/i.test(String(status?.attributes?.last_error ?? ''));
const FIX_KEY = 'Open Settings, then Repairs, and enter a working API key.';
const FIX_WAIT = 'This often clears by itself. If it carries on, open Settings, then Repairs.';

const lang = (h: Hass) => h.locale?.language || h.language || 'en-GB';
const tz = (h: Hass) => h.config?.time_zone;
const ymd = (d: Date, h: Hass) => new Intl.DateTimeFormat('en-CA', { timeZone: tz(h) }).format(d);

/** "Today 9pm", "Wednesday midday": the Met Office way of writing a warning time. */
export function whenWords(value: string, h: Hass, now = new Date()): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz(h), hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(d);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value); const minute = Number(parts.find((p) => p.type === 'minute')?.value);
  const time = minute === 0 && hour === 12 ? 'midday' : minute === 0 && hour === 0 ? 'midnight' : fmtTime(d, h);
  const dayDiff = Math.round((Date.parse(`${ymd(d, h)}T00:00:00Z`) - Date.parse(`${ymd(now, h)}T00:00:00Z`)) / 86400000);
  // Midnight belongs to the day that has just ended, so "until midnight on Tuesday" reads as the end of Tuesday.
  const day = dayDiff === 0 ? 'Today' : dayDiff === 1 ? 'Tomorrow' : new Intl.DateTimeFormat(lang(h), { weekday: 'long', timeZone: tz(h) }).format(d);
  return `${day} ${time}`;
}

const asList = (v: unknown): string[] => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\n+/) : []).map((x) => String(x).trim()).filter(Boolean);
export { asList };

function staleNote(entity: any, h: Hass): string | null {
  const fetched = Date.parse(entity?.attributes?.fetched_at ?? '');
  const limit = Number(entity?.attributes?.stale_after_seconds);
  if (!Number.isFinite(fetched) || !Number.isFinite(limit)) return null;
  return Date.now() - fetched > limit * 1000 ? `last received at ${fmtTime(new Date(fetched), h)}` : null;
}

/** Both sources in one list, highest severity first. A failed source is reported, never shown as an all-clear. */
export function unifyWarnings(h: Hass, c: WarningEntities & { show_metoffice?: boolean; show_nrw?: boolean } = {}): UnifiedWarnings {
  const now = Date.now();
  const out: UnifiedAlert[] = [];
  const stale: string[] = [];
  let metFailed = false; let nrwFailed = false;
  const problems: Problem[] = [];

  if (c.show_metoffice !== false) {
    const s = h.states[c.metoffice_entity ?? DEFAULT_ENTITIES.metoffice_entity];
    const status = h.states[c.metoffice_status ?? DEFAULT_ENTITIES.metoffice_status];
    if (isUnavailable(s) || (status && status.state !== 'available' && !Array.isArray(s?.attributes?.warnings))) {
      metFailed = true;
      problems.push(keyRejected(status)
        ? { key: 'met', title: 'Weather warnings cannot be checked', detail: `The Met Office did not accept the API key. ${FIX_KEY}` }
        : { key: 'met', title: 'Weather warnings cannot be checked', detail: `The Met Office is not responding. ${FIX_WAIT}` });
    } else {
      const note = staleNote(s, h); if (note) { stale.push(`Met Office warnings ${note}`); problems.push({ key: 'met-stale', title: 'Weather warnings may be out of date', detail: `Last received at ${note.replace('last received at ', '')}. ${FIX_WAIT}` }); }
      for (const w of Array.isArray(s.attributes.warnings) ? s.attributes.warnings : []) {
        const level = w.level as Level;
        if (ORDER[level] === undefined || !(Date.parse(w.valid_to) > now)) continue;
        const start = Date.parse(w.valid_from); const end = Date.parse(w.valid_to);
        const types = Array.isArray(w.weather_types) ? w.weather_types.map((t: string) => String(t).toLowerCase()) : [];
        const subject = types.length ? types.join(' and ').replace(/^./, (m: string) => m.toUpperCase()) : 'Weather';
        const period = start > now ? `${whenWords(w.valid_from, h)} to ${whenWords(w.valid_to, h)}` : `Until ${whenWords(w.valid_to, h)}`;
        out.push({ key: `met:${w.id}`, source: 'met', level, rank: ORDER[level], type: `${LEVEL_WORD[level]} warning`, subject, period, start, end, raw: w });
      }
    }
  }

  if (c.show_nrw !== false) {
    const s = h.states[c.nrw_entity ?? DEFAULT_ENTITIES.nrw_entity];
    const status = h.states[c.nrw_status ?? DEFAULT_ENTITIES.nrw_status];
    if (isUnavailable(s) || s.attributes.warnings === null || s.attributes.warnings === undefined || (status && status.state !== 'available' && !Array.isArray(s.attributes.warnings))) {
      nrwFailed = true;
      problems.push(keyRejected(status)
        ? { key: 'nrw', title: 'Flood warnings cannot be checked', detail: `Natural Resources Wales did not accept the API key. ${FIX_KEY}` }
        : { key: 'nrw', title: 'Flood warnings cannot be checked', detail: `Natural Resources Wales is not responding. ${FIX_WAIT}` });
    } else {
      const note = staleNote(s, h); if (note) { stale.push(`Flood warnings ${note}`); problems.push({ key: 'nrw-stale', title: 'Flood warnings may be out of date', detail: `Last received at ${note.replace('last received at ', '')}. ${FIX_WAIT}` }); }
      for (const r of Array.isArray(s.attributes.warnings) ? s.attributes.warnings : []) {
        const level = NRW_LEVEL[r.severity_code];
        if (!level) continue;
        const since = r.raised ? Date.parse(r.raised) : now;
        out.push({
          key: `nrw:${r.area_code}`, source: 'nrw', level, rank: ORDER[level], type: NRW_TYPE[r.severity_code], subject: r.area_name ?? 'Area not named',
          period: r.raised ? `In force since ${fmtDateTime(r.raised, h)}` : 'In force now', start: since, end: null, flood: NRW_FLOOD[r.severity_code], raw: r,
        });
      }
    }
  }
  out.sort((a, b) => a.rank - b.rank || a.start - b.start || a.key.localeCompare(b.key));
  return { alerts: out, metFailed, nrwFailed, stale, problems };
}

/** The outlines of the warning areas, read through the two integrations' response-only actions. */
export interface AreaOutlines { home?: { latitude: number; longitude: number }; areas: Record<string, any> }
export class AreasFeed {
  met: AreaOutlines = { areas: {} };
  nrw: AreaOutlines = { areas: {} };
  private fetchedAt = 0; private signature = ''; private busy = false;
  constructor(private onChange: () => void) {}
  /** Refresh when the set of warnings changes, and at most every ten minutes otherwise. */
  connect(h: Hass, alerts: UnifiedAlert[]): void {
    const wants = (s: Source) => alerts.some((a) => a.source === s);
    const signature = alerts.map((a) => `${a.key}@${a.raw?.version ?? a.raw?.message_changed ?? ''}`).join('|');
    if (!alerts.length || this.busy || !h.callWS) return;
    if (signature === this.signature && Date.now() - this.fetchedAt < 600_000) return;
    this.busy = true; this.signature = signature; this.fetchedAt = Date.now();
    const call = (domain: string, service: string): Promise<AreaOutlines> => h.callWS!({ type: 'call_service', domain, service, service_data: {}, return_response: true })
      .then((r: { response?: AreaOutlines & { available?: boolean } }) => (r.response?.available ? r.response : { areas: {} }))
      .catch(() => ({ areas: {} }));
    Promise.all([wants('met') ? call('metoffice_direct', 'get_warning_areas') : Promise.resolve({ areas: {} } as AreaOutlines), wants('nrw') ? call('nrw_flood_direct', 'get_flood_areas') : Promise.resolve({ areas: {} } as AreaOutlines)])
      .then(([met, nrw]) => { this.met = met; this.nrw = nrw; })
      .finally(() => { this.busy = false; this.onChange(); });
  }
  outline(a: UnifiedAlert): { geometry: any; home?: { latitude: number; longitude: number } } | null {
    const src = a.source === 'met' ? this.met : this.nrw;
    const id = a.source === 'met' ? String(a.raw.id) : String(a.raw.area_code);
    const geometry = src.areas?.[id];
    return geometry ? { geometry, home: src.home } : null;
  }
}

/** Draw the warning outline with the home position. No map tiles are loaded, so nothing leaves the household. */
export function mapSvg(geometry: any, home: { latitude: number; longitude: number } | undefined, level: Level): string {
  const polygons: number[][][][] = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
  const pts: number[][] = polygons.flatMap((p) => p.flatMap((ring) => ring));
  if (!pts.length) return '';
  if (home) pts.push([home.longitude, home.latitude]);
  const lats = pts.map((p) => p[1]); const lons = pts.map((p) => p[0]);
  const minLat = Math.min(...lats); const maxLat = Math.max(...lats); const minLon = Math.min(...lons); const maxLon = Math.max(...lons);
  const k = Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  const spanX = Math.max((maxLon - minLon) * k, 1e-6); const spanY = Math.max(maxLat - minLat, 1e-6);
  const W = 600; const pad = 24; const scale = (W - pad * 2) / spanX; const H = Math.min(Math.round(spanY * scale + pad * 2), 520);
  const fit = Math.min(scale, (H - pad * 2) / spanY);
  const ox = (W - spanX * fit) / 2; const oy = (H - spanY * fit) / 2;
  const px = (p: number[]) => `${(ox + (p[0] - minLon) * k * fit).toFixed(1)},${(oy + (maxLat - p[1]) * fit).toFixed(1)}`;
  const stride = (ring: number[][]) => { const step = Math.max(1, Math.ceil(ring.length / 400)); return ring.filter((_, i) => i % step === 0 || i === ring.length - 1); };
  const path = polygons.map((poly) => poly.map((ring) => `M${stride(ring).map(px).join('L')}Z`).join('')).join('');
  const c = WARNING_COLOURS[level];
  const h = home ? px([home.longitude, home.latitude]).split(',') : null;
  return `<svg class="warn-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the warning area${h ? ', with your home marked' : ''}" preserveAspectRatio="xMidYMid meet">
    <rect width="${W}" height="${H}" fill="rgba(13, 13, 12, 0.35)"/>
    <path d="${path}" fill="${c.fill}" fill-opacity="0.45" stroke="${c.fill}" stroke-width="2.5" fill-rule="evenodd" stroke-linejoin="round"/>
    ${h ? `<circle cx="${h[0]}" cy="${h[1]}" r="9" fill="#ffffff" stroke="#0d0d0c" stroke-width="3"/><circle cx="${h[0]}" cy="${h[1]}" r="3" fill="#0d0d0c"/>` : ''}
  </svg>`;
}

/** The Met Office impact and likelihood grid, with the box for this warning ticked. */
export function matrixHtml(impact: number | null, likelihood: number | null, level: Level): string {
  if (!impact || !likelihood || !IMPACTS[impact - 1] || !LIKELIHOODS[likelihood - 1]) return '';
  const rows = [3, 2, 1, 0].map((l) => `<tr><th scope="row">${esc(LIKELIHOODS[l].word)}<span class="band">${esc(LIKELIHOODS[l].band)}</span></th>${IMPACTS.map((_, i) => {
    const on = l === likelihood - 1 && i === impact - 1;
    return `<td${on ? ` class="on on-${level}" aria-label="${esc(IMPACTS[i])} impact, ${esc(LIKELIHOODS[l].word.toLowerCase())} likelihood: this warning"` : ''}>${on ? '&#10003;' : ''}</td>`;
  }).join('')}</tr>`).join('');
  return `<div class="matrix-scroll" tabindex="0" role="region" aria-label="Impact and likelihood grid, scroll sideways if needed"><table class="matrix"><caption class="vh">Impact and likelihood</caption><thead><tr><td></td>${IMPACTS.map((i) => `<th scope="col">${esc(i)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
