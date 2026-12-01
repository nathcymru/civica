// Current conditions, hourly and daily forecast cards.
import {
  CivicaCard, ForecastFeed, MET_OFFICE_LOGO, MISSING, WindUnit, Variant, dayKey, esc, fmtDay, fmtHour, fmtPercent, fmtPressure, fmtTemp, fmtTime, fmtVisibility, fmtWind, icon,
  isUnavailable, num, symbolFor, windFrom,
} from './shared.ts';

const DEFAULT_ENTITY = 'weather.metoffice_direct';
interface WeatherConfig { type: string; entity?: string; title?: string; variant?: Variant; wind_unit?: WindUnit; show_logo?: boolean }
interface HourlyConfig extends WeatherConfig { hours?: number; visible_rows?: number }
interface DailyConfig extends WeatherConfig { days?: number }

function checkCommon(c: Partial<WeatherConfig>): void {
  const entity = c.entity ?? DEFAULT_ENTITY;
  if (!/^weather\.[a-z0-9_]+$/.test(entity)) throw new Error('"entity" must be a weather entity ID such as weather.metoffice_direct');
  if (c.wind_unit !== undefined && c.wind_unit !== 'mph' && c.wind_unit !== 'entity') throw new Error('"wind_unit" must be "mph" or "entity"');
}
const logoHtml = (c: WeatherConfig) => (c.show_logo === false ? '' : `<img class="logo" src="${MET_OFFICE_LOGO}" alt="Met Office">`);
const windArrow = (deg: unknown) => {
  const n = num(deg);
  // The arrow points the way the wind blows to, which is opposite to the direction it comes from.
  return n === null ? '' : `<span class="wind-arrow" style="transform:rotate(${Math.round(n + 180)}deg)">${icon('arrow-up', 18)}</span>`;
};

const FORECAST_STYLES = `
.now { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 5px 15px; align-items: center; }
.now .temp { font-size: 48px; font-weight: 700; line-height: 1.1; }
.now .cond { margin: 0; font-size: 22px; font-weight: 700; }
.now .feels { margin: 0; }
.table-wrap { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; }
caption { text-align: left; font-weight: 700; padding-bottom: 8px; }
th, td { text-align: left; padding: 8px 10px 8px 0; vertical-align: middle; border-bottom: 1px solid var(--edge); }
ha-card[data-variant="met-office"] th, ha-card[data-variant="met-office"] td { border-bottom-color: rgba(255,255,255,0.25); }
thead th { font-size: var(--civica-font-size-small, 16px); font-weight: 400; }
tbody th { font-weight: 700; white-space: nowrap; }
.day-row th { padding-top: 14px; font-size: var(--civica-font-size-small, 16px); }
td.sym { white-space: nowrap; }
td.sym span { margin-left: 6px; }
@media (max-width: 480px) { td.sym span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } th, td { padding-right: 6px; } }
details { margin: 0; }
summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; padding: 6px 0; text-decoration: underline; }
.tabs { display: grid; grid-template-columns: repeat(auto-fit, minmax(86px, 1fr)); gap: 4px; margin: 0; padding: 0; list-style: none; }
.tab { width: 100%; min-height: 44px; border: 0; border-radius: 0; background: var(--panel); color: var(--fg); padding: 8px 6px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; }
.tab[aria-pressed="true"] { background: var(--pick); color: var(--on-pick); }
.tab .day { font-size: var(--civica-font-size-small, 16px); font-weight: 700; }
.tab .max { font-weight: 700; font-size: 22px; line-height: 1.2; }
.tab .min { font-size: var(--civica-font-size-small, 16px); }
.detail h3 { margin: 0 0 8px; font-size: 22px; line-height: 1.25; }
.pair { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
`;

function updatedLine(s: any, hass: any): string {
  const t = s?.attributes?.fetched_at ?? s?.last_updated;
  return t ? `Updated at ${esc(fmtTime(t, hass))}` : '';
}

