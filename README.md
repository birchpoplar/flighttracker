# Flight Tracker

Real-time flight tracking web app built with FastAPI and Leaflet. Displays live aircraft positions on an interactive map using the OpenSky Network API, with ATC radar mode, flight monitoring, and live ATC audio streaming.

![Python](https://img.shields.io/badge/python-3.12+-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

- **Live aircraft map** with auto-refreshing positions (10s polling)
- **Multiple map layers** including streets, terrain, satellite, and aviation charts (VFR/IFR)
- **ATC Radar mode** with classic green-on-black scope aesthetic and data labels
- **Flight monitoring** with altitude/speed history charts, phase detection (climb/descent/cruise/ground), and signal-lost tracking
- **Aircraft enrichment** via hexdb.io (registration, type, operator, route)
- **Focus mode** for tracking individual flights with full trajectory
- **Bounding box controls** with draw-on-map support
- **Live ATC audio** streaming from LiveATC.net with multi-feed mixer (mute/unmute, volume, per-stream controls)
- **OpenAIP overlay** for global airspace data (optional, free API key)

## Quick Start

```bash
# Clone and install
git clone git@github.com:birchpoplar/flighttracker.git
cd flighttracker
uv sync

# Configure (optional)
cp .env.example .env
# Edit .env with your API keys if desired

# Run
uv run uvicorn server.main:app --reload --port 8000
```

Then open http://localhost:8000

## Architecture

```
server/           FastAPI backend
  main.py         App setup, static file serving
  config.py       Pydantic settings from .env
  routers/        API route handlers
  services/       OpenSky, hexdb, airport lookup
static/           Vanilla JS frontend
  index.html      Single-page app
  css/style.css   Dark theme with ATC mode
  js/             ES modules (app, map, monitor, focus, atc, api, utils)
```

- **No database, no build step, no npm** -- just Python and vanilla JS
- Backend proxies all external API calls (OpenSky, hexdb)
- Frontend uses Leaflet for mapping, HTML5 Canvas for charts, HTML5 Audio for ATC streams

## API Keys (Optional)

| Key | Source | Purpose |
|-----|--------|---------|
| `OPENSKY_CLIENT_ID` / `SECRET` | [OpenSky Network](https://opensky-network.org) | Increases daily API credits from 400 to 4000 |
| `OPENAIP_API_KEY` | [OpenAIP](https://www.openaip.net) | Enables aviation airspace chart overlay |

## License

[MIT](LICENSE)
