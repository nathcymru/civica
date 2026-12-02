// Checks the guidance export and the MCP server answer real requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { loadPages } from '../scripts/guidance-export.mjs';
import { handle } from '../scripts/mcp-core.mjs';
import { createServer } from '../scripts/guidance-mcp-http.mjs';

test('every example helper call is resolved to text', () => {
  const { pages } = loadPages();
  const clear = pages.find((p) => p.path === '/content/writing-guidelines/clear-language.html');
  assert.ok(clear, 'writing guideline page is exported');
  assert.ok(clear.examples.length > 0);
  assert.ok(!/<%/.test(clear.body), 'no ERB left in the body');
  assert.ok(clear.body.includes('> Example'));
});

test('MCP server lists tools and returns a page', async () => {
  const child = spawn('node', ['scripts/guidance-mcp.mjs'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const lines = [];
  let waiting = null;
  let buffer = '';
  child.stdout.on('data', (d) => {
    buffer += d;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      lines.push(JSON.parse(buffer.slice(0, i)));
      buffer = buffer.slice(i + 1);
      if (waiting) waiting();
    }
  });
  const call = (msg) => new Promise((resolve) => {
    waiting = () => { waiting = null; resolve(lines.shift()); };
    child.stdin.write(JSON.stringify(msg) + '\n');
  });
  const init = await call({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  assert.equal(init.result.serverInfo.name, 'civica-design-system');
  const list = await call({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.deepEqual(list.result.tools.map((t) => t.name).sort(),
    ['check_readiness', 'get_colours', 'get_component', 'get_design_contract', 'get_example', 'get_page', 'get_tokens', 'list_components', 'list_pages', 'lookup_term', 'route_task', 'search_guidance']);
  const page = await call({ jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'get_page', arguments: { path: '/styles/illustration-principles.html' } } });
  assert.match(page.result.content[0].text, /Six principles/);
  const term = await call({ jsonrpc: '2.0', id: 4, method: 'tools/call',
    params: { name: 'lookup_term', arguments: { term: 'Action' } } });
  assert.match(term.result.content[0].text, /household_wording/);
  child.kill();
});

test('component, colour, token, contract and routing tools answer', () => {
  const call = (name, args) => {
    const r = handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
    assert.ok(!r.result.isError, `${name}: ${r.result.content[0].text}`);
    return JSON.parse(r.result.content[0].text);
  };
  const tile = call('get_component', { query: 'hui-tile-card' });
  assert.equal(tile.matches[0].route, '/components/tile-card.html');
  assert.ok(tile.page && tile.page.body.includes('Purpose'));
  assert.equal(call('get_component', { query: 'Tile card' }).page.path, '/components/tile-card.html');
  assert.ok(call('list_components', { letter: 't' }).length > 0);
  assert.equal(call('get_colours', {}).palettes.length, 7);
  const dark = call('get_colours', { palette: 'blue', mode: 'dark' }).colours;
  assert.ok(Object.values(dark).every((v) => /^(#|rgb|hsl)/i.test(v)));
  assert.ok(Object.keys(call('get_tokens', { filter: 'focus' }).tokens).length > 0);
  assert.ok(call('get_design_contract', {}).sections.includes('tokens'));
  assert.ok(call('get_design_contract', { section: 'tokens' }).paletteCount);
  assert.ok(call('route_task', { task: 'custom card' })[0].read_in_order.length > 0);
});

test('unknown component, palette and section return a tool error, not a crash', () => {
  for (const [name, args] of [['get_component', { query: 'zzz-not-real' }], ['get_colours', { palette: 'zzz' }], ['get_design_contract', { section: 'zzz' }]]) {
    const r = handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });
    assert.equal(r.result.isError, true, name);
  }
});

test('HTTP transport answers initialize, tools/list and a call, and rejects other paths and methods', async () => {
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (body) => fetch(`${base}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  try {
    const init = await (await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })).json();
    assert.equal(init.result.serverInfo.name, 'civica-design-system');
    const list = await (await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).json();
    assert.equal(list.result.tools.length, 12);
    const call = await (await post({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_colours', arguments: {} } })).json();
    assert.match(call.result.content[0].text, /blue/);
    assert.equal((await post({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);
    assert.equal((await fetch(`${base}/mcp`)).status, 405);
    assert.equal((await fetch(`${base}/other`)).status, 404);
    assert.equal((await fetch(`${base}/health`)).status, 200);
    assert.equal((await fetch(`${base}/mcp`, { method: 'POST', body: '{' })).status, 400);
  } finally { server.close(); }
});