export class CivicaWeatherNowCard extends CivicaCard<WeatherConfig> {
  static getStubConfig() { return { type: 'custom:civica-weather-now-card', entity: DEFAULT_ENTITY }; }
  validate(c: Partial<WeatherConfig>) { checkCommon(c); }
  getCardSize() { return 5; }
  draw() {
    const c = this.config; const h = this._hass!;
    const s = h.states[c.entity ?? DEFAULT_ENTITY];
    if (isUnavailable(s)) { this.paint(`<div class="body"><p class="notice">Weather information is not available. Check the Met Office connection in Home Assistant.</p></div>`); return; }
    const a = s.attributes; const want = c.wind_unit ?? (this.variant === 'met-office' ? 'mph' : 'entity');
    const sym = symbolFor(a.metoffice_weather_code, s.state);
    const dir = windFrom(a.wind_bearing);
    const metric = (label: string, ic: string, value: string, note = '') => `<div class="metric"><dt>${icon(ic, 18)}${esc(label)}</dt><dd>${value}${note}</dd></div>`;
    const sunUp = h.states['sun.sun']?.state === 'above_horizon';
    void sunUp;
    this.paint(`
      ${c.show_logo === false ? '' : `<div class="logo-bar">${logoHtml(c)}</div>`}
      <div class="body">
        <div class="head"><h2 class="title">${esc(c.title ?? 'Weather now')}</h2></div>
        <div class="now">
          <span aria-hidden="true">${icon(sym.icon, 72)}</span>
          <div>
            <div class="temp"><span class="vh">Temperature </span>${esc(fmtTemp(a.temperature))}${a.temperature_unit ? `<span class="vh"> ${esc(String(a.temperature_unit).replace('°', 'degrees '))}</span>` : ''}</div>
            <p class="cond">${esc(sym.name)}</p>
            <p class="feels">Feels like ${esc(fmtTemp(a.apparent_temperature))}</p>
          </div>
        </div>
        <dl class="metrics">
          ${metric('Chance of rain', 'water-percent', esc(fmtPercent(a.precipitation_probability)))}
          ${metric('Wind gust', 'weather-windy', `${esc(fmtWind(a.wind_gust_speed, a.wind_speed_unit, want))}`, dir ? ` <small>from the ${esc(dir)} ${windArrow(a.wind_bearing)}</small>` : '')}
          ${metric('Average wind', 'weather-windy', esc(fmtWind(a.wind_speed, a.wind_speed_unit, want)))}
          ${metric('Humidity', 'water-percent', esc(fmtPercent(a.humidity)))}
          ${metric('UV index', 'white-balance-sunny', esc(num(a.uv_index) === null ? MISSING : String(Math.round(num(a.uv_index)!))))}
          ${metric('Visibility', 'eye-outline', esc(fmtVisibility(a.visibility, a.visibility_unit)))}
          ${metric('Pressure', 'gauge', esc(fmtPressure(a.pressure, a.pressure_unit)))}
        </dl>
        <p class="footer small muted">${updatedLine(s, h)}${c.show_logo === false ? '' : ' · Met Office data'}</p>
      </div>`, FORECAST_STYLES);
  }
}

