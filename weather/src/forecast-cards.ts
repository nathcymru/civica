// Forecast cards laid out in the order of the Met Office forecast page:
// next hour, forecast days, hourly forecast, then the selected day's detail cards.
import {
  AirQualityFeed, CivicaCard, ForecastFeed, LongRangeFeed, MET_OFFICE_LOGO, MET_OFFICE_MARK, SeriesFeed, WindUnit, dayKey, esc, fmtDay, fmtHour, fmtTime, fmtWind, isUnavailable, moIcon, num, symbolFor, symbolImg, windFrom, windFrom16,
} from './shared.ts';
import type { Hass } from './shared.ts';
import { CivicaWeatherAlertsCard, PROBLEM_STYLES, problemsHtml } from './alerts-card.ts';
import { unifyWarnings } from './warnings.ts';
import { CivicaSunMoonCard } from './sun-moon-card.ts';

const DEFAULT_ENTITY = 'weather.metoffice_direct';
type Section = 'now' | 'days' | 'hourly' | 'details';
const ALL: Section[] = ['now', 'days', 'hourly', 'details'];
interface ForecastConfig {
  type: string; entity?: string; title?: string; wind_unit?: WindUnit; show_logo?: boolean; sections?: Section[];
  visibility_entity?: string; sun_entity?: string; moon_entity?: string; days?: number; hours?: number; bare?: boolean; show_alerts?: boolean; show_sun_moon?: boolean; map_card?: Record<string, unknown>; video_url?: string; show_video?: boolean; view?: 'daily' | 'detailed' | 'map' | 'long' | 'video' | 'warnings'; variant?: 'civica' | 'met-office';
}

const STYLES = `
ha-card { container-type: inline-size; }
.top { display: flex; align-items: center; gap: 15px; flex-wrap: wrap; background: #0d0d0c; padding: 12px 15px; }
.top .logo { height: 24px; max-width: 100%; }
.top h2 { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.25; }
.page { display: flex; flex-direction: column; gap: 4px; padding: 0; }
.pad { padding: 16px 15px; display: flex; flex-direction: column; gap: 12px; }
.hero { background-size: cover; background-position: center top; background-repeat: no-repeat; min-height: 260px; }
.caps { margin: 0 0 -2px; font-size: 16px; font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase; line-height: 1.25; }
.now-temp { font-size: 56px; font-weight: 700; line-height: 1.05; margin: 0; }
.now-cond { margin: 0; font-size: 28px; font-weight: 700; line-height: 1.15; }
.now-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.chips { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0; list-style: none; }
.chips li { display: inline-flex; align-items: center; gap: 6px; background: var(--panel); padding: 4px 8px; font-size: var(--civica-font-size-small, 16px); line-height: 1.5; }
.mo-icon { display: inline-block; vertical-align: middle; flex: none; }
.symbol { display: block; flex: none; max-width: 100%; height: auto; }
.arrow { display: inline-block; filter: invert(1); }
.tabs, .hours-scroll, .tab { position: relative; }
.tabs { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(84px, 1fr); gap: 4px; overflow-x: auto; margin: 0; padding: 0; list-style: none; }
.tabs li { min-width: 0; }
.tab { width: 100%; min-height: 44px; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 4px 10px; background: var(--panel); border: 0; border-top: 4px solid transparent; border-radius: 0; color: var(--fg); cursor: pointer; text-align: center; }
.tab[aria-pressed="true"] { border-top-color: var(--pick); background: var(--panel-strong); }
.tab .symbol { width: 44px; height: 44px; object-fit: contain; }
.tab .day { font-size: 19px; font-weight: 700; line-height: 1.25; }
.tab .temps { font-size: var(--civica-font-size-small, 16px); line-height: 1.3; }
.tab .temps strong { font-size: 19px; margin-right: 6px; }
.tab .temps span { opacity: 0.8; }
.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; background: var(--panel-strong); padding: 10px 15px; }
.aq-now { margin: 0 0 8px; font-size: 19px; } .aq-list, .aq-days { margin: 0 0 8px; padding: 0; list-style: none; } .aq-days { display: flex; flex-wrap: wrap; gap: 8px; } .aq-days li { display: flex; flex-direction: column; align-items: center; min-width: 64px; padding: 6px; background: var(--panel-strong); }
.aq-index { display: inline-block; min-width: 1.8em; padding: 0 6px; text-align: center; font-weight: 700; background: var(--panel-strong); border: 2px solid currentColor; }
.panel-head h3 { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.25; }
.nav { display: flex; gap: 4px; }
.nav button { min-width: 44px; min-height: 44px; border: 0; border-radius: 0; background: transparent; color: var(--fg); cursor: pointer; font-size: 22px; line-height: 1; }
.nav button:disabled { opacity: 0.4; cursor: default; }
.hours-scroll { overflow-x: auto; background: var(--panel); }
table.hours { border-collapse: collapse; width: max-content; min-width: 100%; }
table.hours th, table.hours td { padding: 6px 4px; text-align: center; vertical-align: middle; font-weight: 400; font-size: 16px; line-height: 1.3; min-width: 72px; }
table.hours thead th { font-size: 16px; font-weight: 600; padding-top: 12px; }
table.hours td .sub { display: block; font-size: 14px; }
table.hours td .cell.wet { color: var(--rain); }
table.hours td .symbol { margin: 0 auto; }
table.hours td .cell { display: flex; flex-direction: column; align-items: center; gap: 2px; }
table.hours td.big { font-size: 19px; font-weight: 700; }
.updated { margin: 0; font-size: var(--civica-font-size-small, 16px); }
.detail-head { display: flex; align-items: center; gap: 10px; background: var(--panel-strong); border-top: 4px solid var(--pick); padding: 12px 15px; }
.detail-head h3 { margin: 0; font-size: 19px; font-weight: 700; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 4px; }
.dcard { background: var(--panel); padding: 16px 15px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.dcard h4 { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.25; }
.dpair { display: flex; gap: 20px; flex-wrap: wrap; }
.dlabel { margin: 0; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
.dvalue { margin: 0; font-size: 36px; font-weight: 700; line-height: 1.15; }
.dword { margin: 0; font-size: 19px; }
.dtext { margin: 0; font-size: 16px; }
.uv-bar { display: flex; height: 8px; margin: 6px 0; position: relative; }
.uv-bar span { flex: 1; }
.uv-pin { position: absolute; top: -5px; width: 18px; height: 18px; border-radius: 50%; background: #ffffff; border: 2px solid #0d0d0c; transform: translateX(-50%); }
.sun-line { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; border-bottom: 1px solid #ffffff; padding-bottom: 6px; }
.sun-times { display: flex; justify-content: space-between; margin: 0; }
.sun-times strong { font-size: 19px; }
.empty { margin: 0; }
@container (max-width: 480px) {
  .now-temp { font-size: 44px; } .now-cond { font-size: 24px; } .dvalue { font-size: 30px; }
  .pad { padding: 12px; } .dcard { padding: 12px; }
}
@container (min-width: 700px) { .pad { padding: 20px; } .now-temp { font-size: 80px; } .now-cond { font-size: 36px; } .dvalue { font-size: 48px; } }

ha-card[data-page] { min-height: 100%; border: 0; overflow: visible; }
.canvas { position: relative; isolation: isolate; min-height: 100%; }
.sky { position: absolute; inset: 0 0 auto 0; height: 520px; z-index: -1; background-size: cover; background-position: center top; background-repeat: no-repeat; }
.sky::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0, 0, 0, 0) 55%, var(--ground)); }
.page-grid { display: grid; gap: 8px; padding: 12px; grid-template-columns: minmax(0, 1fr); grid-template-areas: "now" "alerts" "days" "hourly" "details" "updated"; }
.a-now { grid-area: now; min-width: 0; } .a-alerts { grid-area: alerts; min-width: 0; } .a-days { grid-area: days; min-width: 0; } .a-hourly { grid-area: hourly; min-width: 0; } .a-details { grid-area: details; min-width: 0; display: flex; flex-direction: column; gap: 8px; } .a-updated { grid-area: updated; }
.a-now .hero { min-height: 0; padding-left: 0; padding-right: 0; }
.slot-sun { min-width: 0; }
.dtext.strong { font-size: 24px; font-weight: 700; line-height: 1.2; }
.video-frame { position: relative; aspect-ratio: 16 / 9; background: #0d0d0c; }
.video-frame iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
ha-card[data-page] .lr-cards { grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr)); }

.views { padding: 8px 12px 0; }
.views ul { display: flex; flex-wrap: wrap; gap: 4px; margin: 0; padding: 0; list-style: none; }
.views button, .btn, .chip { min-height: 44px; padding: 8px 14px; border: 0; border-radius: 0; background: rgba(13, 13, 12, 0.7); color: #ffffff; cursor: pointer; font-size: 16px; font-weight: 600; }
.views button[aria-pressed="true"], .chip[aria-pressed="true"] { background: var(--pick); color: var(--on-pick); }
.btn { background: #f2f2f2; color: #0d0d0c; align-self: flex-start; }
.filters { background: var(--panel-strong); padding: 10px 15px; display: flex; flex-direction: column; gap: 8px; }
.filters ul { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.chip { border-radius: 22px; background: rgba(255, 255, 255, 0.15); }
table.detailed .rowhead { text-align: left; font-size: 14px; font-weight: 600; text-transform: uppercase; position: sticky; left: 0; background: rgba(13, 13, 12, 0.85); z-index: 1; min-width: 96px; }
table.detailed tr.sect th { text-align: left; font-size: 19px; font-weight: 700; padding: 12px 15px; background: var(--panel-strong); position: sticky; left: 0; }
table.hours caption.panel-head { text-align: left; }
table.hours .rowhead { text-align: left; font-size: 14px; font-weight: 600; text-transform: uppercase; position: sticky; left: 0; background: rgba(13, 13, 12, 0.85); min-width: 96px; }
.a-updated { grid-area: updated; }

@container (min-width: 760px) {
  .page-grid { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 12px; padding: 24px; grid-template-areas: "now alerts" "days days" "hourly hourly" "details details" "updated updated"; }
}
ha-card[data-page] .cards { grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); }
@media (prefers-reduced-motion: no-preference) { .hours-scroll { scroll-behavior: smooth; } }
`;

