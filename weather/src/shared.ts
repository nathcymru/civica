// Shared helpers and styles for the Civica weather cards.
import PATHS from './icon-paths.json' with { type: 'json' };
import { MET_OFFICE_LOGO, MET_OFFICE_MARK } from './logo.ts';
import { FLOOD_ICONS, MO_ICONS, SYMBOLS } from './assets.generated.ts';

export { MET_OFFICE_LOGO, MET_OFFICE_MARK };

/** Official Met Office weather symbol for a significant weather code, as an image with its written name as alt text. */
export const symbolImg = (code: number | undefined, name: string, size = 44): string =>
  code !== undefined && SYMBOLS[code] ? `<img class="symbol" src="${SYMBOLS[code]}" width="${size}" height="${Math.round((size * 40) / 44)}" alt="${esc(name)}">` : '';
/** Official Met Office reading icon (thermometer, rain drops, wind, sunrise and so on), decorative. */
/** Official flood warning icons: alert, warning and severe. Decorative; the level is written in words beside it. */
export const floodIcon = (level: 'alert' | 'warning' | 'severe', width = 56): string => (FLOOD_ICONS[level] ? `<img class="flood-icon" src="${FLOOD_ICONS[level]}" width="${width}" height="${Math.round((width * 100) / 120)}" alt="">` : '');
export const moIcon = (name: string, height = 16): string => (MO_ICONS[name] ? `<img class="mo-icon" src="${MO_ICONS[name]}" height="${height}" alt="">` : '');

export type Variant = 'civica' | 'met-office';
export type WindUnit = 'mph' | 'entity';

/** Escape text before it goes into an HTML template. */
export const esc = (v: unknown): string => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const ICON_PATHS = PATHS as Record<string, string>;
/** Material Design Icons, hosted in this repository. Icons inherit the text colour. */
export const icon = (name: string, size = 24): string =>
  `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="${ICON_PATHS[name] ?? ICON_PATHS['alert']}"/></svg>`;

// The 30 significant weather codes the Met Office publishes. Code 4 is not used.
export interface Symbol { name: string; icon: string; code?: number }
export const WEATHER_CODES: Record<number, Symbol> = {
  0: { name: 'Clear night', icon: 'weather-night' },
  1: { name: 'Sunny', icon: 'weather-sunny' },
  2: { name: 'Partly cloudy', icon: 'weather-night-partly-cloudy' },
  3: { name: 'Partly cloudy', icon: 'weather-partly-cloudy' },
  5: { name: 'Mist', icon: 'weather-hazy' },
  6: { name: 'Fog', icon: 'weather-fog' },
  7: { name: 'Cloudy', icon: 'weather-cloudy' },
  8: { name: 'Overcast', icon: 'weather-cloudy' },
  9: { name: 'Light rain shower', icon: 'weather-partly-rainy' },
  10: { name: 'Light rain shower', icon: 'weather-partly-rainy' },
  11: { name: 'Drizzle', icon: 'weather-rainy' },
  12: { name: 'Light rain', icon: 'weather-rainy' },
  13: { name: 'Heavy rain shower', icon: 'weather-pouring' },
  14: { name: 'Heavy rain shower', icon: 'weather-pouring' },
  15: { name: 'Heavy rain', icon: 'weather-pouring' },
  16: { name: 'Sleet shower', icon: 'weather-snowy-rainy' },
  17: { name: 'Sleet shower', icon: 'weather-snowy-rainy' },
  18: { name: 'Sleet', icon: 'weather-snowy-rainy' },
  19: { name: 'Hail shower', icon: 'weather-hail' },
  20: { name: 'Hail shower', icon: 'weather-hail' },
  21: { name: 'Hail', icon: 'weather-hail' },
  22: { name: 'Light snow shower', icon: 'weather-partly-snowy' },
  23: { name: 'Light snow shower', icon: 'weather-partly-snowy' },
  24: { name: 'Light snow', icon: 'weather-snowy' },
  25: { name: 'Heavy snow shower', icon: 'weather-snowy-heavy' },
  26: { name: 'Heavy snow shower', icon: 'weather-snowy-heavy' },
  27: { name: 'Heavy snow', icon: 'weather-snowy-heavy' },
  28: { name: 'Thunder shower', icon: 'weather-lightning-rainy' },
  29: { name: 'Thunder shower', icon: 'weather-lightning-rainy' },
  30: { name: 'Thunder', icon: 'weather-lightning' },
};
// Home Assistant condition names, used only when a forecast has no Met Office code.
const withCode = (n: number): Symbol => ({ ...WEATHER_CODES[n], code: n });
const CONDITIONS: Record<string, Symbol> = {
  'clear-night': withCode(0), sunny: withCode(1), partlycloudy: withCode(3), cloudy: withCode(7), fog: withCode(6),
  rainy: withCode(12), pouring: withCode(15), snowy: withCode(24), 'snowy-rainy': withCode(18), hail: withCode(21),
  lightning: withCode(30), 'lightning-rainy': withCode(28), windy: { name: 'Windy', icon: 'weather-windy' }, 'windy-variant': { name: 'Windy', icon: 'weather-windy' },
  exceptional: { name: 'Severe weather', icon: 'weather-tornado' },
};
export function symbolFor(code: unknown, condition?: unknown): Symbol {
  const n = Number(code);
  if (code !== undefined && code !== null && Number.isInteger(n) && WEATHER_CODES[n]) return withCode(n);
  return CONDITIONS[String(condition ?? '')] ?? { name: 'Not available', icon: 'cancel' };
}

