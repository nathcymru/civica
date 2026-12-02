# Civica design system MCP server

Read-only MCP server over the repository. Twelve tools: `route_task`, `list_pages`, `get_page`, `search_guidance`, `list_components`, `get_component`, `get_colours`, `get_tokens`, `get_design_contract`, `get_example`, `lookup_term`, `check_readiness`.

## Files

- `scripts/mcp-core.mjs`: data loading, tool definitions, JSON-RPC handler (shared by both transports).
- `scripts/guidance-mcp.mjs`: stdio transport. Local use (Claude Code, Claude Desktop, Codex CLI).
- `scripts/guidance-mcp-http.mjs`: streamable HTTP transport, `POST /mcp`, `GET /health`. Stateless, no accounts, no stored data.
- `Dockerfile.mcp`: self-hosted image of the HTTP server.

## Run

    cd civica
    npm ci
    node scripts/guidance-mcp.mjs            # stdio
    PORT=8080 node scripts/guidance-mcp-http.mjs   # HTTP

    docker build -f Dockerfile.mcp -t civica-mcp .
    docker run --rm -p 8080:8080 civica-mcp

Serve the HTTP endpoint over HTTPS (reverse proxy) before adding it to claude.ai or ChatGPT.

## Maintenance

The routing table comes from the root `CLAUDE.md`. Components come from `docs/data/component-inventory.json` and each component page's `component.tags` front matter. Colours and tokens come from `design-system/palettes.json` and `design-system/themes.json`. Rebuild the image after content changes; there is no generated copy to refresh.
