// The Warnings view: every warning in force or due on the left, the one you choose in full on the right.
import { CivicaCard, Variant, esc, floodIcon, fmtDateTime, icon } from './shared.ts';
import { bannerHtml } from './alerts-card.ts';
import { AreasFeed, IMPACTS, LEVEL_ICON, LIKELIHOODS, NRW_URL, UnifiedAlert, asList, mapSvg, matrixHtml, unifyWarnings } from './warnings.ts';

interface WarningsConfig {
  type: string; title?: string; variant?: Variant; bare?: boolean;
  metoffice_entity?: string; metoffice_status?: string; nrw_entity?: string; nrw_status?: string;
  show_metoffice?: boolean; show_nrw?: boolean;
}

// The standard flood advice for each level, as Natural Resources Wales words it.
const FLOOD_ADVICE: Record<number, { short: string; advice: string }> = {
  3: { short: 'Be prepared', advice: 'Flooding is possible. Be prepared.' },
  2: { short: 'Immediate action required', advice: 'Flooding is expected. Immediate action required.' },
  1: { short: 'Severe flooding. Danger to life', advice: 'Severe flooding. Danger to life.' },
};

const STYLES = `
.wrap { container-type: inline-size; }
.split { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
@container (min-width: 760px) { .split { grid-template-columns: minmax(260px, 1fr) minmax(0, 2fr); align-items: start; } }
.none { margin: 0; font-size: var(--civica-font-size-body, 19px); }
.master { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 0; list-style: none; }
button.alert { font: inherit; text-align: left; cursor: pointer; width: 100%; padding: 0; }
.alert { --tone: var(--info-color); display: grid; grid-template-columns: auto minmax(0, 1fr); background: var(--panel); color: var(--fg); border: 1px solid var(--tone); border-left-width: 1px; }
.alert[aria-pressed="true"] { background: var(--panel-strong); box-shadow: inset 0 0 0 3px var(--tone); }
.alert-icon { display: flex; align-items: center; justify-content: center; padding: 8px 10px; background: var(--tone); color: var(--on-tone); }
.alert-icon--plain { background: rgba(13, 13, 12, 0.5); }
.alert-body { padding: 8px 12px; min-width: 0; display: flex; flex-direction: column; gap: 2px; justify-content: center; }
.alert-title { margin: 0; font-weight: 700; line-height: 1.3; overflow-wrap: anywhere; }
.alert-title .what { font-weight: 400; }
.alert-body p { margin: 0; overflow-wrap: anywhere; }
.flood-icon { display: block; max-width: none; }
.alert--yellow { --tone: #ffe923; --on-tone: #0d0d0c; } .alert--amber { --tone: #ff9900; --on-tone: #0d0d0c; } .alert--red { --tone: #ca0a37; --on-tone: #ffffff; }
.detail { background: var(--panel); display: flex; flex-direction: column; gap: 16px; padding: 16px; min-width: 0; }
.detail h3, .detail h4, .detail p, .detail ul { margin: 0; }
.badge { display: inline-flex; align-items: center; gap: 8px; align-self: flex-start; padding: 4px 12px 4px 8px; font-weight: 700; background: var(--tone); color: var(--on-tone); }
.d-head { display: flex; flex-direction: column; gap: 6px; --tone: #ffe923; --on-tone: #0d0d0c; }
.d-head.alert--amber { --tone: #ff9900; --on-tone: #0d0d0c; } .d-head.alert--red { --tone: #ca0a37; --on-tone: #ffffff; }
.d-subject { font-size: 22px; font-weight: 700; line-height: 1.25; }
.d-headline { font-size: 19px; font-weight: 400; line-height: 1.4; }
.d-when { font-weight: 700; }
.sec { display: flex; flex-direction: column; gap: 6px; }
.sec h4 { font-size: 19px; font-weight: 700; line-height: 1.3; }
.sec ul { padding-left: 22px; display: flex; flex-direction: column; gap: 4px; }
.sec .full { white-space: pre-line; overflow-wrap: anywhere; }
.pair { display: flex; flex-wrap: wrap; gap: 4px 24px; }
.pair span { font-weight: 700; }
.matrix-scroll { overflow-x: auto; max-width: 100%; }
.matrix { min-width: 440px; border-collapse: separate; border-spacing: 3px; width: 100%; max-width: 520px; table-layout: fixed; font-size: 16px; }
.matrix th, .matrix td { padding: 6px 4px; text-align: center; font-weight: 400; background: rgba(13, 13, 12, 0.35); }
.matrix thead th, .matrix thead td { font-weight: 700; background: transparent; }
.matrix tbody th { text-align: left; font-weight: 700; width: 28%; background: transparent; }
.matrix .band { display: block; font-weight: 400; font-size: 14px; }
.matrix td.on { font-weight: 700; font-size: 22px; }
.matrix td.on-yellow { background: #ffe923; color: #0d0d0c; } .matrix td.on-amber { background: #ff9900; color: #0d0d0c; } .matrix td.on-red { background: #ca0a37; color: #ffffff; }
.scale { display: flex; flex-direction: column; gap: 3px; margin: 0; padding: 0; list-style: none; max-width: 520px; }
.scale li { display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: rgba(13, 13, 12, 0.35); }
.scale li[aria-current="true"] { background: var(--tone); color: var(--on-tone); font-weight: 700; }
.scale .sw-yellow { --tone: #ffe923; --on-tone: #0d0d0c; } .scale .sw-amber { --tone: #ff9900; --on-tone: #0d0d0c; } .scale .sw-red { --tone: #ca0a37; --on-tone: #ffffff; }
.warn-map { display: block; width: 100%; max-width: 640px; height: auto; max-height: 420px; }
.foot { display: flex; flex-wrap: wrap; gap: 4px 24px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.3); }
.foot p { margin: 0; }
.note { margin: 0; }
ha-card[data-variant="civica"] .alert { background: var(--card-background-color); color: var(--primary-text-color); }
ha-card[data-variant="civica"] .detail { background: var(--card-background-color); }
`;