export const num = (v: unknown): number | null => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
export const MISSING = 'Not available';

export function fmtTemp(v: unknown): string {
  const n = num(v);
  return n === null ? '–' : `${Math.round(n)}°`;
}
export function fmtPercent(v: unknown): string {
  const n = num(v);
  return n === null ? MISSING : `${Math.round(n)}%`;
}

const TO_MPH: Record<string, number> = { 'km/h': 0.621371, 'm/s': 2.236936, mph: 1, kn: 1.150779, 'ft/s': 0.681818 };
/** Wind speed in mph (default) or in the unit the weather entity reports. */
export function fmtWind(v: unknown, unit: string | undefined, want: WindUnit): string {
  const n = num(v);
  if (n === null) return MISSING;
  const from = unit ?? 'km/h';
  if (want === 'mph' && TO_MPH[from]) return `${Math.round(n * TO_MPH[from])}mph`;
  return `${Math.round(n)}${from.replace('km/h', 'km/h')}`;
}
export function fmtVisibility(v: unknown, unit: string | undefined): string {
  const n = num(v);
  if (n === null) return MISSING;
  const u = unit ?? 'km';
  return `${n >= 100 ? Math.round(n) : Math.round(n * 10) / 10}${u === 'mi' ? ' miles' : u}`;
}
export function fmtPressure(v: unknown, unit: string | undefined): string {
  const n = num(v);
  return n === null ? MISSING : `${Math.round(n)}${unit ?? 'hPa'}`;
}

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const POINTS16 = ['north', 'north northeast', 'northeast', 'east northeast', 'east', 'east southeast', 'southeast', 'south southeast', 'south', 'south southwest', 'southwest', 'west southwest', 'west', 'west northwest', 'northwest', 'north northwest'];
/** The sixteen-point compass wording used on the Met Office detailed forecast. */
export function windFrom16(deg: unknown): string {
  const n = num(deg);
  return n === null ? '' : POINTS16[Math.round((((n % 360) + 360) % 360) / 22.5) % 16];
}
/** The compass point the wind blows from. */
export function windFrom(deg: unknown): string {
  const n = num(deg);
  return n === null ? '' : POINTS[Math.round((((n % 360) + 360) % 360) / 45) % 8];
}