const UV_BANDS = [
  { max: 2, word: 'Low', colour: '#71b466', advice: 'You can safely stay outside. Consider sunscreen in direct sunlight.' },
  { max: 5, word: 'Moderate', colour: '#f8e71c', advice: 'Cover up and wear sunscreen if you will be outside for long.' },
  { max: 7, word: 'High', colour: '#ff950c', advice: 'Limit time in the sun around midday. Cover up and wear sunscreen.' },
  { max: 10, word: 'Very high', colour: '#d72921', advice: 'Avoid the sun around midday. Cover up and wear sunscreen.' },
  { max: 99, word: 'Extreme', colour: '#6600e0', advice: 'Stay out of the sun around midday if you can. Cover up and wear sunscreen.' },
];
const uvBand = (n: number) => UV_BANDS.find((b) => n <= b.max)!;
// Visibility words as the Met Office writes them.
const visWord = (km: number) => (km < 1 ? 'Very poor' : km < 4 ? 'Poor' : km < 10 ? 'Moderate' : km < 20 ? 'Good' : km < 40 ? 'Very good' : 'Excellent');

// Met Office page backgrounds, measured from the published page: colour by day or night and weather type.
// Day codes 1, 3, 5, 6 and 10 sit on the day blue and 7, 8, 12, 15 and 24 on cloud grey, as the page serves them.
// Other day codes use cloud grey; night always uses the night blue.
const BG = { day: '#147bbe', night: '#365e79', cloud: '#575757' } as const;
const DAY_BLUE_CODES = new Set([1, 3, 5, 6, 10]);
// Weather codes that have a hero image on the Met Office site, by time of day.
const HERO_DAY = new Set([1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 14, 15, 17, 18, 20, 21, 23, 24, 26, 27, 29, 30]);
const HERO_NIGHT = new Set([0, 2, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15, 16, 18, 19, 21, 22, 24, 25, 27, 28, 30]);
function backdrop(code: number | undefined, night: boolean): { colour: string; hero: string } {
  const colour = night ? BG.night : code !== undefined && DAY_BLUE_CODES.has(code) ? BG.day : BG.cloud;
  const has = code !== undefined && (night ? HERO_NIGHT : HERO_DAY).has(code);
  const hero = has ? `https://weather.metoffice.gov.uk/forecast/static/animations/forecasts/${night ? 'night' : 'day'}/${code}/landscape.avif` : '';
  return { colour, hero };
}

const deg = (v: unknown) => { const n = num(v); return n === null ? '–' : `${Math.round(n)}°`; };
const pct = (v: unknown) => { const n = num(v); return n === null ? '–' : `${Math.round(n)}%`; };
const windArrow = (bearing: unknown) => {
  const n = num(bearing);
  // The icon points the way the wind blows to; the bearing is where it comes from.
  return n === null ? '' : `<span class="arrow" style="transform:rotate(${Math.round(n)}deg)">${moIcon('wind-opaque-arrow', 14)}</span>`;
};
const wet = (p: number | null) => p !== null && p >= 30;
const rainIcon = (p: number | null) => moIcon(wet(p) ? 'raindrops-blue' : 'raindrops', 16);
const range = (xs: Array<number | null>) => { const v = xs.filter((x): x is number => x !== null); return v.length ? { hi: Math.max(...v), lo: Math.min(...v) } : null; };


const MS_TO: Record<string, number> = { 'm/s': 1, 'km/h': 3.6, mph: 2.23694, kn: 1.94384 };
// Hourly steps carry a reading. Three-hourly steps carry the highest and lowest of the step, so the middle of the two stands in for it.
function fromSeries(r: any, unit: string | undefined): any {
  const f = MS_TO[unit ?? 'km/h'] ?? 3.6;
  const w = (v: unknown) => (num(v) === null ? null : num(v)! * f);
  const hi = num(r.maxScreenAirTemp); const lo = num(r.minScreenAirTemp); const reading = num(r.screenTemperature);
  return {
    datetime: r.datetime, coarse: reading === null,
    temperature: reading ?? (hi !== null && lo !== null ? (hi + lo) / 2 : hi ?? lo),
    apparent_temperature: num(r.feelsLikeTemperature ?? r.feelsLikeTemp), precipitation_probability: num(r.probOfPrecipitation),
    wind_speed: w(r.windSpeed10m), wind_gust_speed: w(r.windGustSpeed10m), wind_bearing: num(r.windDirectionFrom10m),
    humidity: num(r.screenRelativeHumidity), uv_index: num(r.uvIndex), visibility: num(r.visibility),
    metoffice_weather_code: num(r.significantWeatherCode),
  };
}

// The Warnings tab is hidden by the companion module unless this is set, so it shows only while a warning is in force or due.
const WARNINGS_TAB_VAR = '--civica-warnings-tab-display';
const HEADER_VARS: Array<[string, string]> = [['--civica-header-logo-display', 'block'], ['--civica-header-mark', `url("${MET_OFFICE_MARK}")`], ['--civica-header-logo', `url("${MET_OFFICE_LOGO}")`], ['--app-header-background-color', '#0d0d0c'], ['--app-header-text-color', '#ffffff'], ['--app-header-selection-bar-color', '#c4e90c'], ['--app-header-border-bottom', '4px solid #0d0d0c']];
type View = 'daily' | 'detailed' | 'map' | 'long' | 'video' | 'warnings';
type Filter = 'wind' | 'temperature' | 'rain' | 'humidity' | 'uv' | 'visibility';
const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: 'wind', label: 'Wind' }, { key: 'temperature', label: 'Temperature' }, { key: 'rain', label: 'Rain and snow' },
  { key: 'humidity', label: 'Humidity' }, { key: 'uv', label: 'UV' }, { key: 'visibility', label: 'Visibility' },
];
// The wording the Met Office detailed forecast gives for the speeds it was measured at; faster winds carry no wording here.
const windWord = (mph: number | null) => (mph === null ? '' : mph <= 3 ? 'Calm' : mph <= 12 ? 'Gentle breeze' : mph <= 16 ? 'Light winds' : '');
const toMph = (v: unknown, unit: string | undefined) => { const n = num(v); return n === null ? null : n * (({ 'km/h': 0.621371, 'm/s': 2.23694, mph: 1, kn: 1.15078 } as Record<string, number>)[unit ?? 'km/h'] ?? 0.621371); };

