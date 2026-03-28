# Flight Tracker

## Quick start
```
uv sync && uv run uvicorn server.main:app --reload --port 8000
```
Then open http://localhost:8000

## Architecture
- FastAPI backend in `server/` proxies OpenSky Network API and serves static files
- Vanilla JS frontend in `static/` uses Leaflet for mapping
- No database, no build step, no npm

## Key conventions
- Backend API routes prefixed `/api/`
- Frontend JS uses ES modules (import/export)
- All OpenSky API calls go through the backend proxy (never direct from browser)

## OpenSky API
- Docs: https://openskynetwork.github.io/opensky-api/rest.html
- State vector array indices: 0=icao24, 1=callsign, 2=origin_country, 3=time_position,
  4=last_contact, 5=longitude, 6=latitude, 7=baro_altitude, 8=on_ground,
  9=velocity, 10=true_track, 11=vertical_rate, 12=sensors, 13=geo_altitude,
  14=squawk, 15=spi, 16=position_source, 17=category

## Map tile providers
- OpenStreetMap, OpenTopoMap, Esri World Imagery, Esri World Topo
- OpenAIP aviation overlay (requires free API key in .env)