export interface Hass { language?: string; locale?: { language?: string; time_format?: string }; config?: { time_zone?: string }; states: Record<string, any>; connection: any; callWS?: (m: any) => Promise<any> }
const lang = (h: Hass | undefined) => h?.locale?.language || h?.language || 'en-GB';
function hour12(h: Hass | undefined): boolean | undefined {
  const f = h?.locale?.time_format;
  return f === '12' ? true : f === '24' ? false : undefined;
}
export function fmtTime(value: string | Date | undefined | null, h: Hass | undefined): string {
  if (!value) return MISSING;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return MISSING;
  return new Intl.DateTimeFormat(lang(h), { hour: hour12(h) === false ? '2-digit' : 'numeric', minute: '2-digit', hour12: hour12(h), timeZone: h?.config?.time_zone }).format(d);
}
export function fmtHour(value: string, h: Hass | undefined): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return MISSING;
  const opts = { hour: 'numeric' as const, hour12: hour12(h), timeZone: h?.config?.time_zone };
  const f = new Intl.DateTimeFormat(lang(h), opts);
  // A 24-hour clock has no am or pm, so write the hour as 03:00 rather than a bare 03.
  if (!f.formatToParts(d).some((p) => p.type === 'dayPeriod')) return new Intl.DateTimeFormat(lang(h), { ...opts, hour: '2-digit', minute: '2-digit' }).format(d);
  return f.format(d);
}
export function fmtDay(value: string, h: Hass | undefined, style: 'short' | 'long' = 'short'): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return MISSING;
  return new Intl.DateTimeFormat(lang(h), { weekday: style, ...(style === 'long' ? { day: 'numeric', month: 'long' } : { day: 'numeric' }), timeZone: h?.config?.time_zone }).format(d);
}
export function fmtDateTime(value: string | undefined, h: Hass | undefined): string {
  if (!value) return MISSING;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return MISSING;
  return new Intl.DateTimeFormat(lang(h), { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: hour12(h), timeZone: h?.config?.time_zone }).format(d);
}
/** The calendar day in the household time zone, to group hours under a day name. */
export function dayKey(value: string, h: Hass | undefined): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: h?.config?.time_zone }).format(new Date(value));
}

export const isUnavailable = (s: any) => !s || s.state === 'unavailable' || s.state === 'unknown';

/**
 * Colours from the Met Office's published warning scheme. They carry the severity,
 * so they are not taken from the theme. The level is also written in words.
 */
export const WARNING_COLOURS = {
  yellow: { fill: '#ffe923', on: '#0d0d0c' },
  amber: { fill: '#ff9900', on: '#0d0d0c' },
  red: { fill: '#ca0a37', on: '#ffffff' },
} as const;

export const BASE_STYLES = `
:host { display: block; min-width: 0; }
*, *::before, *::after { box-sizing: border-box; }
ha-card { --ground: var(--card-background-color); --panel: var(--secondary-background-color); --fg: var(--primary-text-color); --fg-muted: var(--secondary-text-color); --edge: var(--divider-color); --pick: var(--primary-color); --on-pick: var(--text-primary-color);
  display: block; overflow: hidden; background: var(--ground); color: var(--fg); border: 1px solid var(--edge); border-radius: 0; box-shadow: none;
  font-family: var(--ha-font-family-body, Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif); font-size: var(--civica-font-size-body, 19px); line-height: 1.4; font-variant-numeric: tabular-nums; }
/* Met Office palette, measured from the published forecast page. These sit outside the Civica theme by design. */
ha-card[data-variant="met-office"] { --ground: #365e79; --panel: rgba(13, 13, 12, 0.4); --panel-strong: rgba(13, 13, 12, 0.5); --fg: #ffffff; --fg-muted: #ffffff; --edge: transparent; --pick: #c4e90c; --on-pick: #0d0d0c; --rain: #44c4f3; }
ha-card[data-bare] { background: transparent; border: 0; overflow: visible; }
ha-card[data-bare] .body { padding: 0; }
.body { padding: 15px; display: flex; flex-direction: column; gap: 15px; }
@media (min-width: 641px) { .body { padding: 20px; } }
.head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 15px; }
.title { margin: 0; font-size: var(--ha-card-header-font-size, 22px); font-weight: var(--ha-font-weight-heading, 700); line-height: 1.25; }
.logo { display: block; height: 22px; width: auto; flex: none; }
.logo-bar { display: flex; align-items: center; background: rgba(13, 13, 12, 0.85); padding: 10px 15px; }
.small { font-size: var(--civica-font-size-small, 16px); }
.muted { color: var(--fg-muted); }
ha-card[data-variant="civica"] .muted { color: var(--secondary-text-color); }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.icon { display: inline-block; flex: none; vertical-align: middle; }
.panel { background: var(--panel); padding: 12px 15px; min-width: 0; }
.notice { margin: 0; }
.footer { margin: 0; }
a, .link { color: var(--link-color); }
ha-card[data-variant="met-office"] a { color: #ffffff; }
:focus-visible { outline: var(--ha-border-width-lg, 3px) solid var(--ha-color-focus, #ffdd00); outline-offset: 0; box-shadow: 0 -2px var(--ha-color-focus, #ffdd00), 0 4px var(--civica-focus-text, #0b0c0c); }
button { font: inherit; color: inherit; }
.metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; margin: 0; padding: 0; list-style: none; }
.metric { background: var(--panel); padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.metric dt, .metric .label { font-size: var(--civica-font-size-small, 16px); display: flex; align-items: center; gap: 6px; }
.metric dd, .metric .value { margin: 0; font-weight: 700; font-size: 22px; line-height: 1.2; overflow-wrap: anywhere; }
dl.metrics dd small { font-weight: 400; font-size: var(--civica-font-size-small, 16px); }
.wind-arrow { display: inline-block; }
@media (prefers-reduced-motion: no-preference) { .wind-arrow { transition: transform 0.3s; } }
`;