export class CivicaWeatherHourlyCard extends CivicaCard<HourlyConfig> {
  private feed = new ForecastFeed(() => this.schedule());
  static getStubConfig() { return { type: 'custom:civica-weather-hourly-card', entity: DEFAULT_ENTITY }; }
  validate(c: Partial<HourlyConfig>) {
    checkCommon(c);
    for (const k of ['hours', 'visible_rows'] as const) if (c[k] !== undefined && !(Number.isInteger(c[k]) && c[k]! >= 1 && c[k]! <= 48)) throw new Error(`"${k}" must be a whole number from 1 to 48`);
  }
  getCardSize() { return 8; }
  connectedCallback() { this.schedule(); }
  disconnectedCallback() { this.feed.disconnect(); }
  draw() {
    const c = this.config; const h = this._hass!; const entity = c.entity ?? DEFAULT_ENTITY;
    const s = h.states[entity];
    if (isUnavailable(s)) { this.paint(`<div class="body"><p class="notice">Hourly forecast is not available. Check the Met Office connection in Home Assistant.</p></div>`); return; }
    this.feed.connect(h, entity, 'hourly');
    const want = c.wind_unit ?? (this.variant === 'met-office' ? 'mph' : 'entity');
    const unit = s.attributes.wind_speed_unit;
    const now = Date.now();
    const rows = this.feed.items.filter((f) => new Date(f.datetime).getTime() > now - 3600_000).slice(0, c.hours ?? 24);
    if (!rows.length) { this.paint(`<div class="body"><div class="head"><h2 class="title">${esc(c.title ?? 'Hour by hour')}</h2></div><p class="notice">No hourly forecast has been supplied yet.</p></div>`, FORECAST_STYLES); return; }
    let lastDay = '';
    const line = (f: any) => {
      const sym = symbolFor(f.metoffice_weather_code, f.condition);
      const dk = dayKey(f.datetime, h); let head = '';
      if (dk !== lastDay) { lastDay = dk; head = `<tr class="day-row"><th colspan="5" scope="colgroup">${esc(fmtDay(f.datetime, h, 'long'))}</th></tr>`; }
      return `${head}<tr><th scope="row">${esc(fmtHour(f.datetime, h))}</th><td class="sym">${icon(sym.icon, 24)}<span>${esc(sym.name)}</span></td><td>${esc(fmtTemp(f.temperature))}<span class="vh"> feels like ${esc(fmtTemp(f.apparent_temperature))}</span></td><td>${esc(fmtPercent(f.precipitation_probability))}</td><td>${esc(fmtWind(f.wind_gust_speed, unit, want))} ${windArrow(f.wind_bearing)}</td></tr>`;
    };
    const visible = c.visible_rows ?? 12;
    const shown = rows.slice(0, visible); const rest = rows.slice(visible);
    const tableOf = (items: any[], caption: string) => `<div class="table-wrap"><table><caption class="vh">${esc(caption)}</caption><thead><tr><th scope="col">Time</th><th scope="col">Weather</th><th scope="col">Temperature</th><th scope="col">Chance of rain</th><th scope="col">Wind gust</th></tr></thead><tbody>${(lastDay = '', items.map(line).join(''))}</tbody></table></div>`;
    this.paint(`
      ${c.show_logo === false ? '' : `<div class="logo-bar">${logoHtml(c)}</div>`}
      <div class="body">
        <div class="head"><h2 class="title">${esc(c.title ?? 'Hour by hour')}</h2></div>
        ${tableOf(shown, 'Hourly forecast')}
        ${rest.length ? `<details><summary>Show the next ${rest.length} hours</summary>${tableOf(rest, 'Later hourly forecast')}</details>` : ''}
        <p class="footer small muted">${updatedLine(s, h)}</p>
      </div>`, FORECAST_STYLES);
  }
}

