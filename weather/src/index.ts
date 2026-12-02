// Entry point: registers every Civica weather card and lists it in the dashboard card picker.
import { CivicaWeatherForecastCard, CivicaWeatherNowCard, CivicaWeatherHourlyCard, CivicaWeatherDailyCard, CivicaWeatherPageCard } from './forecast-cards.ts';
import { CivicaWeatherAlertsCard } from './alerts-card.ts';
import { CivicaWeatherWarningsCard } from './warnings-card.ts';
import { CivicaSunMoonCard } from './sun-moon-card.ts';

const CARDS = [
  { tag: 'civica-weather-page-card', ctor: CivicaWeatherPageCard, name: 'Civica weather page', description: 'The whole forecast page for a panel dashboard view: daily, detailed, map, long range and video forecasts, warnings and air pollution, filling the width.' },
  { tag: 'civica-weather-forecast-card', ctor: CivicaWeatherForecastCard, name: 'Civica weather forecast', description: 'The full forecast: next hour, forecast days, hourly forecast and daily details, with Met Office weather symbols.' },
  { tag: 'civica-weather-now-card', ctor: CivicaWeatherNowCard, name: 'Civica weather now', description: 'The next hour: temperature, weather, feels like, rain chance and gust.' },
  { tag: 'civica-weather-hourly-card', ctor: CivicaWeatherHourlyCard, name: 'Civica hour by hour forecast', description: 'The hourly forecast as a table you can scroll sideways.' },
  { tag: 'civica-weather-daily-card', ctor: CivicaWeatherDailyCard, name: 'Civica forecast days', description: 'Forecast days with detail cards for the day you choose.' },
  { tag: 'civica-weather-alerts-card', ctor: CivicaWeatherAlertsCard, name: 'Civica weather and flood warnings', description: 'Met Office weather warnings and Natural Resources Wales flood warnings in one list of headline banners.' },
  { tag: 'civica-weather-warnings-card', ctor: CivicaWeatherWarningsCard, name: 'Civica warnings view', description: 'Every Met Office weather warning and Natural Resources Wales flood warning in force or due: a list on the left and the full warning on the right, with a map.' },
  { tag: 'civica-sun-moon-card', ctor: CivicaSunMoonCard, name: 'Civica sun and moon', description: 'Dawn, sunrise, solar noon, sunset and dusk, with the moon phase when a moon sensor is set.' },
] as const;

const w = window as unknown as { customCards?: Array<Record<string, unknown>> };
w.customCards = w.customCards || [];
for (const c of CARDS) {
  if (!customElements.get(c.tag)) customElements.define(c.tag, c.ctor);
  if (!w.customCards.some((x) => x.type === c.tag)) w.customCards.push({ type: c.tag, name: c.name, description: c.description, preview: true, documentationURL: 'https://nathcymru.github.io/civica/' });
}