/** Home Assistant calls these when the user changes a theme; nothing to do beyond a repaint. */
export abstract class CivicaCard<C extends { type: string; variant?: Variant; bare?: boolean }> extends HTMLElement {
  protected _hass?: Hass;
  protected config!: C;
  protected root: ShadowRoot;
  private raf = 0;
  constructor() { super(); this.root = this.attachShadow({ mode: 'open' }); }
  abstract validate(config: Partial<C>): void;
  abstract draw(): void;
  getCardSize(): number { return 4; }
  getGridOptions(): { columns: number | 'full'; min_columns?: number; rows: number | 'auto' } { return { columns: 12, min_columns: 6, rows: 'auto' }; }
  setConfig(config: Partial<C>): void {
    if (!config || !config.type) throw new Error('"type" is required');
    if (config.variant !== undefined && config.variant !== 'civica' && config.variant !== 'met-office') throw new Error('"variant" must be "civica" or "met-office"');
    this.validate(config);
    this.config = config as C;
    this.schedule();
  }
  set hass(h: Hass) { this._hass = h; this.schedule(); }
  protected get variant(): Variant { return this.config?.variant ?? this.defaultVariant; }
  protected defaultVariant: Variant = 'met-office';
  protected pageMode = false;
  /** Repaint at most once per frame, however many state changes arrive. */
  protected schedule(): void {
    if (!this.config || !this._hass || this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); });
  }
  private markup(inner: string, extraStyles: string, cardStyle: string): string {
    return `<style>${BASE_STYLES}${extraStyles}</style><ha-card data-variant="${this.variant}"${this.config?.bare ? ' data-bare' : ''}${this.pageMode ? ' data-page' : ''}${cardStyle ? ` style="${cardStyle}"` : ''}>${inner}</ha-card>`;
  }
  protected paint(inner: string, extraStyles = '', cardStyle = ''): void {
    this.root.innerHTML = this.markup(inner, extraStyles, cardStyle);
  }
  /**
   * Repaint by patching the existing elements instead of replacing them. Home Assistant sets `hass` on every
   * state change anywhere in the house, so a card that rebuilt its markup each time would restart animated
   * backgrounds, reload embedded video, drop scroll positions and lose keyboard focus. Elements that the
   * card manages itself are marked with data-slot and are left alone. Listeners must be delegated from the
   * shadow root, because the elements they would be attached to are no longer replaced.
   */
  protected paintInPlace(inner: string, extraStyles = '', cardStyle = ''): void {
    const next = document.createElement('template');
    next.innerHTML = this.markup(inner, extraStyles, cardStyle);
    morphChildren(this.root, next.content);
  }
}

/** Make `from` match `to`, reusing every element whose tag is unchanged. */
function morphElement(from: Element, to: Element): void {
  for (const a of Array.from(from.attributes)) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
  for (const a of Array.from(to.attributes)) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
  // Cards mounted into a slot manage their own content, and a frame reloads whenever it is touched.
  if (from.hasAttribute('data-slot') || from.localName === 'iframe') return;
  morphChildren(from, to);
}
function morphChildren(from: ParentNode, to: ParentNode): void {
  const a = Array.from(from.childNodes);
  const b = Array.from(to.childNodes);
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    const x = a[i]; const y = b[i];
    if (!y) { x.remove(); continue; }
    if (!x) { from.appendChild(y); continue; }
    if (x.nodeType === 1 && y.nodeType === 1 && (x as Element).localName === (y as Element).localName && (x as Element).getAttribute('data-slot') === (y as Element).getAttribute('data-slot')) morphElement(x as Element, y as Element);
    else if (x.nodeType === 3 && y.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; }
    else x.replaceWith(y);
  }
}

