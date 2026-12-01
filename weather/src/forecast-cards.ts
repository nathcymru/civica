// Forecast cards laid out in the order of the Met Office forecast page:
// next hour, forecast days, hourly forecast, then the selected day's detail cards.
import {
  CivicaCard, ForecastFeed, MET_OFFICE_LOGO, SeriesFeed, WindUnit, dayKey, esc, fmtDay, fmtHour, fmtTime, fmtWind, isUnavailable, moIcon, num, symbolFor, symbolImg, windFrom,
} from './shared.ts';
import type { Hass } from './shared.ts';

const DEFAULT_ENTITY = 'weather.metoffice_direct';
type Section = 'now' | 'days' | 'hourly' | 'details';
const ALL: Section[] = ['now', 'days', 'hourly', 'details'];
interface ForecastConfig {
  type: string; entity?: string; title?: string; wind_unit?: WindUnit; show_logo?: boolean; sections?: Section[];
  visibility_entity?: string; sun_entity?: string; days?: number; hours?: number;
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
.tabs { display: flex; gap: 4px; margin: 0; padding: 0 0 4px; list-style: none; overflow-x: auto; scroll-snap-type: x proximity; }
.tabs li { flex: 1 0 76px; scroll-snap-align: start; }
.tab { width: 100%; min-height: 44px; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 4px 10px; background: var(--panel); border: 0; border-top: 4px solid transparent; border-radius: 0; color: var(--fg); cursor: pointer; text-align: center; }
.tab[aria-pressed="true"] { border-top-color: var(--pick); background: var(--panel-strong); }
.tab .day { font-size: 19px; font-weight: 700; line-height: 1.25; }
.tab .temps { font-size: var(--civica-font-size-small, 16px); line-height: 1.3; }
.tab .temps strong { font-size: 19px; margin-right: 6px; }
.tab .temps span { opacity: 0.8; }
.panel-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; background: var(--panel-strong); padding: 10px 15px; }
.panel-head h3 { margin: 0; font-size: 19px; font-weight: 700; line-height: 1.25; }
.nav { display: flex; gap: 4px; }
.nav button { min-width: 44px; min-height: 44px; border: 0; border-radius: 0; background: transparent; color: var(--fg); cursor: pointer; font-size: 22px; line-height: 1; }
.nav button:disabled { opacity: 0.4; cursor: default; }
.hours-scroll { overflow-x: auto; background: var(--panel); }
table.hours { border-collapse: collapse; width: max-content; min-width: 100%; }
table.hours th, table.hours td { padding: 6px 4px; text-align: center; vertical-align: middle; font-weight: 400; font-size: 16px; line-height: 1.3; min-width: 72px; }
table.hours thead th { font-size: 16px; font-weight: 600; padding-top: 12px; }
table.hours td .sub { display: block; font-size: 14px; }
table.hours td.rain { color: #ffffff; }
table.hours td.rain.high { color: var(--rain); }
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
const rainIcon = (p: number | null) => moIcon(p !== null && p >= 40 ? 'raindrops-blue' : 'raindrops', 16);
const range = (xs: Array<number | null>) => { const v = xs.filter((x): x is number => x !== null); return v.length ? { hi: Math.max(...v), lo: Math.min(...v) } : null; };


const MS_TO: Record<string, number> = { 'm/s': 1, 'km/h': 3.6, mph: 2.23694, kn: 1.94384 };
// Three-hourly steps carry the highest and lowest temperature of the step, so the middle of the two stands in for the reading.
function fromSeries(r: any, unit: string | undefined): any {
  const f = MS_TO[unit ?? 'km/h'] ?? 3.6;
  const w = (v: unknown) => (num(v) === null ? null : num(v)! * f);
  const hi = num(r.maxScreenAirTemp); const lo = num(r.minScreenAirTemp);
  return {
    datetime: r.datetime, coarse: true,
    temperature: hi !== null && lo !== null ? (hi + lo) / 2 : hi ?? lo,
    apparent_temperature: num(r.feelsLikeTemp), precipitation_probability: num(r.probOfPrecipitation),
    wind_speed: w(r.windSpeed10m), wind_gust_speed: w(r.windGustSpeed10m), wind_bearing: num(r.windDirectionFrom10m),
    humidity: num(r.screenRelativeHumidity), uv_index: num(r.uvIndex), visibility: num(r.visibility),
    metoffice_weather_code: num(r.significantWeatherCode),
  };
}

export class CivicaWeatherForecastCard extends CivicaCard<ForecastConfig> {
  protected presetSections: Section[] = ALL;
  protected presetLogo = true;
  private hourly = new ForecastFeed(() => this.schedule());
  private daily = new ForecastFeed(() => this.schedule());
  private series = new SeriesFeed(() => this.schedule());
  private selected = 0;
  static getStubConfig() { return { type: 'custom:civica-weather-forecast-card', entity: DEFAULT_ENTITY }; }
  validate(c: Partial<ForecastConfig>) {
    if (c.entity !== undefined && !/^weather\.[a-z0-9_]+$/.test(c.entity)) throw new Error('"entity" must be a weather entity ID such as weather.metoffice_direct');
    if (c.wind_unit !== undefined && c.wind_unit !== 'mph' && c.wind_unit !== 'entity') throw new Error('"wind_unit" must be "mph" or "entity"');
    if (c.sections !== undefined && !(Array.isArray(c.sections) && c.sections.length && c.sections.every((x) => ALL.includes(x)))) throw new Error('"sections" must list some of: now, days, hourly, details');
    for (const k of ['days', 'hours'] as const) if (c[k] !== undefined && !(Number.isInteger(c[k]) && c[k]! >= 1 && c[k]! <= 48)) throw new Error(`"${k}" must be a whole number from 1 to 48`);
  }
  getCardSize() { return 12; }
  connectedCallback() { this.schedule(); }
  disconnectedCallback() { this.hourly.disconnect(); this.daily.disconnect(); }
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

  draw() {
    const c = this.config; const h = this._hass!; const entity = c.entity ?? DEFAULT_ENTITY;
    const s = h.states[entity];
    if (isUnavailable(s)) { this.paint(`<div class="pad"><p class="empty">The forecast is not available. Check the Met Office connection in Home Assistant.</p></div>`, STYLES); return; }
    this.hourly.connect(h, entity, 'hourly'); this.daily.connect(h, entity, 'daily');
    const want: WindUnit = c.wind_unit ?? 'mph'; const unit = s.attributes.wind_speed_unit;
    const sections = c.sections ?? this.presetSections;
    this.series.connect(h);
    const steps = this.series.rows.map((r) => fromSeries(r, unit));
    const days = [...this.daily.items, ...this.extraDays(this.daily.items, steps, h)].slice(0, c.days ?? 10);
    if (this.selected >= days.length) this.selected = 0;
    const now = Date.now();
    const hourlyAll = this.hourly.items.filter((f) => new Date(f.datetime).getTime() > now - 3600_000);
    const dayItem = days[this.selected];
    const dk = dayItem ? dayKey(dayItem.datetime, h) : '';
    const fine = dayItem ? hourlyAll.filter((f) => dayKey(f.datetime, h) === dk) : hourlyAll;
    const dayHours = (fine.length ? fine : steps.filter((f) => dayKey(f.datetime, h) === dk)).slice(0, c.hours ?? 24);
    const dayVis = steps.filter((f) => dayKey(f.datetime, h) === dk).map((f) => num(f.visibility)).filter((x): x is number => x !== null);
    const logo = (c.show_logo ?? this.presetLogo) ? `<div class="top"><img class="logo" src="${MET_OFFICE_LOGO}" alt="Met Office">${c.title ? `<h2>${esc(c.title)}</h2>` : ''}</div>` : (c.title ? `<div class="top"><h2>${esc(c.title)}</h2></div>` : '');
    // The page ground follows the weather of the chosen day: the next hour for today, the daytime weather for later days.
    const sunDown = h.states['sun.sun']?.state === 'below_horizon';
    const bgCode = this.selected === 0 ? num(hourlyAll[0]?.metoffice_weather_code ?? s.attributes.metoffice_weather_code) : num(dayItem?.metoffice_weather_code);
    const back = backdrop(bgCode ?? undefined, this.selected === 0 && sunDown);
    const parts: string[] = [];
    if (sections.includes('now')) parts.push(this.nowHtml(s, hourlyAll[0], want, unit, back));
    if (sections.includes('days')) parts.push(this.daysHtml(days, h));
    if (sections.includes('hourly')) parts.push(this.hourlyHtml(dayHours, dayItem, want, unit, h));
    if (sections.includes('details')) parts.push(this.detailsHtml(dayItem, dayHours, want, unit, h, s, dayVis));
    const fetched = s.attributes.fetched_at ?? s.last_updated;
    this.paint(`${logo}<div class="page">${parts.join('')}<p class="updated pad">Updated at ${esc(fmtTime(fetched, h))}</p></div>`, STYLES, `--ground:${back.colour}`);
    this.bind();
  }

  private nowHtml(s: any, next: any, want: WindUnit, unit: string | undefined, back: { colour: string; hero: string }): string {
    // The first hourly step is the forecast for the next hour; fall back to the current reading.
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
            ${tr('Chance of rain', rows.map((r) => { const p = num(r.precipitation_probability); return `<span class="cell">${rainIcon(p)}${esc(pct(r.precipitation_probability))}</span>`; }).map((x, i) => x), 'rain')}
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
