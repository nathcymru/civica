// Dev-only fixture harness: invented weather and warnings. Not shipped.
import '../dist/civica-weather-cards.js';
const { themes } = await (await fetch('../../design-system/themes.json')).json();
const theme = themes['Civica Blue'];
const mode = document.getElementById('preview-mode');
function applyTheme() {
  for (const [name, value] of Object.entries({ ...theme, ...theme.modes[mode.value] })) if (typeof value === 'string' && !name.startsWith('card-mod')) document.documentElement.style.setProperty(`--${name}`, value);
}
mode.addEventListener('change', applyTheme); applyTheme();

const at = (h) => new Date(Date.now() + h * 3600_000).toISOString();
const hourly = Array.from({ length: 48 }, (_, i) => ({ datetime: at(i + 1), temperature: 12 - (i % 9) / 2, apparent_temperature: 10 - (i % 9) / 2, precipitation_probability: (i * 7) % 90, metoffice_weather_code: [7, 8, 12, 15, 3, 1][i % 6], wind_gust_speed: 30 + (i % 7) * 4, wind_speed: 20, wind_bearing: (i * 40) % 360 }));
const daily = Array.from({ length: 6 }, (_, i) => ({ datetime: at(i * 24), temperature: 15 - i, templow: 7 - i, precipitation_probability: 20 + i * 8, metoffice_weather_code: [7, 3, 12, 15, 24, 1][i], metoffice_night_weather_code: 0, wind_speed: 19, wind_gust_speed: 42, wind_bearing: 211, humidity: 83, uv_index: 1 }));
hourly.forEach((r, i) => { r.humidity = 80 + (i % 9); r.uv_index = i % 24 > 9 && i % 24 < 15 ? 1 : 0; });
const sunTime = (h) => at(h);
const base = {
  'weather.metoffice_direct': { entity_id: 'weather.metoffice_direct', state: 'cloudy', last_updated: at(0), attributes: { temperature: 13.1, temperature_unit: '°C', apparent_temperature: 10.6, humidity: 89, uv_index: 0, pressure: 1010, pressure_unit: 'hPa', wind_bearing: 179, wind_gust_speed: 33.3, wind_speed: 22.2, wind_speed_unit: 'km/h', visibility: 10.8, visibility_unit: 'km', precipitation_probability: 5, metoffice_weather_code: 7, fetched_at: at(-0.2) } },
  'sun.sun': { entity_id: 'sun.sun', state: 'below_horizon', last_updated: at(0), attributes: { next_dawn: sunTime(5), next_rising: sunTime(6), next_noon: sunTime(10), next_setting: sunTime(14), next_dusk: sunTime(15) } },
  'sensor.metoffice_direct_visibility': { state: '10834', attributes: { unit_of_measurement: 'm' } },
  'sensor.moon': { entity_id: 'sensor.moon', state: 'waxing_gibbous', last_updated: at(0), attributes: {} },
  'sensor.metoffice_direct_warnings_api_status': { state: 'available', attributes: {} },
  'sensor.nrw_flood_direct_api_status': { state: 'available', attributes: {} },
};
const active = {
  'sensor.metoffice_direct_warning_level': { state: 'amber', attributes: { fetched_at: at(-0.1), stale_after_seconds: 3600, warnings: [
    { level: 'yellow', weather_types: ['Rain'], headline: 'Yellow warning of rain across north Wales', valid_from: at(30), valid_to: at(48), areas: ['Clwyd'], active: false },
    { level: 'amber', weather_types: ['Wind'], headline: 'Amber warning of wind for Flintshire', valid_from: at(-2), valid_to: at(12), areas: ['Flintshire', 'Wrexham'], active: true, what_to_expect: 'Longer journey times are likely.', what_to_do: 'Plan your journey before you set out.' },
  ] } },
  'sensor.nrw_flood_direct_warnings': { state: 'flood_warning', attributes: { fetched_at: at(-0.1), stale_after_seconds: 3600, scope: { coverage_status: 'matched' }, cleared_warnings: [{ area_name: 'Lower Dee', severity_changed: at(-5) }], warnings: [
    { severity_code: 2, severity: 'flood warning', area_name: 'River Alyn at Mold', region: 'North Wales', raised: at(-3), tidal: false, message_english: 'River levels are rising. Flooding of roads and low-lying land is expected.' },
    { severity_code: 1, severity: 'severe flood warning', area_name: 'Dee estuary', region: 'North Wales', raised: at(-1), tidal: true, message_english: 'Severe flooding is expected. Act now.' },
  ] } },
};
const none = {
  'sensor.metoffice_direct_warning_level': { state: 'none', attributes: { fetched_at: at(-0.1), stale_after_seconds: 3600, warnings: [] } },
  'sensor.nrw_flood_direct_warnings': { state: 'none', attributes: { fetched_at: at(-0.1), stale_after_seconds: 3600, scope: { coverage_status: 'no_matching_areas' }, warnings: [], cleared_warnings: [] } },
};
const down = {
  'sensor.metoffice_direct_warning_level': { state: 'unavailable', attributes: {} },
  'sensor.nrw_flood_direct_warnings': { state: 'unavailable', attributes: {} },
  'sensor.metoffice_direct_warnings_api_status': { state: 'unavailable', attributes: {} },
};
const sets = { active, none, down };
const hass = (kind) => ({ language: 'en-GB', locale: { language: 'en-GB', time_format: '24' }, config: { time_zone: 'Europe/London' }, states: { ...base, ...sets[kind] },
  connection: { subscribeMessage: async (cb, msg) => { setTimeout(() => cb({ forecast: msg.forecast_type === 'hourly' ? hourly : daily }), 0); return () => {}; } } });
const mount = document.getElementById('mount');
const TYPES = ['civica-weather-forecast-card', 'civica-weather-alerts-card', 'civica-sun-moon-card'];
function build() {
  mount.replaceChildren();
  const variant = document.getElementById('preview-variant').value === 'civica' ? undefined : 'met-office';
  const kind = document.getElementById('preview-warnings').value;
  for (const t of TYPES) {
    const c = document.createElement(t);
    c.setConfig({ type: `custom:${t}`, ...(t === 'civica-weather-alerts-card' && variant ? { variant } : {}), ...(t === 'civica-sun-moon-card' ? { moon_entity: 'sensor.moon' } : {}) });
    c.hass = hass(kind); mount.append(c);
  }
}
for (const id of ['preview-variant', 'preview-warnings']) document.getElementById(id).addEventListener('change', build);
build();
