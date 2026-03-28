from fastapi import APIRouter, HTTPException, Query, Request

from server.config import settings
from server.services import airports
from server.services.hexdb import enrich_flight
from server.services.opensky import get_states, get_track

router = APIRouter(prefix="/api")


@router.get("/states")
async def states(
    request: Request,
    lamin: float = Query(..., ge=-90, le=90),
    lomin: float = Query(..., ge=-180, le=180),
    lamax: float = Query(..., ge=-90, le=90),
    lomax: float = Query(..., ge=-180, le=180),
):
    try:
        data = await get_states(request.app.state.http_client, lamin, lomin, lamax, lomax)
        return {"flights": data, "count": len(data)}
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"OpenSky API error: {exc}")


@router.get("/track/{icao24}")
async def track(request: Request, icao24: str):
    try:
        data = await get_track(request.app.state.http_client, icao24)
        return data
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"OpenSky API error: {exc}")


@router.get("/enrich/{icao24}")
async def enrich(request: Request, icao24: str, callsign: str = ""):
    """Enrich a flight with aircraft info and route from hexdb.io + airport names."""
    data = await enrich_flight(request.app.state.http_client, icao24, callsign)

    # Resolve airport names for origin/destination
    if data.get("route"):
        route = data["route"]
        codes = [route.get("origin", ""), route.get("destination", "")]
        airport_info = airports.lookup_many([c for c in codes if c])

        if route.get("origin") and route["origin"] in airport_info:
            ap = airport_info[route["origin"]]
            route["origin_name"] = ap["name"]
            route["origin_municipality"] = ap["municipality"]
            route["origin_iata"] = ap["iata"]
        if route.get("destination") and route["destination"] in airport_info:
            ap = airport_info[route["destination"]]
            route["destination_name"] = ap["name"]
            route["destination_municipality"] = ap["municipality"]
            route["destination_iata"] = ap["iata"]

    return data


@router.get("/airport/{code}")
async def airport(code: str):
    """Lookup an airport by ICAO or IATA code."""
    result = airports.lookup(code)
    if not result:
        raise HTTPException(status_code=404, detail=f"Airport {code} not found")
    return result


@router.get("/config")
async def config():
    return {
        "default_bbox": {
            "lamin": settings.default_lamin,
            "lomin": settings.default_lomin,
            "lamax": settings.default_lamax,
            "lomax": settings.default_lomax,
        },
        "has_openaip": bool(settings.openaip_api_key),
    }


@router.get("/openaip-tile-url")
async def openaip_tile_url():
    if not settings.openaip_api_key:
        raise HTTPException(status_code=404, detail="OpenAIP not configured")
    return {
        "url": f"https://api.tiles.openaip.net/api/data/openaip/{{z}}/{{x}}/{{y}}.png?apiKey={settings.openaip_api_key}"
    }
