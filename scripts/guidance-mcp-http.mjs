#!/usr/bin/env node
// Civica design system MCP server, streamable HTTP transport (remote use).
//
// Stateless and read-only: every POST to /mcp is one JSON-RPC message answered
// with one JSON response, which the MCP streamable HTTP transport allows. There
// are no sessions, accounts or stored data. The content is public guidance.
//
// Run:  PORT=8080 node scripts/guidance-mcp-http.mjs
// Put it behind HTTPS (a reverse proxy) before adding it to claude.ai or ChatGPT.
import http from 'node:http';
import { handle } from './mcp-core.mjs';

const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '0.0.0.0';
const MAX_BODY = 1_000_000;

const json = (res, status, body, extra = {}) => {
  res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
};

export function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    // Browser clients need CORS; the server is read-only and holds no credentials.
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-session-id',
    };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
    if (url.pathname === '/health') return json(res, 200, { status: 'ok' }, cors);
    if (url.pathname !== '/mcp') return json(res, 404, { error: 'Not found. The MCP endpoint is /mcp.' }, cors);
    if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' }, { ...cors, allow: 'POST, OPTIONS' });
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { json(res, 413, { error: 'Request too large.' }, cors); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (res.writableEnded) return;
      let msg;
      try { msg = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch {
        return json(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, cors);
      }
      const batch = Array.isArray(msg) ? msg : [msg];
      const out = batch.map((m) => handle(m)).filter(Boolean);
      if (!out.length) { res.writeHead(202, cors); return res.end(); }
      json(res, 200, Array.isArray(msg) ? out : out[0], cors);
    });
  });
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  createServer().listen(port, host, () => console.log(`Civica MCP listening on http://${host}:${port}/mcp`));
}
