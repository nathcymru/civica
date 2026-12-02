// Civica design system MCP: data loading, tools and the JSON-RPC handler.
// Shared by the stdio server (guidance-mcp.mjs) and the HTTP server
// (guidance-mcp-http.mjs), so both transports expose exactly the same tools.
//
// Why hand-written JSON-RPC: the protocol surface needed is a handful of
// methods, and a dependency would add to the licence inventory this repository
// audits. Why read from the repository on start: the source files are the single
// owner of the content, so there is no generated copy to drift.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPages, gapReport } from './guidance-export.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

const { pages, examples } = loadPages();
const register = readJson('docs/data/ha-terminology.json');
const inventory = readJson('docs/data/component-inventory.json');
const palettes = readJson('design-system/palettes.json');
const themes = readJson('design-system/themes.json').themes;
const contract = readJson('docs/source/design-contract.json');
const byPath = new Map(pages.map((p) => [p.path, p]));
const summary = (p) => ({ path: p.path, title: p.title, section: p.section, group: p.group, description: p.description });
const norm = (s) => String(s || '').trim().toLowerCase();

// The task routing table is read from the repository's CLAUDE.md so the
// server never carries a second copy that could drift.
function loadRouting() {
  const text = fs.readFileSync(path.join(root, 'CLAUDE.md'), 'utf8');
  return text.split('\n').filter((l) => /^\|/.test(l)).slice(2).map((l) => {
    const cells = l.split('|').slice(1, -1).map((c) => c.trim());
    return { task: cells[0], read_in_order: [...cells[1].matchAll(/`([^`]+)`/g)].map((m) => m[1]), notes: cells[1] };
  }).filter((r) => r.task && r.task !== 'Task');
}
const routing = loadRouting();

function findPage(input) {
  let p = String(input || '').trim().replace(/^https?:\/\/[^/]+(\/civica)?/, '');
  if (!p.startsWith('/')) p = '/' + p;
  p = p.replace(/#.*$/, '');
  if (byPath.has(p)) return byPath.get(p);
  if (byPath.has(p + '.html')) return byPath.get(p + '.html');
  if (byPath.has(p.replace(/\/$/, '') + '/index.html')) return byPath.get(p.replace(/\/$/, '') + '/index.html');
  return null;
}

function score(page, terms) {
  const hay = { title: norm(page.title), desc: norm(page.description), body: page.body.toLowerCase() };
  let s = 0;
  for (const t of terms) {
    if (hay.title.includes(t)) s += 10;
    if (hay.desc.includes(t)) s += 4;
    s += Math.min(hay.body.split(t).length - 1, 10);
  }
  return s;
}

// Component lookup: every parent, child and grandchild in the inventory, plus
// the element tags each component page declares in its front matter.
const componentEntries = [];
for (const parent of inventory.parents) {
  const page = byPath.get(parent.route) || null;
  const add = (name, extra) => componentEntries.push({
    name, parent: parent.parent, route: parent.route, published: Boolean(page), ...extra });
  add(parent.parent, { kind: 'parent', origins: parent.origins });
  for (const child of parent.children || []) {
    add(child.name, { kind: 'child', origin: child.origin, anchor: child.anchor });
    for (const g of child.grandchildren || []) add(g.name, { kind: 'grandchild', origin: g.origin, anchor: g.anchor, within: child.name });
  }
}
const tagOwners = new Map();
for (const p of pages.filter((x) => x.section === 'components' && x.component)) {
  for (const t of [...(p.component.tags || []), p.component.native?.tag].filter(Boolean)) {
    if (!tagOwners.has(norm(t))) tagOwners.set(norm(t), p.path);
  }
}

function resolveComponent(query) {
  const q = norm(query);
  const exact = componentEntries.filter((e) => norm(e.name) === q || norm(e.name).replace(/[<>]/g, '') === q);
  const tagPath = tagOwners.get(q);
  const hits = [...exact];
  if (tagPath) for (const e of componentEntries.filter((x) => x.route === tagPath && x.kind === 'parent')) if (!hits.includes(e)) hits.push(e);
  if (!hits.length) for (const e of componentEntries) if (norm(e.name).includes(q) && hits.length < 10) hits.push(e);
  return hits;
}

function modeColours(themeName, mode) {
  const theme = themes[themeName];
  if (!theme) throw new Error(`No theme "${themeName}". Palettes: ${palettes.palettes.map((p) => p.id).join(', ')}.`);
  const merged = { ...theme, ...(theme.modes?.[mode] || {}) };
  delete merged.modes;
  return merged;
}
const themeNameFor = (id) => `Civica ${palettes.palettes.find((p) => p.id === norm(id))?.name || id}`;

const tools = [
  {
    name: 'route_task',
    description: 'Start here. Given a task (for example "build a custom card" or "write interface text"), returns the files to read, in order. Call with no task to list all routes.',
    inputSchema: { type: 'object', properties: { task: { type: 'string' } } },
    run: ({ task }) => {
      if (!task) return routing;
      const terms = norm(task).split(/\s+/).filter((t) => t.length > 2);
      return routing.map((r) => ({ r, s: terms.filter((t) => norm(r.task).includes(t)).length }))
        .filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => x.r);
    },
  },
  {
    name: 'list_pages',
    description: 'List Civica guidance pages. Filter by section (for example "styles", "content", "components", "patterns") and group (for example "Illustration" or "Writing guidelines").',
    inputSchema: { type: 'object', properties: { section: { type: 'string' }, group: { type: 'string' } } },
    run: ({ section, group }) => pages
      .filter((p) => (!section || p.section === section) && (!group || norm(p.group) === norm(group))).map(summary),
  },
  {
    name: 'get_page',
    description: 'Get one guidance page by path (for example "/content/writing-guidelines/clear-language.html"): front matter, AI instructions, related pages, and the full body with examples written out as text.',
    inputSchema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] },
    run: ({ path: input }) => {
      const p = findPage(input);
      if (!p) throw new Error(`No page at ${input}. Use list_pages or search_guidance.`);
      return p;
    },
  },
  {
    name: 'search_guidance',
    description: 'Search all guidance pages for words or a phrase. Returns the best matches with their path and title.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'integer' } }, required: ['query'] },
    run: ({ query, limit = 8 }) => {
      const terms = norm(query).split(/\s+/).filter(Boolean);
      return pages.map((p) => ({ p, s: score(p, terms) })).filter((x) => x.s > 0)
        .sort((a, b) => b.s - a.s).slice(0, Math.min(Number(limit) || 8, 50)).map((x) => summary(x.p));
    },
  },
  {
    name: 'list_components',
    description: 'List every Civica component (parents) from the locked inventory, A to Z, with origin and whether a page is published. Optionally filter by letter or origin ("Civica", "Home Assistant", "HTML5", "Lovelace").',
    inputSchema: { type: 'object', properties: { letter: { type: 'string' }, origin: { type: 'string' } } },
    run: ({ letter, origin }) => inventory.parents
      .filter((p) => (!letter || p.letter.toLowerCase() === norm(letter)) && (!origin || p.origins.some((o) => norm(o) === norm(origin))))
      .map((p) => ({ name: p.parent, route: p.route, origins: p.origins, published: byPath.has(p.route) })),
  },
  {
    name: 'get_component',
    description: 'Resolve a component by name or element tag (for example "Tile card", "hui-tile-card", "ha-control-circular-slider") to its owning page and anchor, and return that page: purpose, anatomy, variants, usage, limits, examples and any native override record.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
    run: ({ query }) => {
      const matches = resolveComponent(query);
      if (!matches.length) throw new Error(`No component matches "${query}". Use list_components.`);
      const first = matches[0];
      return { matches, page: byPath.get(first.route) || null };
    },
  },
  {
    name: 'get_colours',
    description: 'Civica colour palettes. With no arguments, lists the seven palettes with their primary colour. With a palette id (for example "blue") and optional mode ("light" or "dark"), returns every resolved theme colour value for that palette.',
    inputSchema: { type: 'object', properties: { palette: { type: 'string' }, mode: { type: 'string', enum: ['light', 'dark'] } } },
    run: ({ palette, mode = 'light' }) => {
      if (!palette) return { default: palettes.defaultPalette, selection: palettes.selection, palettes: palettes.palettes.map((p) => ({ id: p.id, name: p.name, primary: p.primary })) };
      const values = modeColours(themeNameFor(palette), mode);
      return { palette, mode, colours: Object.fromEntries(Object.entries(values).filter(([, v]) => typeof v === 'string' && /^(#|rgb|hsl)/i.test(v.trim()))) };
    },
  },
  {
    name: 'get_tokens',
    description: 'Theme tokens: the --civica-* keys and native Home Assistant keys with resolved values. Filter by name fragment (for example "focus" or "font-size"), palette (default "blue") and mode ("light" or "dark").',
    inputSchema: { type: 'object', properties: { filter: { type: 'string' }, palette: { type: 'string' }, mode: { type: 'string', enum: ['light', 'dark'] } } },
    run: ({ filter, palette = palettes.defaultPalette, mode = 'light' }) => {
      const values = modeColours(themeNameFor(palette), mode);
      const f = norm(filter);
      return { palette, mode, tokens: Object.fromEntries(Object.entries(values).filter(([k]) => !f || k.toLowerCase().includes(f))) };
    },
  },
  {
    name: 'get_design_contract',
    description: 'The design contract, which outranks page text. With no section, lists section names. Sections include tokens, settings, adapters, components, content, accessibility, preserve, outsideScope and visualHierarchy.',
    inputSchema: { type: 'object', properties: { section: { type: 'string' } } },
    run: ({ section }) => {
      if (!section) return { name: contract.name, reviewedOn: contract.reviewedOn, sections: Object.keys(contract) };
      if (!(section in contract)) throw new Error(`No section "${section}". Sections: ${Object.keys(contract).join(', ')}.`);
      return contract[section];
    },
  },
  {
    name: 'get_example',
    description: 'Get one example by id: title, description, visible text and the source HTML.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
    run: ({ id }) => {
      const e = examples[id];
      if (!e) throw new Error(`No example "${id}".`);
      return e;
    },
  },
  {
    name: 'lookup_term',
    description: 'Look up a Home Assistant term in the Technical A to Z register: the exact native name, household wording, first-use explanation and what not to confuse it with. Matches names and aliases.',
    inputSchema: { type: 'object', properties: { term: { type: 'string' } }, required: ['term'] },
    run: ({ term }) => {
      const q = norm(term);
      return register.terms.filter((t) => norm(t.native_name) === q || (t.aliases || []).some((a) => norm(a) === q) || norm(t.native_name).includes(q))
        .slice(0, 10).map(({ id, source_ids, reviewed_on, ...rest }) => rest);
    },
  },
  {
    name: 'check_readiness',
    description: 'List the gaps that stop pages being fully readable from their source (missing front matter, generated content). Optionally limit to one section.',
    inputSchema: { type: 'object', properties: { section: { type: 'string' } } },
    run: ({ section }) => gapReport(pages.filter((p) => !section || p.section === section)).map(([p, gap]) => ({ path: p, gap })),
  },
];

export const serverInfo = { name: 'civica-design-system', version: '2.0.0' };
const instructions = 'Civica design system for Home Assistant: components, styles, colour, tokens, writing guidance and the lexicon. Start with route_task, then get_component, get_page, get_colours, get_tokens or lookup_term. Follow each page\'s ai_instructions. The design contract outranks page text.';

// Returns a JSON-RPC response object, or null for a notification.
export function handle(req) {
  const { id, method, params } = req || {};
  if (id === undefined || id === null) return null;
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const err = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  if (method === 'initialize') {
    return ok({ protocolVersion: params?.protocolVersion || '2025-03-26', capabilities: { tools: {} }, serverInfo, instructions });
  }
  if (method === 'ping') return ok({});
  if (method === 'tools/list') {
    return ok({ tools: tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema, annotations: { readOnlyHint: true, openWorldHint: false } })) });
  }
  if (method === 'tools/call') {
    const tool = tools.find((t) => t.name === params?.name);
    if (!tool) return err(-32602, `Unknown tool ${params?.name}`);
    try {
      return ok({ content: [{ type: 'text', text: JSON.stringify(tool.run(params.arguments || {}), null, 2) }] });
    } catch (e) {
      return ok({ isError: true, content: [{ type: 'text', text: e.message }] });
    }
  }
  return err(-32601, `Method not found: ${method}`);
}
