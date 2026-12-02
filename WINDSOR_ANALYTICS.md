# Windsor.ai analytics integration

AINA Évidence reads Instagram, TikTok and YouTube analytics through
[Windsor.ai](https://windsor.ai/)'s MCP server, via a same-origin backend proxy
so the API key never reaches the browser.

## How it works

- `serve.py` (Base44 environment config) serves the static app **and** exposes
  same-origin `/api/windsor/*` routes that call Windsor's Streamable-HTTP MCP
  endpoint (`https://mcp.windsor.ai/`) with `Authorization: Bearer <key>`.
- `analytics.html` + `js/analytics.js` (in the repo) is a standalone page that
  calls those routes. Open it at `/analytics.html`.
- The `WINDOR_API_KEY` secret is delivered by the platform to
  `/run/base44/app.env` and read by the server only.

## Endpoints

| Route | Windsor tool |
| --- | --- |
| `GET /api/windsor/connectors` | `get_connectors` — lists connected sources (verifies auth + data access) |
| `GET /api/windsor/data?connector=&fields=&date_from=&date_to=` | `get_data` — runs a query |
| `POST /api/windsor/rpc` body `{name, arguments}` | any `tools/call` (generic) |

## Setup

1. Get a Windsor.ai API key from <https://onboard.windsor.ai/> (free plan works;
   no paid subscription required). Connect at least one of Instagram, TikTok or
   YouTube as a data source in the Windsor dashboard.
2. Add the key as the `WINDOR_API_KEY` secret in the Base44 dashboard.
3. Open `/analytics.html` — the status line confirms the connection and the
   "Подключённые источники" table shows which of Instagram/TikTok/YouTube are
   live.

## Verification

The connection is verified with real data once the key is present: the
connectors call returns your actually-connected accounts. Metric queries use
Windsor field IDs per connector (discoverable via the `get_options`/`get_fields`
tools through the generic `/api/windsor/rpc` route).
