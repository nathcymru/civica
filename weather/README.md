# Civica weather cards

Five dashboard cards for Home Assistant, built from one module: `weather/dist/civica-weather-cards.js`.

| Card type | Purpose |
| --- | --- |
| `custom:civica-weather-now-card` | Current conditions from a weather entity |
| `custom:civica-weather-hourly-card` | Hour by hour forecast table |
| `custom:civica-weather-daily-card` | Forecast days with a day picker |
| `custom:civica-weather-alerts-card` | Met Office warnings and Natural Resources Wales flood warnings as icon-led alerts |
| `custom:civica-sun-moon-card` | Sun times from `sun.sun`; moon phase only when `moon_entity` names a Moon integration sensor |

Install: copy the built file to `/config/www/civica/civica-weather-cards.js` and add `/local/civica/civica-weather-cards.js?v=1.0.0` as a dashboard resource (JavaScript module). The cards then appear in the card picker.

Options shared by the forecast cards: `entity` (default `weather.metoffice_direct`), `title` (read out by screen readers, not shown), `variant` (`civica` or `met-office`), `wind_unit` (`mph` or `entity`), `show_logo`.
Alerts card: `metoffice_entity`, `metoffice_status`, `nrw_entity`, `nrw_status`, `show_metoffice`, `show_nrw`.

Warning colours are the published Met Office yellow, amber and red. Each level is also written in words and has its own icon. NRW severe flood warning maps to red, flood warning to amber and flood alert to yellow. A missing feed is never shown as an all-clear.

The Met Office logo is the unmodified official file, used with the owner's permission as a recorded exception to the Civica identity rules. Preview with sample data: serve the repository and open `weather/dev/`.