export class CivicaWeatherWarningsCard extends CivicaCard<WarningsConfig> {
  protected defaultVariant: Variant = 'met-office';
  private pick = '';
  private areas = new AreasFeed(() => this.schedule());
  static getStubConfig() { return { type: 'custom:civica-weather-warnings-card' }; }
  validate(c: Partial<WarningsConfig>) {
    for (const k of ['metoffice_entity', 'metoffice_status', 'nrw_entity', 'nrw_status'] as const) {
      if (c[k] !== undefined && !/^sensor\.[a-z0-9_]+$/.test(c[k]!)) throw new Error(`"${k}" must be a sensor entity ID`);
    }
  }
  getCardSize() { return 8; }
  connectedCallback() {
    this.pick = new URLSearchParams(location.search).get('alert') ?? this.pick;
    this.schedule();
  }

  draw() {
    const c = this.config; const h = this._hass!;
    const { alerts, metFailed, nrwFailed, stale } = unifyWarnings(h, c);
    this.areas.connect(h, alerts);
    if (!alerts.some((a) => a.key === this.pick)) this.pick = alerts[0]?.key ?? '';
    const chosen = alerts.find((a) => a.key === this.pick);
    const notes = [
      ...(metFailed ? ['Met Office warnings could not be checked. Look at the Met Office website for the latest warnings.'] : []),
      ...(nrwFailed ? ['Flood warnings could not be checked. Look at the Natural Resources Wales website for the latest flood warnings.'] : []),
      ...stale.map((x) => `${x} and may be out of date.`),
    ].map((t) => `<p class="note">${esc(t)}</p>`).join('');
    const title = `<h2 class="title">${esc(c.title ?? 'Warnings')} (${alerts.length})</h2>`;
    if (!alerts.length) { this.paint(`<div class="body">${title}<p class="none">None</p>${notes}</div>`, STYLES); return; }
    this.paint(`<div class="body wrap">${title}<div class="split">
      <ul class="master" aria-label="Warnings">${alerts.map((a) => `<li>${bannerHtml(a, undefined, { pressed: a.key === this.pick })}</li>`).join('')}</ul>
      <article class="detail" aria-live="polite">${chosen ? this.detail(chosen, h) : ''}</article></div>${notes}</div>`, STYLES);
    this.root.querySelectorAll<HTMLButtonElement>('button.alert').forEach((b) => b.addEventListener('click', () => {
      this.pick = b.dataset.key ?? '';
      const url = new URL(location.href); url.searchParams.set('alert', this.pick); history.replaceState(null, '', url);
      this.schedule();
    }));
  }

