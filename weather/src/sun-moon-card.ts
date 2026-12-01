// Sun and moon times, read only from Home Assistant's own sun and moon entities.
import { CivicaCard, Variant, dayKey, esc, fmtDateTime, fmtTime, icon, isUnavailable, moIcon } from './shared.ts';

interface SunMoonConfig { type: string; title?: string; variant?: Variant; bare?: boolean; sun_entity?: string; moon_entity?: string }

// Home Assistant's Moon integration reports one of these phases.
const PHASES: Record<string, { name: string; icon: string }> = {
  new_moon: { name: 'New moon', icon: 'moon-new' }, waxing_crescent: { name: 'Waxing crescent', icon: 'moon-waxing-crescent' },
  first_quarter: { name: 'First quarter', icon: 'moon-first-quarter' }, waxing_gibbous: { name: 'Waxing gibbous', icon: 'moon-waxing-gibbous' },
  full_moon: { name: 'Full moon', icon: 'moon-full' }, waning_gibbous: { name: 'Waning gibbous', icon: 'moon-waning-gibbous' },
  last_quarter: { name: 'Last quarter', icon: 'moon-last-quarter' }, waning_crescent: { name: 'Waning crescent', icon: 'moon-waning-crescent' },
};
const SUN_EVENTS: Array<{ attr: string; name: string; icon: string }> = [
  { attr: 'next_dawn', name: 'Dawn', icon: 'sunrise-white' }, { attr: 'next_rising', name: 'Sunrise', icon: 'sunrise-white' },
  { attr: 'next_noon', name: 'Solar noon', icon: '' }, { attr: 'next_setting', name: 'Sunset', icon: 'sunset-white' },
  { attr: 'next_dusk', name: 'Dusk', icon: 'sunset-white' },
];
const STYLES = `
.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 8px; }
.cols h3 { margin: 0 0 8px; font-size: 22px; line-height: 1.25; }
.times { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); column-gap: 24px; row-gap: 4px; }
.times li { display: flex; align-items: center; gap: 10px; }
.times .when { margin-left: auto; font-weight: 700; }
.times .ic { width: 34px; display: inline-flex; }
.state { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; font-weight: 700; font-size: 22px; }
`;

export class CivicaSunMoonCard extends CivicaCard<SunMoonConfig> {
  static getStubConfig() { return { type: 'custom:civica-sun-moon-card', sun_entity: 'sun.sun' }; }
  validate(c: Partial<SunMoonConfig>) {
    if (c.sun_entity !== undefined && !/^sun\.[a-z0-9_]+$/.test(c.sun_entity)) throw new Error('"sun_entity" must be a sun entity ID such as sun.sun');
    if (c.moon_entity !== undefined && !/^sensor\.[a-z0-9_]+$/.test(c.moon_entity)) throw new Error('"moon_entity" must be the sensor from the Moon integration');
  }
  getCardSize() { return 4; }
  draw() {
    const c = this.config; const h = this._hass!;
    const sun = h.states[c.sun_entity ?? 'sun.sun'];
    const moon = c.moon_entity ? h.states[c.moon_entity] : undefined;
    const sunHtml = isUnavailable(sun)
      ? '<p>Sun times are not available.</p>'
      : (() => {
        const up = sun.state === 'above_horizon';
        const events = SUN_EVENTS.map((e) => ({ ...e, at: sun.attributes[e.attr] as string | undefined })).filter((e) => e.at)
          .sort((a, b) => Date.parse(a.at!) - Date.parse(b.at!));
        return `<p class="state"><span>${up ? 'The sun is up' : 'The sun is down'}</span></p>
          <ul class="times">${events.map((e) => `<li><span class="ic">${e.icon ? moIcon(e.icon, 18) : ''}</span><span>${esc(e.name)}</span><span class="when">${esc(dayKey(e.at!, h) === dayKey(new Date().toISOString(), h) ? fmtTime(e.at, h) : fmtDateTime(e.at, h))}</span></li>`).join('')}</ul>`;
      })();
    const moonHtml = !c.moon_entity ? '' : isUnavailable(moon) || !PHASES[moon!.state]
      ? `<section><h3>Moon</h3><p>Moon phase is not available.</p></section>`
      : `<section><h3>Moon</h3><p class="state">${icon(PHASES[moon!.state].icon, 32)}<span>${esc(PHASES[moon!.state].name)}</span></p></section>`;
    this.paint(`<div class="body"><div class="head"><h2 class="title">${esc(c.title ?? 'Sun and moon')}</h2></div>
      <div class="cols"><section class="panel"><h3>Sun</h3>${sunHtml}</section>${moonHtml ? `<div class="panel">${moonHtml}</div>` : ''}</div>
      ${c.bare ? '' : `<p class="footer small muted">Updated at ${esc(fmtTime(sun?.last_updated ?? new Date(), h))}</p>`}</div>`, STYLES);
  }
}