export class CivicaWeatherDailyCard extends CivicaCard<DailyConfig> {
  private feed = new ForecastFeed(() => this.schedule());
  private selected = 0;
  static getStubConfig() { return { type: 'custom:civica-weather-daily-card', entity: DEFAULT_ENTITY }; }
  validate(c: Partial<DailyConfig>) {
    checkCommon(c);
    if (c.days !== undefined && !(Number.isInteger(c.days) && c.days >= 1 && c.days <= 10)) throw new Error('"days" must be a whole number from 1 to 10');
  }
  getCardSize() { return 7; }
  connectedCallback() { this.schedule(); }
  disconnectedCallback() { this.feed.disconnect(); }
  draw() {
    const c = this.config; const h = this._hass!; const entity = c.entity ?? DEFAULT_ENTITY;
    const s = h.states[entity];
    if (isUnavailable(s)) { this.paint(`<div class="body"><p class="notice">Daily forecast is not available. Check the Met Office connection in Home Assistant.</p></div>`); return; }
    this.feed.connect(h, entity, 'daily');
    const want = c.wind_unit ?? (this.variant === 'met-office' ? 'mph' : 'entity');
    const unit = s.attributes.wind_speed_unit;
    const days = this.feed.items.slice(0, c.days ?? 10);
    if (!days.length) { this.paint(`<div class="body"><div class="head"><h2 class="title">${esc(c.title ?? 'Forecast days')}</h2></div><p class="notice">No daily forecast has been supplied yet.</p></div>`, FORECAST_STYLES); return; }
    if (this.selected >= days.length) this.selected = 0;
    const d = days[this.selected]; const sym = symbolFor(d.metoffice_weather_code, d.condition);
    const night = d.metoffice_night_weather_code !== undefined ? symbolFor(d.metoffice_night_weather_code) : null;
    const dir = windFrom(d.wind_bearing);
    const tabs = days.map((f, i) => {
      const fs = symbolFor(f.metoffice_weather_code, f.condition);
      return `<li><button type="button" class="tab" data-i="${i}" aria-pressed="${i === this.selected}"><span class="day">${esc(i === 0 ? 'Today' : fmtDay(f.datetime, h))}</span>${icon(fs.icon, 28)}<span class="vh">${esc(fs.name)}, </span><span class="max"><span class="vh">highest </span>${esc(fmtTemp(f.temperature))}</span><span class="min"><span class="vh">lowest </span>${esc(fmtTemp(f.templow))}</span></button></li>`;
    }).join('');
    const metric = (label: string, ic: string, value: string) => `<div class="metric"><dt>${icon(ic, 18)}${esc(label)}</dt><dd>${value}</dd></div>`;
    this.paint(`
      ${c.show_logo === false ? '' : `<div class="logo-bar">${logoHtml(c)}</div>`}
      <div class="body">
        <div class="head"><h2 class="title">${esc(c.title ?? 'Forecast days')}</h2></div>
        <ul class="tabs" aria-label="Choose a day">${tabs}</ul>
        <div class="detail" aria-live="polite">
          <h3>${esc(fmtDay(d.datetime, h, 'long'))}</h3>
          <div class="pair"><span>${icon(sym.icon, 40)}</span><span><strong>${esc(sym.name)}</strong> by day${night ? `, ${esc(night.name.toLowerCase())} overnight` : ''}</span></div>
          <dl class="metrics" style="margin-top:12px">
            ${metric('Highest', 'thermometer', esc(fmtTemp(d.temperature)))}
            ${metric('Lowest', 'thermometer', esc(fmtTemp(d.templow)))}
            ${metric('Chance of rain', 'water-percent', esc(fmtPercent(d.precipitation_probability)))}
            ${metric('Average wind', 'weather-windy', esc(fmtWind(d.wind_speed, unit, want)))}
            ${metric('Wind gust', 'weather-windy', `${esc(fmtWind(d.wind_gust_speed, unit, want))}${dir ? ` <small>from the ${esc(dir)}</small>` : ''}`)}
            ${metric('Humidity', 'water-percent', esc(fmtPercent(d.humidity)))}
            ${metric('UV index', 'white-balance-sunny', esc(num(d.uv_index) === null ? MISSING : String(Math.round(num(d.uv_index)!))))}
          </dl>
        </div>
        <p class="footer small muted">${updatedLine(s, h)}</p>
      </div>`, FORECAST_STYLES);
    this.root.querySelectorAll<HTMLButtonElement>('.tab').forEach((b) => b.addEventListener('click', () => {
      this.selected = Number(b.dataset.i);
      this.draw();
      this.root.querySelector<HTMLButtonElement>(`.tab[data-i="${this.selected}"]`)?.focus();
    }));
  }
}
void fmtDay;
