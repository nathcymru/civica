// Corners that no theme key reaches. Each host below draws a round shape from a
// hardcoded rule, a value set on its own :host, or the shared circle step that
// radio buttons, avatars and map markers also read, so the theme cannot square
// it without squaring those. The sheet is adopted last in the host's own shadow
// root so it wins over HA's stylesheet at equal specificity. Switches, gauges,
// chips, radio buttons, person pictures, map markers and the attention count
// stay round by design, so none of them appear here.
export const SQUARE_CORNER_STYLES: Record<string, string> = {
  // The search field above the Entities, Devices, Automations and Helpers tables.
  // HA sets its 10px corner on the field itself above 871px, so the host rule is not enough.
  'hass-tabs-subpage-data-table': 'ha-input-search { --ha-input-search-border-radius: 0; }',
  'ha-data-table': 'ha-input-search { --ha-input-search-border-radius: 0; }',
  // The selected-state highlight behind the light power button.
  'ha-icon-button-group': '.thumb { border-radius: 0; }',
  // The icon behind each entry in Settings.
  'ha-config-navigation-list': '.icon-background { border-radius: 0; }',
  // The expand arrow of a filter or target group.
  'ha-expansion-panel': '.summary-icon { border-radius: 0; }',
  // The minus and plus buttons beside a thermostat dial draw a 50% circle.
  'ha-outlined-icon-button': 'ha-button::part(base), ha-button::after { border-radius: 0; }',
  // The title of the more-info dialog sets its own 20px regular text, so the
  // dialog title keys do not reach it. It takes the card heading role instead.
  'ha-more-info-dialog': '.title { font-size: var(--civica-font-size-heading); font-weight: 700; line-height: 1.45; }',
  // Zoom buttons and attribution on a map; markers stay circles.
  'ha-map': '.maplibregl-ctrl-group, .maplibregl-ctrl-group button, .maplibregl-ctrl-attrib, .maplibregl-ctrl-attrib.maplibregl-compact, .maplibregl-ctrl-attrib-button { border-radius: 0; }',
};
