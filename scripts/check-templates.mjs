// Checks the AI page templates and any page or lexicon record that opts in to them.
// Why opt-in: most pages do not yet carry a Layer 2 or Layer 3 block, so a page is
// only checked once it declares `component.native`, `component.api` or `pattern`.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { parse } from 'yaml';

const errors = [];
const fail = (where, message) => errors.push(`${where}: ${message}`);

for (const name of ['layer-2-native-element', 'layer-3-custom-card', 'pattern', 'lexicon-entry']) {
  if (!existsSync(`docs/ai/templates/${name}.md`)) fail(`docs/ai/templates/${name}.md`, 'template is missing');
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.md.erb') ? [`${dir}/${e.name}`] : []);

const split = (raw) => {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  return m ? { front: parse(m[1]) || {}, body: m[2] } : { front: {}, body: raw };
};
const ids = (body) => new Set([...body.matchAll(/<h2 id="([^"]+)"/g)].map((m) => m[1]));
const need = (where, ids_, list) => { for (const id of list) if (!ids_.has(id)) fail(where, `missing section id "${id}"`); };

const TIERS = ['native-variable', 'card-mod', 'unsupported'];
const SCOPES = ['card-mod-card-yaml', 'card-mod-more-info-yaml', 'card-mod-root-yaml', 'companion-module', 'none'];
let checked = 0;

for (const file of walk('docs/source')) {
  const { front, body } = split(readFileSync(file, 'utf8'));
  const found = ids(body);
  const native = front.component?.native;
  const api = front.component?.api;
  const pattern = front.pattern;

  if (native) {
    checked++;
    if (!TIERS.includes(native.tier)) fail(file, `native.tier must be one of ${TIERS.join(', ')}`);
    if (!native.tag) fail(file, 'native.tag is required');
    need(file, found, ['override', 'performance', 'after-an-update']);
    if (native.tier === 'native-variable' && !(native.keys || []).length) fail(file, 'native-variable needs keys');
    if (native.tier === 'card-mod') {
      if (!SCOPES.includes(native.scope)) fail(file, `native.scope must be one of ${SCOPES.join(', ')}`);
      if (!(native.shadow_path || []).length) fail(file, 'card-mod needs shadow_path');
      const v = native.verified || {};
      if (!v.core || !v.frontend_commit || !v.date || !['live', 'source'].includes(v.method)) fail(file, 'card-mod needs verified core, frontend_commit, date and method');
      if (!native.performance) fail(file, 'card-mod needs performance');
      if (/\*/.test((native.shadow_path || []).join(' '))) fail(file, 'shadow_path must not use wildcards');
    }
    if (native.tier === 'unsupported' && !native.alternative) fail(file, 'unsupported needs alternative');
  }

  if (api) {
    checked++;
    if (!api.element) fail(file, 'api.element is required');
    if (!['primitive', 'card'].includes(api.kind)) fail(file, 'api.kind must be primitive or card');
    for (const p of api.props || []) if (!p.name || !p.type || typeof p.required !== 'boolean') fail(file, `prop ${p.name || '?'} needs name, type and required`);
    if (!(api.tokens || []).length) fail(file, 'api.tokens must list the tokens read');
    for (const t of api.tokens || []) if (!/^--/.test(t)) fail(file, `token ${t} must be a CSS custom property name`);
    if (api.kind === 'card' && !(api.registration?.custom_cards && api.registration?.get_card_size)) fail(file, 'a card must set registration.custom_cards and registration.get_card_size');
    need(file, found, ['when-to-use', 'when-not-to-use', 'api', 'tokens', 'starter-code', 'states', 'accessibility']);
  }

  if (pattern) {
    checked++;
    need(file, found, ['purpose', 'when-to-use', 'when-not-to-use', 'structure', 'states-and-failure', 'components-used', 'wording', 'examples']);
    for (const p of pattern.components_used || []) {
      const target = `docs/source${p.replace(/\.html$/, '.html.md.erb')}`;
      if (!existsSync(target) && !existsSync(target.replace('.md.erb', '.erb'))) fail(file, `components_used path ${p} is not a page`);
    }
  }
}

const register = JSON.parse(readFileSync('docs/data/ha-terminology.json', 'utf8'));
for (const record of [...register.terms, ...register.native_values]) {
  if (!record.slots) continue;
  checked++;
  const REQUIRED = ['state_line', 'accessible_name'];
  const OPTIONAL = ['hint', 'error_banner'];
  for (const key of REQUIRED) {
    if (typeof record.slots[key] !== 'string' || !record.slots[key].trim()) fail(record.id, `slots.${key} is required`);
  }
  for (const [key, value] of Object.entries(record.slots)) {
    if (![...REQUIRED, ...OPTIONAL].includes(key)) fail(record.id, `slots.${key} is not a known slot`);
    if (typeof value !== 'string' || !value.trim()) fail(record.id, `slots.${key} must be non-empty text`);
    const unknown = [...String(value).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((n) => !['name', 'value', 'unit', 'since'].includes(n));
    if (unknown.length) fail(record.id, `slots.${key} uses unknown placeholder ${unknown.join(', ')}`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`Template checks passed (${checked} opted-in records).`);