/** Subscribe to a weather entity forecast the way Home Assistant's own weather card does. */
export class ForecastFeed {
  items: any[] = [];
  private unsub?: Promise<() => void>;
  private key = '';
  constructor(private onChange: () => void) {}
  connect(hass: Hass, entityId: string, type: 'hourly' | 'daily'): void {
    const key = `${entityId}|${type}`;
    if (key === this.key) return;
    this.disconnect();
    this.key = key;
    try {
      const p: Promise<() => void> = hass.connection.subscribeMessage((e: { forecast?: any[] }) => { this.items = e.forecast ?? []; this.onChange(); }, { type: 'weather/subscribe_forecast', forecast_type: type, entity_id: entityId });
      this.unsub = p;
      p.catch(() => { this.items = []; this.onChange(); });
    } catch { this.items = []; }
  }
  disconnect(): void {
    const u = this.unsub; this.unsub = undefined; this.key = '';
    u?.then((f) => f()).catch(() => undefined);
  }
}

// The point forecast series that the Met Office Direct integration publishes through its get_forecast_series action.
// The weather entity cannot carry the three-hourly steps or visibility, so they are read here, every 15 minutes at most.
export class SeriesFeed {
  rows: any[] = [];
  private key = '';
  private fetchedAt = 0;
  private busy = false;
  constructor(private onChange: () => void) {}
  connect(hass: Hass, interval: 'three_hourly' | 'hourly' | 'daily' = 'three_hourly'): void {
    if (this.busy) return;
    if (this.key === interval && Date.now() - this.fetchedAt < 900_000) return;
    this.key = interval; this.busy = true; this.fetchedAt = Date.now();
    if (!hass.callWS) { this.busy = false; return; }
    hass.callWS({
      type: 'call_service', domain: 'metoffice_direct', service: 'get_forecast_series', service_data: { interval }, return_response: true,
    }).then((r: { response?: { available?: boolean; forecast?: any[] } }) => { this.rows = r.response?.available ? (r.response.forecast ?? []) : []; })
      .catch(() => { this.rows = []; })
      .finally(() => { this.busy = false; this.onChange(); });
  }
}

// Daily percentile series from the Met Office Direct integration, for the outlook beyond the point forecast.
export class LongRangeFeed {
  series: Record<string, { unit?: string; rows: Array<{ time: string; values: Record<string, number> }> }> = {};
  private fetchedAt = 0;
  private busy = false;
  constructor(private onChange: () => void) {}
  connect(hass: Hass): void {
    if (this.busy || Date.now() - this.fetchedAt < 10_800_000 || !hass.callWS) return;
    this.busy = true; this.fetchedAt = Date.now();
    hass.callWS({ type: 'call_service', domain: 'metoffice_direct', service: 'get_long_range', service_data: {}, return_response: true })
      .then((r: { response?: { available?: boolean; series?: LongRangeFeed['series'] } }) => { this.series = r.response?.available ? (r.response.series ?? {}) : {}; })
      .catch(() => { this.series = {}; })
      .finally(() => { this.busy = false; this.onChange(); });
  }
}

// Daily Air Quality Index from the Met Office Direct integration (public UK-AIR feeds).
export interface AirQuality {
  forecast?: { place: string; days: Array<{ day: string; index: number; band: string }> };
  current?: { index: number; band: string; pollutants: Array<{ name: string; value: number; unit: string; index: number; band: string; station: string }> } | null;
}
export class AirQualityFeed {
  data: AirQuality | null = null;
  private fetchedAt = 0;
  private busy = false;
  constructor(private onChange: () => void) {}
  connect(hass: Hass): void {
    if (this.busy || Date.now() - this.fetchedAt < 1_800_000 || !hass.callWS) return;
    this.busy = true; this.fetchedAt = Date.now();
    hass.callWS({ type: 'call_service', domain: 'metoffice_direct', service: 'get_air_quality', service_data: {}, return_response: true })
      .then((r: { response?: AirQuality & { available?: boolean } }) => { this.data = r.response?.available ? r.response : null; })
      .catch(() => { this.data = null; })
      .finally(() => { this.busy = false; this.onChange(); });
  }
}
