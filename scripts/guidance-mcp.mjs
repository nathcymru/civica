#!/usr/bin/env node
// Civica design system MCP server, stdio transport (local use).
// Run:  node scripts/guidance-mcp.mjs
// The tools are defined in mcp-core.mjs and shared with the HTTP server.
import readline from 'node:readline';
import { handle } from './mcp-core.mjs';

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');

readline.createInterface({ input: process.stdin }).on('line', (line) => {
  if (!line.trim()) return;
  let req;
  try { req = JSON.parse(line); } catch { return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
  const res = handle(req);
  if (res) send(res);
});