// The UK video forecast, from the Met Office's own public video player.
const VIDEO_URL = 'https://players.brightcove.net/2310970326001/Yk2siaFBf_default/index.html?playlistId=2320300299001';

interface OutlookDay {
  date: string; datetime: string;
  high?: Range3; low?: Range3; wind?: Range3; gust?: Range3; rain?: Range3; sun?: Range3; uv?: Range3; code?: number;
}
interface Range3 { lo: number; mid: number; hi: number }
const addDay = (key: string, n: number) => { const d = new Date(`${key}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/**
 * Days beyond the point forecast, from the daily products of the probabilistic forecast.
 * Each range runs from the 25th to the 75th percentile: the middle half of the forecast outcomes.
 * A daily total or mean is stamped at the end of its day, so day D is read at midnight starting D + 1.
 * The daytime high is the 12 hour maximum ending 18:00 and the night low is the 12 hour minimum ending 06:00 on D + 1.
 */
/** Hours between sunrise and sunset on a date at a latitude (degrees). */
function daylightHours(day: string, lat: number): number {
  const d = new Date(`${day}T00:00:00Z`);
  const n = Math.floor((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000);
  const decl = (-23.44 * Math.PI / 180) * Math.cos((2 * Math.PI / 365) * (n + 10));
  const x = -Math.tan(lat * Math.PI / 180) * Math.tan(decl);
  return x >= 1 ? 0 : x <= -1 ? 24 : (24 / Math.PI) * Math.acos(x);
}
/**
 * Weather type for a day the probabilistic forecast gives no weather type for.
 * Rain follows the median 24 hour total; otherwise the median sunshine against the length of the day
 * chooses between sunny, sunny intervals and cloudy.
 */
function derivedCode(o: { rain?: Range3; sun?: Range3 }, daylight: number): number | undefined {
  if (!o.rain && !o.sun) return undefined;
  if (o.rain && o.rain.mid >= 8) return 15;
  if (o.rain && o.rain.mid >= 2) return 12;
  if (!o.sun || daylight <= 0) return 7;
  const share = o.sun.mid / daylight;
  return share >= 0.6 ? 1 : share >= 0.4 ? 3 : 7;
}
function outlookDays(series: LongRangeFeed['series'], firstDay: string, lat = 54): OutlookDay[] {
  const row = (key: string, stamp: string) => series[key]?.rows.find((r) => r.time.startsWith(stamp));
  const range = (r: { values: Record<string, number> } | undefined, k = 1): Range3 | undefined => {
    const v = r?.values; if (!v || v['25'] === undefined || v['75'] === undefined) return undefined;
    return { lo: v['25'] * k, mid: (v['50'] ?? (v['25'] + v['75']) / 2) * k, hi: v['75'] * k };
  };
  const last = Object.values(series).flatMap((x) => x.rows.map((r) => r.time.slice(0, 10))).sort().pop() ?? firstDay;
  const out: OutlookDay[] = [];
  for (let day = firstDay; addDay(day, 1) <= last && out.length < 14; day = addDay(day, 1)) {
    const next = addDay(day, 1);
    const high = range(row('airTemperature1p5mMaximumPt12h', `${day}T18`));
    const low = range(row('airTemperature1p5mMinimumPt12h', `${next}T06`));
    if (!high && !low) continue;
    // The weather type is a three hourly value; the daytime ones (06:00 to 18:00) give the day's type.
    const typed = (series.weatherCodeMode3hourPt24h?.rows ?? []).filter((r) => r.time.startsWith(day) && r.time.slice(11, 13) >= '06' && r.time.slice(11, 13) <= '18' && r.values['50'] !== undefined).map((r) => Math.round(r.values['50']));
    const counts = new Map<number, number>(); typed.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
    const modal = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
    const rain = range(row('lweThicknessOfPrecipitationAmountSumPt24h', `${next}T00`), series.lweThicknessOfPrecipitationAmountSumPt24h?.unit === 'm' ? 1000 : 1);
    const sun = range(row('durationOfSunshineSumPt24h', `${next}T00`), 1 / 3600);
    out.push({
      date: day, datetime: `${day}T12:00:00Z`, high, low,
      wind: range(row('windSpeed10mMeanPt24h', `${next}T00`)), gust: range(row('windSpeedOfGust10mMaximumPt24h', `${next}T00`)),
      rain, sun, uv: range(row('ultravioletIndexMaximumPt24h', `${next}T00`)),
      code: modal ?? derivedCode({ rain, sun }, daylightHours(day, lat)),
    });
  }
  return out;
}
const span = (r: Range3 | undefined, fmt: (n: number) => string) => (r ? (fmt(r.lo) === fmt(r.hi) ? fmt(r.lo) : `${fmt(r.lo)} to ${fmt(r.hi)}`) : '–');

export class CivicaWeatherForecastCard extends CivicaCard<ForecastConfig> {
  protected presetSections: Section[] = ALL;
  protected presetLogo = true;
  private hourly = new ForecastFeed(() => this.schedule());
  private daily = new ForecastFeed(() => this.schedule());
  private series = new SeriesFeed(() => this.schedule());
  private longRange = new LongRangeFeed(() => this.schedule());
  private air = new AirQualityFeed(() => this.schedule());
  private fine = new SeriesFeed(() => this.schedule());
  private selected = 0;
  private view: View = 'daily';
  private filters = new Set<Filter>(['wind', 'temperature', 'rain']);
  private past: { at: number; rows: any[] } | null = null;
  private pastOpen = false;
  private alertsEl?: HTMLElement;
  private warningsEl?: HTMLElement;
  private sunEl?: HTMLElement;
  private mapEl?: HTMLElement;
  static getStubConfig() { return { type: 'custom:civica-weather-forecast-card', entity: DEFAULT_ENTITY }; }
  validate(c: Partial<ForecastConfig>) {
    if (c.entity !== undefined && !/^weather\.[a-z0-9_]+$/.test(c.entity)) throw new Error('"entity" must be a weather entity ID such as weather.metoffice_direct');
    if (c.wind_unit !== undefined && c.wind_unit !== 'mph' && c.wind_unit !== 'entity') throw new Error('"wind_unit" must be "mph" or "entity"');
    if (c.sections !== undefined && !(Array.isArray(c.sections) && c.sections.length && c.sections.every((x) => ALL.includes(x)))) throw new Error('"sections" must list some of: now, days, hourly, details');
    for (const k of ['days', 'hours'] as const) if (c[k] !== undefined && !(Number.isInteger(c[k]) && c[k]! >= 1 && c[k]! <= 48)) throw new Error(`"${k}" must be a whole number from 1 to 48`);
  }
  getCardSize() { return 12; }
  private headerHost: HTMLElement | null = null;
  connectedCallback() { this.schedule(); if (this.pageMode) this.brandHeader(true); }
  disconnectedCallback() { this.hourly.disconnect(); this.daily.disconnect(); this.brandHeader(false); }
  // The dashboard header sits outside the card. Custom properties set on its host element inherit into it,
  // so the page can carry the Met Office header colours without touching any shadow root.
  private brandHeader(on: boolean) {
    if (!on) { for (const k of HEADER_VARS) this.headerHost?.style.removeProperty(k[0]); this.headerHost?.style.removeProperty(WARNINGS_TAB_VAR); this.headerHost = null; return; }
    let node: Node | null = this;
    while (node) {
      const root: Node = (node as Element).getRootNode?.() ?? node;
      const host = (root as ShadowRoot).host as HTMLElement | undefined;
      if (host?.localName === 'hui-root') { this.headerHost = host; break; }
      node = host ?? null;
    }
    for (const [k, v] of HEADER_VARS) this.headerHost?.style.setProperty(k, v);
  }
  // Later days that the daily forecast does not reach, built from the three-hourly steps when at least five of the eight steps are present.
  private extraDays(daily: any[], steps: any[], h: Hass): any[] {
    const last = daily.length ? dayKey(daily[daily.length - 1].datetime, h) : '';
    const byDay = new Map<string, any[]>();
    for (const r of steps) { const k = dayKey(r.datetime, h); if (last && k <= last) continue; (byDay.get(k) ?? byDay.set(k, []).get(k)!).push(r); }
    return [...byDay.values()].filter((rows) => rows.length >= 5).map((rows) => {
      const mid = rows[Math.floor(rows.length / 2)];
      const t = rows.map((r) => num(r.temperature)).filter((x): x is number => x !== null);
      return { datetime: rows[0].datetime, extra: true, metoffice_weather_code: mid.metoffice_weather_code, temperature: t.length ? Math.max(...t) : null, templow: t.length ? Math.min(...t) : null, precipitation_probability: Math.max(...rows.map((r) => num(r.precipitation_probability) ?? 0)) };
    });
  }

  /** The last three days from the nearest station, read from Home Assistant's own history, three-hourly. */
  private loadPast(h: Hass) {
    if (!h.callWS || (this.past && Date.now() - this.past.at < 900_000)) return;
    const ids = ['condition', 'temperature', 'wind_speed', 'wind_gust', 'humidity', 'pressure', 'visibility'].map((k) => `sensor.metoffice_direct_station_${k}`);
    this.past = { at: Date.now(), rows: [] };
    const end = new Date(); const start = new Date(end.getTime() - 3 * 86_400_000);
    h.callWS({ type: 'history/history_during_period', start_time: start.toISOString(), end_time: end.toISOString(), entity_ids: ids, minimal_response: false, no_attributes: false, significant_changes_only: false })
      .then((r: Record<string, Array<{ s: string; lu?: number; a?: Record<string, unknown> }>>) => {
        const byKey: Record<string, Array<{ t: number; v: string; unit?: string }>> = {};
        for (const id of ids) byKey[id.replace('sensor.metoffice_direct_station_', '')] = (r[id] ?? []).map((x) => ({ t: (x.lu ?? 0) * 1000, v: x.s, unit: x.a?.unit_of_measurement as string | undefined }));
        const rows: any[] = [];
        for (let t = Math.floor(start.getTime() / 10_800_000) * 10_800_000 + 10_800_000; t <= end.getTime(); t += 10_800_000) {
          const at = (k: string) => { const s = byKey[k] ?? []; let best: { t: number; v: string; unit?: string } | undefined; for (const x of s) { if (x.t <= t) best = x; else break; } return best; };
          const row: any = { datetime: new Date(t).toISOString() };
          for (const k of Object.keys(byKey)) { const x = at(k); row[k] = x && x.v !== 'unavailable' && x.v !== 'unknown' ? x.v : null; row[`${k}_unit`] = x?.unit; }
          rows.push(row);
        }
        this.past = { at: Date.now(), rows };
      }).catch(() => { this.past = { at: Date.now(), rows: [] }; }).finally(() => this.schedule());
  }

  draw() {
    const c = this.config; const h = this._hass!; const entity = c.entity ?? DEFAULT_ENTITY;
    const s = h.states[entity];
    if (isUnavailable(s)) { this.paint(`<div class="pad"><p class="empty">The forecast is not available. Check the Met Office connection in Home Assistant.</p></div>`, STYLES); return; }
    this.hourly.connect(h, entity, 'hourly'); this.daily.connect(h, entity, 'daily');
    const want: WindUnit = c.wind_unit ?? 'mph'; const unit = s.attributes.wind_speed_unit;
    const sections = c.sections ?? this.presetSections;
    this.series.connect(h);
    if (this.pageMode) this.fine.connect(h, 'hourly');
    const steps = this.series.rows.map((r) => fromSeries(r, unit));
    const fineRows = this.fine.rows.map((r) => fromSeries(r, unit));
    if (this.pageMode) { this.longRange.connect(h); this.air.connect(h); }
    const base = [...this.daily.items, ...this.extraDays(this.daily.items, steps, h)];
    const lastKey = base.length ? dayKey(base[base.length - 1].datetime, h) : '';
    const outlook = this.pageMode && lastKey ? outlookDays(this.longRange.series, addDay(lastKey, 1), num((h as any).config?.latitude) ?? 54) : [];
    const days = [...base, ...outlook.slice(0, 3).map((o) => ({ datetime: o.datetime, extra: true, outlook: true, metoffice_weather_code: o.code, temperature: o.high?.mid ?? null, templow: o.low?.mid ?? null }))].slice(0, c.days ?? 10);
    if (this.selected >= days.length) this.selected = 0;
    const now = Date.now();
    const hourlyAll = (fineRows.length ? fineRows : this.hourly.items).filter((f) => new Date(f.datetime).getTime() > now - 3600_000);
    const dayItem = days[this.selected];
    const dk = dayItem ? dayKey(dayItem.datetime, h) : '';
    const fine = dayItem ? hourlyAll.filter((f) => dayKey(f.datetime, h) === dk) : hourlyAll;
    const allHours = fine.length ? fine : steps.filter((f) => dayKey(f.datetime, h) === dk);
    const dayHours = (this.pageMode ? allHours : allHours.slice(0, c.hours ?? 24));
    const dayVis = (fineRows.length ? fineRows : steps).filter((f) => dayKey(f.datetime, h) === dk).map((f) => num(f.visibility)).filter((x): x is number => x !== null);
    if (this.pageMode) this.headerHost?.style.setProperty(WARNINGS_TAB_VAR, unifyWarnings(h).alerts.length > 0 ? 'inline-flex' : 'none');
    const inHeader = this.pageMode && Boolean(this.headerHost);
    const logo = (c.show_logo ?? this.presetLogo) ? `<div class="top">${inHeader ? '' : `<img class="logo" src="${MET_OFFICE_LOGO}" alt="Met Office">`}${c.title ? `<h2>${inHeader ? '<span class="vh">Met Office </span>' : ''}${esc(c.title)}</h2>` : ''}</div>` : (c.title ? `<div class="top"><h2>${esc(c.title)}</h2></div>` : '');
    // The page ground follows the weather of the chosen day: the next hour for today, the daytime weather for later days.
    const sunDown = h.states['sun.sun']?.state === 'below_horizon';
    const bgCode = this.selected === 0 ? num(hourlyAll[0]?.metoffice_weather_code ?? s.attributes.metoffice_weather_code) : num(dayItem?.metoffice_weather_code);
    const back = backdrop(bgCode ?? undefined, this.selected === 0 && sunDown);
    const fetched = s.attributes.fetched_at ?? s.last_updated;
    const updated = `<p class="updated">Updated at ${esc(fmtTime(fetched, h))}</p>`;
    if (this.pageMode) { this.drawPage(s, h, want, unit, back, logo, days, hourlyAll, dayItem, dayHours, dayVis, steps, updated, outlook); return; }
    const parts: string[] = [];
    if (sections.includes('now')) parts.push(this.nowHtml(s, hourlyAll[0], want, unit, back, this.selected > 0 && dayItem ? { item: dayItem, hours: dayHours, h } : undefined));
    if (sections.includes('days')) parts.push(this.daysHtml(days, h));
    if (sections.includes('hourly')) parts.push(this.hourlyHtml(dayHours.slice(0, c.hours ?? 24), dayItem, want, unit, h));
    if (sections.includes('details')) parts.push(this.detailsHtml(dayItem, dayHours, want, unit, h, s, dayVis));
    this.paint(`${problemsHtml(unifyWarnings(h).problems)}${logo}<div class="page">${parts.join('')}<p class="updated pad">Updated at ${esc(fmtTime(fetched, h))}</p></div>`, STYLES + PROBLEM_STYLES, `--ground:${back.colour}`);
    this.bind();
  }

  /** The full page: the three views of the Met Office forecast page, in a grid that fills the width. */
  private drawPage(s: any, h: Hass, want: WindUnit, unit: string | undefined, back: { colour: string; hero: string }, logo: string, days: any[], hourlyAll: any[], dayItem: any, dayHours: any[], dayVis: number[], steps: any[], updated: string, outlook: OutlookDay[]) {
    const c = this.config;
    const tabs: Array<{ key: View; label: string }> = [{ key: 'daily', label: 'Daily forecast' }, { key: 'detailed', label: 'Detailed forecast' }];
    if (c.map_card) tabs.push({ key: 'map', label: 'Map forecast' });
    if (outlook.length) tabs.push({ key: 'long', label: 'Long range forecast' });
    if (c.show_video !== false) tabs.push({ key: 'video', label: 'UK video forecast' });
    // A fixed view puts one forecast view on its own dashboard tab, so no tab row is drawn.
    if (c.view) this.view = c.view;
    else if (!tabs.some((t) => t.key === this.view)) this.view = 'daily';
    const nav = c.view ? '' : `<nav class="views" aria-label="Forecast views"><ul>${tabs.map((t) => `<li><button type="button" data-view="${t.key}" aria-pressed="${t.key === this.view}">${t.label}</button></li>`).join('')}</ul></nav>`;
    const heroless = { colour: back.colour, hero: '' };
    let grid = '';
    if (this.view === 'daily') {
      grid = `<div class="a-now">${this.nowHtml(s, hourlyAll[0], want, unit, heroless, this.selected > 0 && dayItem ? { item: dayItem, hours: dayHours, h } : undefined)}</div>
        ${c.show_alerts === false ? '' : '<div class="a-alerts" data-slot="alerts"></div>'}
        <div class="a-days">${this.daysHtml(days, h)}</div>
        <div class="a-hourly">${this.hourlyHtml(dayHours, dayItem, want, unit, h)}</div>
        <div class="a-details">${this.detailsHtml(dayItem, dayHours, want, unit, h, s, dayVis)}${c.show_sun_moon === false ? '' : '<div class="slot-sun" data-slot="sun"></div>'}
          ${this.airHtml()}${this.pastHtml(want, h)}</div>`;
    } else if (this.view === 'detailed') {
      grid = `<div class="a-days">${this.daysHtml(days, h)}</div><div class="a-hourly">${this.detailedHtml(dayHours, dayItem, want, unit, h)}</div>`;
    } else if (this.view === 'long') {
      grid = `<div class="a-hourly">${this.longHtml(outlook, want, unit, h)}</div>`;
    } else if (this.view === 'video') {
      grid = `<div class="a-hourly">${this.videoHtml()}</div>`;
    } else if (this.view === 'warnings') {
      grid = '<div class="a-hourly" data-slot="warnings"></div>';
    } else {
      grid = '<div class="a-hourly" data-slot="map"></div>';
    }
    this.paint(`${problemsHtml(unifyWarnings(h).problems)}${logo}<div class="canvas"><div class="sky"${back.hero ? ` style="background-image:url('${back.hero}')"` : ''}></div>${nav}<div class="page-grid">${grid}<div class="a-updated">${updated}</div></div></div>`, STYLES + PROBLEM_STYLES, `--ground:${back.colour}`);
    this.mount(h, s);
    this.bind();
    void steps; void unit;
  }

  /** Child cards live outside the repainted markup, so they keep their own state between paints. */
  private mount(h: Hass, s: any) {
    const c = this.config;
    const slot = (name: string) => this.root.querySelector<HTMLElement>(`[data-slot="${name}"]`);
    if (slot('alerts')) {
      this.alertsEl ??= this.child('civica-weather-alerts-card', { type: 'custom:civica-weather-alerts-card', variant: 'met-office', bare: true, title: 'Warnings' });
      slot('alerts')!.append(this.alertsEl); (this.alertsEl as any).hass = h;
    }
    if (slot('warnings')) {
      this.warningsEl ??= this.child('civica-weather-warnings-card', { type: 'custom:civica-weather-warnings-card', variant: 'met-office', bare: true, title: 'Warnings' });
      slot('warnings')!.append(this.warningsEl); (this.warningsEl as any).hass = h;
    }
    if (slot('sun')) {
      this.sunEl ??= this.child('civica-sun-moon-card', { type: 'custom:civica-sun-moon-card', variant: 'met-office', bare: true, title: 'Sun and moon', ...(c.moon_entity ? { moon_entity: c.moon_entity } : {}), ...(c.sun_entity ? { sun_entity: c.sun_entity } : {}) });
      slot('sun')!.append(this.sunEl); (this.sunEl as any).hass = h;
    }
    if (slot('map') && c.map_card) {
      const tag = String(c.map_card.type ?? '').replace(/^custom:/, '');
      this.mapEl ??= this.child(tag, c.map_card);
      slot('map')!.append(this.mapEl); (this.mapEl as any).hass = h;
    }
    void s;
  }
  private child(tag: string, config: Record<string, unknown>): HTMLElement {
    const el = document.createElement(tag) as HTMLElement & { setConfig?: (c: unknown) => void };
    try { el.setConfig?.(config); } catch { /* a card that rejects its configuration stays empty */ }
    return el;
  }


  private longHtml(days: OutlookDay[], want: WindUnit, unit: string | undefined, h: Hass): string {
    const f = MS_TO[unit ?? 'km/h'] ?? 3.6;
    const wind = (r: Range3 | undefined) => (r ? span({ lo: r.lo * f, mid: r.mid * f, hi: r.hi * f }, (n) => fmtWind(n, unit, want).replace(/mph$|km\/h$|m\/s$|kn$/, '')) : '–');
    const unitWord = want === 'mph' ? 'mph' : (unit ?? 'km/h');
    const cards = days.map((d) => `<article class="dcard lr">
      <h4>${esc(fmtDay(d.datetime, h, 'long'))}</h4>
      <p class="dlabel">Temperature</p>
      <div class="dpair"><div><p class="dlabel">Highest</p><p class="dtext strong">${esc(span(d.high, (n) => `${Math.round(n)}°`))}</p></div><div><p class="dlabel">Lowest</p><p class="dtext strong">${esc(span(d.low, (n) => `${Math.round(n)}°`))}</p></div></div>
      <p class="dlabel">Rainfall</p><p class="dtext strong">${esc(d.rain ? (d.rain.hi < 0.05 ? 'No rain expected' : span(d.rain, (n) => (n < 10 ? (Math.round(n * 10) / 10).toString() : Math.round(n).toString())) + 'mm') : '–')}</p>
      <p class="dlabel">Wind</p>
      <div class="dpair"><div><p class="dlabel">Average speed</p><p class="dtext strong">${esc(wind(d.wind))}${d.wind ? esc(unitWord) : ''}</p></div><div><p class="dlabel">Max gusts</p><p class="dtext strong">${esc(wind(d.gust))}${d.gust ? esc(unitWord) : ''}</p></div></div>
      ${d.sun ? `<p class="dlabel">Sunshine</p><p class="dtext strong">${esc(span(d.sun, (n) => `${Math.round(n)}`))} hours</p>` : ''}
      ${d.uv ? `<p class="dlabel">UV</p><p class="dtext strong">${esc(span(d.uv, (n) => `${Math.round(n)}`))}</p>` : ''}
    </article>`).join('');
    return `<section aria-labelledby="h-long"><div class="panel-head"><h3 id="h-long">Long range forecast</h3></div>
      <div class="pad" style="background:var(--panel)"><p class="empty">Typical conditions for each day this far ahead. Each range covers the middle half of the forecast outcomes, so the further ahead, the wider it is.</p></div>
      <div class="cards lr-cards">${cards}</div></section>`;
  }

  private airHtml(): string {
    const a = this.air.data;
    if (!a?.current && !a?.forecast) return '';
    const cur = a.current;
    const now = cur ? `<p class="aq-now"><span class="aq-index">${cur.index}</span> <strong>${esc(cur.band)}</strong> air pollution now</p>
      <ul class="aq-list">${cur.pollutants.map((p) => `<li>${esc(p.name)}: ${p.value}${esc(p.unit)} (${esc(p.band)}), measured at ${esc(p.station)}</li>`).join('')}</ul>` : '';
    const fc = a.forecast ? `<p class="empty">Forecast for ${esc(a.forecast.place)}</p><ul class="aq-days">${a.forecast.days.map((d) => `<li><span>${esc(d.day)}</span> <span class="aq-index">${d.index}</span> <span>${esc(d.band)}</span></li>`).join('')}</ul>` : '';
    return `<section aria-labelledby="h-air"><div class="panel-head"><h3 id="h-air">Air quality</h3></div><div class="pad" style="background:var(--panel)">${now}${fc}<p class="updated">The index runs from 1 (low) to 10 (very high).</p></div></section>`;
  }

  private videoHtml(): string {
    const src = this.config.video_url ?? VIDEO_URL;
    return `<section aria-labelledby="h-video"><div class="panel-head"><h3 id="h-video">UK video forecast</h3></div>
      <div class="video-frame"><iframe src="${esc(src)}" title="UK video forecast" allow="autoplay; fullscreen; encrypted-media" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div></section>`;
  }

  private pastHtml(want: WindUnit, h: Hass): string {
    const open = this.pastOpen;
    const button = `<div class="pad"><button type="button" class="btn" data-past aria-expanded="${open}">Last 3 days weather</button></div>`;
    if (!open) return button;
    this.loadPast(h);
    const rows = (this.past?.rows ?? []).filter((r) => r.temperature !== null || r.condition !== null);
    if (!rows.length) return `${button}<div class="pad" style="background:var(--panel)"><p class="empty">${this.past && this.past.rows.length === 0 && Date.now() - this.past.at > 1500 ? 'Recent observations have not been recorded for this station yet.' : 'Loading recent observations.'}</p></div>`;
    const byDay = new Map<string, any[]>();
    for (const r of rows) (byDay.get(dayKey(r.datetime, h)) ?? byDay.set(dayKey(r.datetime, h), []).get(dayKey(r.datetime, h))!).push(r);
    const km = (v: unknown, u?: string) => { const n = num(v); if (n === null) return '–'; const k = u === 'm' ? n / 1000 : n; return `${k >= 10 ? Math.round(k) : Math.round(k * 10) / 10}km`; };
    const tr = (name: string, cells: string[]) => `<tr><th scope="row" class="rowhead">${esc(name)}</th>${cells.map((x) => `<td>${x}</td>`).join('')}</tr>`;
    const tables = [...byDay.entries()].map(([k, list]) => `<div class="hours-scroll" tabindex="0" role="region" aria-label="Observed weather for ${esc(fmtDay(list[0].datetime, h, 'long'))}"><table class="hours"><caption class="panel-head">${esc(fmtDay(list[0].datetime, h, 'long'))}</caption>
      <thead><tr><th scope="col" class="rowhead"><span class="vh">Time</span></th>${list.map((r) => `<th scope="col">${esc(fmtHour(r.datetime, h))}</th>`).join('')}</tr></thead><tbody>
      ${tr('Weather', list.map((r) => { const sym = symbolFor(undefined, r.condition); return sym.code !== undefined ? symbolImg(sym.code, sym.name, 36) : esc(sym.name); }))}
      ${tr('Temperature', list.map((r) => esc(deg(r.temperature))))}
      ${tr('Wind speed', list.map((r) => esc(fmtWind(r.wind_speed, r.wind_speed_unit, want))))}
      ${tr('Wind gust', list.map((r) => esc(fmtWind(r.wind_gust, r.wind_gust_unit, want))))}
      ${tr('Humidity', list.map((r) => esc(pct(r.humidity))))}
      ${tr('Pressure', list.map((r) => { const n = num(r.pressure); return n === null ? '–' : `${Math.round(n)}hPa`; }))}
      ${tr('Visibility', list.map((r) => esc(km(r.visibility, r.visibility_unit))))}
      </tbody></table></div>`).join('');
    void tables;
    return `${button}<section aria-labelledby="h-past"><div class="panel-head"><h3 id="h-past">Last 3 days weather</h3></div>${tables}<p class="updated pad">Readings from the nearest observing station.</p></section>`;
  }

  private detailedHtml(rows: any[], day: any, want: WindUnit, unit: string | undefined, h: Hass): string {
    const label = day ? (this.selected === 0 ? 'Today' : fmtDay(day.datetime, h, 'long')) : '';
    const chips = `<div class="filters" role="group" aria-label="Forecast filters"><p class="caps">Forecast filters (${this.filters.size})</p><ul>${FILTERS.map((f) => `<li><button type="button" class="chip" data-filter="${f.key}" aria-pressed="${this.filters.has(f.key)}">${f.label}</button></li>`).join('')}</ul></div>`;
    if (!rows.length) return `<section aria-labelledby="h-det"><div class="panel-head"><h3 id="h-det">${esc(label)}</h3></div>${chips}<div class="pad" style="background:var(--panel)"><p class="empty">Detailed times have not been supplied for ${esc(label || 'this day')}.</p></div></section>`;
    const colspan = rows.length + 1;
    const head = (t: string) => `<tr class="sect"><th scope="colgroup" colspan="${colspan}">${esc(t)}</th></tr>`;
    const tr = (name: string, cells: string[], cls = '') => `<tr><th scope="row" class="rowhead">${esc(name)}</th>${cells.map((x) => `<td class="${cls}">${x}</td>`).join('')}</tr>`;
    const sym = rows.map((r) => symbolFor(r.metoffice_weather_code, r.condition));
    const km = (v: unknown) => { const n = num(v); if (n === null) return '–'; const k = n / 1000; return `${k >= 10 ? Math.round(k) : Math.round(k * 10) / 10}km`; };
    const body: string[] = [head('Time and weather'), tr('Weather', rows.map((_, i) => symbolImg(sym[i].code, sym[i].name, 44)))];
    if (this.filters.has('wind')) {
      body.push(head('Wind'));
      body.push(tr('Speed', rows.map((r) => { const mph = toMph(r.wind_speed, unit); const w = windWord(mph === null ? null : Math.round(mph)); return `<span class="cell">${esc(fmtWind(r.wind_speed, unit, want))}${w ? `<span class="sub">${esc(w)}</span>` : ''}</span>`; })));
      body.push(tr('Direction from', rows.map((r) => `<span class="cell">${windArrow(r.wind_bearing)}<span class="sub">${esc(windFrom16(r.wind_bearing))}</span></span>`)));
      body.push(tr('Gusts', rows.map((r) => esc(fmtWind(r.wind_gust_speed, unit, want)))));
    }
    if (this.filters.has('temperature')) {
      body.push(head('Temperature'));
      body.push(tr('Actual', rows.map((r) => esc(deg(r.temperature)))));
      body.push(tr('Feels like', rows.map((r) => esc(deg(r.apparent_temperature)))));
    }
    if (this.filters.has('rain')) {
      body.push(head('Rain and snow'));
      body.push(tr('Chance', rows.map((r) => `<span class="cell${wet(num(r.precipitation_probability)) ? ' wet' : ''}">${rainIcon(num(r.precipitation_probability))}${esc(pct(r.precipitation_probability))}</span>`)));
    }
    if (this.filters.has('humidity')) { body.push(head('Humidity')); body.push(tr('Relative humidity', rows.map((r) => esc(pct(r.humidity))))); }
    if (this.filters.has('uv')) { body.push(head('UV')); body.push(tr('UV index', rows.map((r) => { const n = num(r.uv_index); return n === null ? '–' : `<span class="cell">${Math.round(n)}<span class="sub">${esc(uvBand(Math.round(n)).word)}</span></span>`; }))); }
    if (this.filters.has('visibility')) { body.push(head('Visibility')); body.push(tr('Distance', rows.map((r) => esc(km(r.visibility))))); }
    return `<section aria-labelledby="h-det">
      <div class="panel-head"><h3 id="h-det">${esc(label)}${rows[0]?.coarse ? ' <span class="muted">three-hourly</span>' : ''}</h3>
        <div class="nav"><button type="button" data-scroll="-1" aria-label="Earlier times">&#8249;</button><button type="button" data-scroll="1" aria-label="Later times">&#8250;</button></div></div>
      ${chips}
      <div class="hours-scroll" tabindex="0" role="region" aria-label="Detailed forecast, scroll sideways for more times"><table class="hours detailed"><caption class="vh">Detailed forecast for ${esc(label)}</caption>
        <thead><tr><th scope="col" class="rowhead"><span class="vh">Time</span></th>${rows.map((r) => `<th scope="col">${esc(fmtHour(r.datetime, h))}</th>`).join('')}</tr></thead><tbody>${body.join('')}</tbody></table></div></section>`;
  }

  // For a later day the heading gives that day's weather: the daytime symbol and highest temperature,
  // the feels-like at the warmest hour, the rain chance at its peak hour and the strongest gust.
  private dayHeroHtml(day: { item: any; hours: any[]; h: Hass }, want: WindUnit, unit: string | undefined, back: { colour: string; hero: string }): string {
    const { item, hours, h } = day;
    const sym = symbolFor(item.metoffice_weather_code, item.condition);
    const high = num(item.temperature);
    const warmest = hours.reduce((m: any, r: any) => (num(r.temperature) ?? -99) > (num(m?.temperature) ?? -99) ? r : m, null);
    const rainPeak = hours.reduce((m: any, r: any) => (num(r.precipitation_probability) ?? -1) > (num(m?.precipitation_probability) ?? -1) ? r : m, null);
    const gust = hours.map((r: any) => num(r.wind_gust_speed)).filter((x: number | null): x is number => x !== null);
    const gustBearing = hours.find((r: any) => num(r.wind_gust_speed) === (gust.length ? Math.max(...gust) : null))?.wind_bearing;
    const from = windFrom(gustBearing);
    const weekday = new Intl.DateTimeFormat((h as any)?.locale?.language ?? 'en-GB', { weekday: 'long', timeZone: h?.config?.time_zone }).format(new Date(item.datetime));
    const chips: string[] = [];
    if (warmest && num(warmest.apparent_temperature) !== null) chips.push(`<li>${moIcon('thermometer', 14)}Feels like ${esc(deg(warmest.apparent_temperature))}</li>`);
    if (rainPeak && num(rainPeak.precipitation_probability) !== null) chips.push(`<li>${moIcon('raindrops', 14)}Rain ${esc(pct(rainPeak.precipitation_probability))}${(num(rainPeak.precipitation_probability) ?? 0) > 0 ? ` at ${esc(fmtHour(rainPeak.datetime, h))}` : ''}</li>`);
    if (gust.length) chips.push(`<li>${windArrow(gustBearing)}Max gust ${esc(fmtWind(Math.max(...gust), unit, want))}${from ? ` from the ${esc(from)}` : ''}</li>`);
    const heroStyle = back.hero ? ` style="background-image:linear-gradient(to bottom, rgba(0,0,0,0) 80%, ${back.colour}), url('${back.hero}')"` : '';
    return `<section class="pad hero" aria-labelledby="h-now"${heroStyle}>
      <h3 class="caps" id="h-now">${esc(weekday)}</h3>
      <div class="now-row">${symbolImg(sym.code, sym.name, 64)}<p class="now-temp"><span class="vh">Highest temperature </span>${high === null ? '–' : `${Math.round(high)}°C`}</p></div>
      <p class="now-cond">${esc(sym.name)}</p>
      ${chips.length ? `<ul class="chips">${chips.join('')}</ul>` : ''}</section>`;
  }

  private nowHtml(s: any, next: any, want: WindUnit, unit: string | undefined, back: { colour: string; hero: string }, day?: { item: any; hours: any[]; h: Hass }): string {
    // The first hourly step is the forecast for the next hour; fall back to the current reading.
    if (day) return this.dayHeroHtml(day, want, unit, back);
    const f = next ?? {};
    const a = s.attributes;
    const code = f.metoffice_weather_code ?? a.metoffice_weather_code;
    const sym = symbolFor(code, f.condition ?? s.state);
    const gust = f.wind_gust_speed ?? a.wind_gust_speed; const bearing = f.wind_bearing ?? a.wind_bearing; const rain = f.precipitation_probability ?? a.precipitation_probability;
    const from = windFrom(bearing);
    const heroStyle = back.hero ? ` style="background-image:linear-gradient(to bottom, rgba(0,0,0,0) 80%, ${back.colour}), url('${back.hero}')"` : '';
    return `<section class="pad hero" aria-labelledby="h-now"${heroStyle}>
      <h3 class="caps" id="h-now">Next hour</h3>
      <div class="now-row">${symbolImg(sym.code, sym.name, 64)}<p class="now-temp"><span class="vh">Temperature </span>${esc(`${num(f.temperature ?? a.temperature) === null ? '–' : Math.round(num(f.temperature ?? a.temperature)!)}°C`)}</p></div>
      <p class="now-cond">${esc(sym.name)}</p>
      <ul class="chips">
        <li>${moIcon('thermometer', 14)}Feels like ${esc(deg(f.apparent_temperature ?? a.apparent_temperature))}</li>
        <li>${moIcon('raindrops', 14)}Rain ${esc(pct(rain))}</li>
        <li>${windArrow(bearing)}Max gust ${esc(fmtWind(gust, unit, want))}${from ? ` from the ${esc(from)}` : ''}</li>
      </ul></section>`;
  }

  private daysHtml(days: any[], h: Hass): string {
    if (!days.length) return `<section class="pad"><h3 class="caps">Forecast days</h3><p class="empty">The daily forecast has not been supplied yet.</p></section>`;
    return `<section aria-labelledby="h-days"><h3 class="vh" id="h-days">Forecast days</h3><ul class="tabs">${days.map((f, i) => {
      const sym = symbolFor(f.metoffice_weather_code, f.condition);
      return `<li><button type="button" class="tab" data-i="${i}" aria-pressed="${i === this.selected}"><span class="day">${esc(i === 0 ? 'Today' : fmtDay(f.datetime, h))}</span>${symbolImg(sym.code, sym.name, 44)}<span class="temps"><span class="vh">Highest </span><strong>${esc(deg(f.temperature))}</strong><span class="vh"> lowest </span><span>${esc(deg(f.templow))}</span></span></button></li>`;
    }).join('')}</ul></section>`;
  }

  private hourlyHtml(rows: any[], day: any, want: WindUnit, unit: string | undefined, h: Hass): string {
    const label = day ? (this.selected === 0 ? 'Today' : fmtDay(day.datetime, h, 'long')) : '';
    if (!rows.length) {
      return `<section aria-labelledby="h-hourly"><div class="panel-head"><h3 id="h-hourly">Hourly forecast</h3></div><div class="pad" style="background:var(--panel)"><p class="empty">Hour by hour times have not been supplied for ${esc(label || 'this day')}.</p></div></section>`;
    }
    const tr = (name: string, cells: string[], cls = '') => `<tr><th scope="row" class="vh">${esc(name)}</th>${cells.map((x) => `<td class="${cls}">${x}</td>`).join('')}</tr>`;
    const sym = rows.map((r) => symbolFor(r.metoffice_weather_code, r.condition));
    return `<section aria-labelledby="h-hourly">
      <div class="panel-head"><h3 id="h-hourly">${rows[0]?.coarse ? 'Three-hourly' : 'Hourly'} forecast${label ? ` <span class="vh">for ${esc(label)}</span>` : ''}</h3>
        <div class="nav"><button type="button" data-scroll="-1" aria-label="Earlier hours">&#8249;</button><button type="button" data-scroll="1" aria-label="Later hours">&#8250;</button></div></div>
      <div class="hours-scroll" tabindex="0" role="region" aria-label="Hourly forecast, scroll sideways for more hours">
        <table class="hours"><caption class="vh">${rows[0]?.coarse ? 'Three-hourly' : 'Hourly'} forecast</caption>
          <thead><tr><th scope="row" class="vh">Time</th>${rows.map((r) => `<th scope="col">${esc(fmtHour(r.datetime, h))}</th>`).join('')}</tr></thead>
          <tbody>
            ${tr('Weather', rows.map((_, i) => symbolImg(sym[i].code, sym[i].name, 44)))}
            ${tr('Temperature', rows.map((r) => esc(deg(r.temperature))), 'big')}
            ${tr('Feels like', rows.map((r) => `<span class="cell"><span class="sub">Feels like</span>${esc(deg(r.apparent_temperature))}</span>`))}
            ${tr('Chance of rain', rows.map((r) => { const p = num(r.precipitation_probability); return `<span class="cell${wet(p) ? ' wet' : ''}">${rainIcon(p)}${esc(pct(r.precipitation_probability))}</span>`; }))}
            ${tr('Wind speed and direction', rows.map((r) => `<span class="cell">${windArrow(r.wind_bearing)}${esc(fmtWind(r.wind_speed, unit, want))}</span>`))}
            ${tr('Wind gust', rows.map((r) => `<span class="cell">${moIcon('generic-wind', 16)}${esc(fmtWind(r.wind_gust_speed, unit, want))}</span>`))}
          </tbody></table></div></section>`;
  }

  private detailsHtml(day: any, hours: any[], want: WindUnit, unit: string | undefined, h: Hass, weather: any, dayVis: number[]): string {
    if (!day) return '';
    const g = (k: string) => hours.map((r) => num(r[k]));
    const gust = range(hours.length ? g('wind_gust_speed') : [num(day.wind_gust_speed)]);
    const feels = range(g('apparent_temperature'));
    const hum = range(hours.length ? g('humidity') : [num(day.humidity)]);
    const uv = range(hours.length ? g('uv_index') : [num(day.uv_index)]);
    const cards: string[] = [];
    const card = (title: string, body: string) => `<section class="dcard"><h4>${esc(title)}</h4>${body}</section>`;
    const pair = (a: [string, string], b: [string, string]) => `<div class="dpair"><div><p class="dlabel">${esc(a[0])}</p><p class="dvalue">${esc(a[1])}</p></div><div><p class="dlabel">${esc(b[0])}</p><p class="dvalue">${esc(b[1])}</p></div></div>`;
    if (gust) cards.push(card('Wind', `<p class="dlabel">Daily highest gust</p><p class="dvalue">${esc(fmtWind(gust.hi, unit, want))}</p>`));
    if (feels) cards.push(card('Feels like', pair(['Daily high', `${Math.round(feels.hi)}°C`], ['Daily low', `${Math.round(feels.lo)}°C`])));
    const pr = hours.length ? hours.reduce((best, r) => ((num(r.precipitation_probability) ?? -1) > (num(best.precipitation_probability) ?? -1) ? r : best), hours[0]) : null;
    const chance = pr ? num(pr.precipitation_probability) : num(day.precipitation_probability);
    if (chance !== null) {
      const sym = pr ? symbolFor(pr.metoffice_weather_code, pr.condition) : null;
      cards.push(card('Next rain', `<p class="dlabel">Chance of rain</p><p class="dvalue">${Math.round(chance)}%</p>${pr && sym ? `<p class="dtext">${esc(sym.name)} ${Math.round(chance)}% at ${esc(fmtHour(pr.datetime, h))}</p>` : ''}`));
    }
    if (hum) cards.push(card('Humidity', pair(['Daily high', `${Math.round(hum.hi)}%`], ['Daily low', `${Math.round(hum.lo)}%`])));
    if (uv) {
      const v = Math.round(uv.hi); const b = uvBand(v);
      cards.push(card('UV', `<p class="dlabel">Daily high</p><p class="dvalue">${v} <span class="dword">${esc(b.word)}</span></p>
        <div class="uv-bar" role="img" aria-label="UV index ${v}, ${esc(b.word)}">${UV_BANDS.map((x) => `<span style="background:${x.colour}"></span>`).join('')}<i class="uv-pin" style="left:${Math.min(100, (v / 12) * 100)}%"></i></div>
        <p class="dtext">${esc(b.advice)}</p>`));
    }
    const vis = h.states[this.config.visibility_entity ?? 'sensor.metoffice_direct_visibility'];
    const kmText = (m: number) => { const km = m / 1000; return km >= 10 ? `${Math.round(km)}km` : `${Math.round(km * 10) / 10}km`; };
    if (this.selected === 0 && vis && !isUnavailable(vis) && num(vis.state) !== null) {
      const m = num(vis.state)!; const km = (vis.attributes.unit_of_measurement === 'm' ? m / 1000 : m);
      cards.push(card('Visibility', `<p class="dlabel">Now</p><p class="dvalue">${esc(kmText(km * 1000))}</p><p class="dword">${esc(visWord(km))}</p>`));
    } else if (dayVis.length) {
      const lo = Math.min(...dayVis); const hi = Math.max(...dayVis);
      cards.push(card('Visibility', `${pair(['Daily low', kmText(lo)], ['Daily high', kmText(hi)])}<p class="dword">${esc(visWord(lo / 1000))} at its lowest</p>`));
    }
    const sun = h.states[this.config.sun_entity ?? 'sun.sun'];
    if (sun && !isUnavailable(sun)) {
      const mine = (iso?: string) => (iso && dayKey(iso, h) === dayKey(day.datetime, h) ? iso : undefined);
      const rise = mine(sun.attributes.next_rising); const set = mine(sun.attributes.next_setting);
      if (rise || set) {
        cards.push(card('Sunrise and sunset', `<div class="sun-line">${moIcon('sunrise-white', 26)}${moIcon('sunset-white', 26)}</div>
          <p class="sun-times"><strong><span class="vh">Sunrise </span>${rise ? esc(fmtTime(rise, h)) : '–'}</strong><strong><span class="vh">Sunset </span>${set ? esc(fmtTime(set, h)) : '–'}</strong></p>`));
      }
    }
    void weather;
    if (!cards.length) return '';
    return `<section aria-labelledby="h-details"><div class="detail-head"><h3 id="h-details">${esc(this.selected === 0 ? 'Today' : fmtDay(day.datetime, h, 'long'))}</h3></div><div class="cards">${cards.join('')}</div></section>`;
  }

  private bind() {
    this.root.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) => b.addEventListener('click', () => {
      this.selected = Number(b.dataset.i);
      this.draw();
      this.root.querySelector<HTMLButtonElement>(`.tab[data-i="${this.selected}"]`)?.focus();
    }));
    this.root.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => b.addEventListener('click', () => {
      this.view = b.dataset.view as View; this.draw();
      this.root.querySelector<HTMLButtonElement>(`[data-view="${this.view}"]`)?.focus();
    }));
    this.root.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.filter as Filter;
      if (this.filters.has(k)) { if (this.filters.size > 1) this.filters.delete(k); } else this.filters.add(k);
      this.draw();
      this.root.querySelector<HTMLButtonElement>(`[data-filter="${k}"]`)?.focus();
    }));
    this.root.querySelector<HTMLButtonElement>('[data-past]')?.addEventListener('click', () => {
      this.pastOpen = !this.pastOpen; this.draw();
      this.root.querySelector<HTMLButtonElement>('[data-past]')?.focus();
    });
    const scroller = this.root.querySelector<HTMLElement>('.hours-scroll');
    this.root.querySelectorAll<HTMLButtonElement>('[data-scroll]').forEach((b) => b.addEventListener('click', () => {
      scroller?.scrollBy({ left: Number(b.dataset.scroll) * (scroller.clientWidth * 0.8) });
    }));
  }
}

export class CivicaWeatherNowCard extends CivicaWeatherForecastCard {
  protected presetSections: Section[] = ['now']; protected presetLogo = false;
  static getStubConfig() { return { type: 'custom:civica-weather-now-card', entity: DEFAULT_ENTITY }; }
  getCardSize() { return 3; }
}
export class CivicaWeatherDailyCard extends CivicaWeatherForecastCard {
  protected presetSections: Section[] = ['days', 'details']; protected presetLogo = false;
  static getStubConfig() { return { type: 'custom:civica-weather-daily-card', entity: DEFAULT_ENTITY }; }
  getCardSize() { return 8; }
}
export class CivicaWeatherHourlyCard extends CivicaWeatherForecastCard {
  protected presetSections: Section[] = ['hourly']; protected presetLogo = false;
  static getStubConfig() { return { type: 'custom:civica-weather-hourly-card', entity: DEFAULT_ENTITY }; }
  getCardSize() { return 5; }
}
export class CivicaWeatherPageCard extends CivicaWeatherForecastCard {
  protected presetSections: Section[] = ALL; protected presetLogo = true; protected pageMode = true;
  static getStubConfig() { return { type: 'custom:civica-weather-page-card', entity: DEFAULT_ENTITY }; }
  getCardSize() { return 20; }
  getGridOptions(): { columns: number | 'full'; min_columns?: number; rows: number | 'auto' } { return { columns: 'full', rows: 'auto' }; }
}