  private detail(a: UnifiedAlert, h: any): string {
    const r = a.raw;
    const outline = this.areas.outline(a);
    const map = outline ? `<section class="sec"><h4>Map</h4>${mapSvg(outline.geometry, outline.home, a.level)}</section>` : '';
    const badge = `<span class="badge">${a.flood ? floodIcon(a.flood, 24) : icon(LEVEL_ICON[a.level], 20)}${esc(a.type)}</span>`;
    const list = (heading: string, items: string[]) => (items.length ? `<section class="sec"><h4>${esc(heading)}</h4><ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></section>` : '');
    const text = (heading: string, body: string) => (body ? `<section class="sec"><h4>${esc(heading)}</h4><p class="full">${esc(body)}</p></section>` : '');

    if (a.source === 'met') {
      const impact = Number(r.impact) || null; const likelihood = Number(r.likelihood) || null;
      const matrix = matrixHtml(impact, likelihood, a.level);
      const mx = matrix && impact && likelihood
        ? `<section class="sec"><h4>Impact and likelihood</h4><div class="pair"><p>Impact: <span>${esc(IMPACTS[impact - 1])}</span></p><p>Likelihood: <span>${esc(LIKELIHOODS[likelihood - 1].word)} (${esc(LIKELIHOODS[likelihood - 1].band)})</span></p></div>${matrix}</section>` : '';
      const areas = asList(r.areas);
      const modified = r.modified && r.issued && Date.parse(r.modified) > Date.parse(r.issued) ? r.modified : '';
      const lat = Number(h.config?.latitude); const lon = Number(h.config?.longitude);
      const link = Number.isFinite(lat) && Number.isFinite(lon) && r.id ? `https://weather.metoffice.gov.uk/warnings-and-advice/uk-warnings#?id=${encodeURIComponent(String(r.id))}` : '';
      return `<header class="d-head alert--${a.level}">${badge}<p class="d-subject">${esc(a.subject)}</p>${r.headline ? `<h3 class="d-headline">${esc(r.headline)}</h3>` : ''}<p class="d-when">${esc(a.period)}</p></header>
        ${mx}${map}${text('Further details', String(r.details ?? '').trim())}${list('What should I expect?', asList(r.what_to_expect))}${list('What should I do?', asList(r.what_to_do))}${list('Areas affected', areas)}
        ${link ? `<p><a href="${esc(link)}">See this warning on the Met Office website</a></p>` : ''}
        <footer class="foot">${r.issued ? `<p>Issued: ${esc(fmtDateTime(r.issued, h))}</p>` : ''}${modified ? `<p>Updated: ${esc(fmtDateTime(modified, h))}</p>` : ''}${r.update_description ? `<p>Reason for update: ${esc(String(r.update_description).trim())}</p>` : ''}</footer>`;
    }

    const code = Number(r.severity_code);
    const welsh = (h.locale?.language ?? h.language ?? '').startsWith('cy');
    const message = String((welsh && r.message_welsh) || r.message_english || '').trim();
    const scale = `<section class="sec"><h4>Risk level</h4><ul class="scale">${[3, 2, 1].map((k) => `<li class="sw-${k === 3 ? 'yellow' : k === 2 ? 'amber' : 'red'}"${k === code ? ' aria-current="true"' : ''}>${esc(k === 3 ? 'Flood alert' : k === 2 ? 'Flood warning' : 'Severe flood warning')}: ${esc(FLOOD_ADVICE[k].short)}</li>`).join('')}</ul></section>`;
    const changed = [r.message_changed, r.severity_changed].filter(Boolean).sort().pop();
    const updated = changed && r.raised && Date.parse(changed) > Date.parse(r.raised) ? changed : '';
    return `<header class="d-head alert--${a.level}">${badge}<p class="d-subject">${esc(a.subject)}</p><h3 class="d-headline">${esc(FLOOD_ADVICE[code]?.advice ?? '')}</h3><p class="d-when">${esc(a.period)}</p></header>
      ${scale}${map}${text('Further details', message)}
      <section class="sec"><h4>Area affected</h4><p>${esc(r.area_name ?? 'Area not named')}</p>${r.region ? `<p>Region: ${esc(r.region)}</p>` : ''}${r.tidal ? '<p>This is a tidal flood warning.</p>' : ''}</section>
      ${list('What should I do?', code === 3 ? ['Stay up to date with the latest flood information for your area.', 'Prepare a flood kit and check your flood plan.'] : code === 2 ? ['Move people, pets and valuables to a safe place.', 'Do not walk, swim or drive through floodwater.'] : ['Follow the advice of the emergency services.', 'Call 999 if you are in immediate danger.'])}
      <p><a href="${NRW_URL}">Check Natural Resources Wales for information about flood warnings and alerts in this area</a></p>
      <footer class="foot">${r.raised ? `<p>Issued: ${esc(fmtDateTime(r.raised, h))}</p>` : ''}${updated ? `<p>Updated: ${esc(fmtDateTime(updated, h))}</p>` : ''}</footer>`;
  }
}
