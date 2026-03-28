import time

import httpx

BASE_URL = "https://hexdb.io/api/v1"
CACHE_TTL = 300  # 5 minutes — aircraft/route data doesn't change often

_cache: dict[str, tuple[float, dict | None]] = {}


def _get_cached(key: str) -> tuple[bool, dict | None]:
    if key in _cache:
        ts, data = _cache[key]
        if time.monotonic() - ts < CACHE_TTL:
            return True, data
        del _cache[key]
    return False, None


def _set_cached(key: str, data: dict | None) -> None:
    _cache[key] = (time.monotonic(), data)


async def lookup_aircraft(client: httpx.AsyncClient, icao24: str) -> dict | None:
    key = f"aircraft:{icao24.lower()}"
    hit, cached = _get_cached(key)
    if hit:
        return cached

    try:
        resp = await client.get(
            f"{BASE_URL}/aircraft/{icao24.upper()}",
            timeout=10.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            result = {
                "icao24": icao24.lower(),
                "registration": data.get("Registration", ""),
                "type_code": data.get("ICAOTypeCode", ""),
                "type": data.get("Type", ""),
                "manufacturer": data.get("Manufacturer", ""),
                "registered_owner": data.get("RegisteredOwners", ""),
                "operator_flag": data.get("OperatorFlagCode", ""),
            }
            _set_cached(key, result)
            return result
        _set_cached(key, None)
        return None
    except Exception:
        return None


async def lookup_route(client: httpx.AsyncClient, callsign: str) -> dict | None:
    if not callsign or not callsign.strip():
        return None

    callsign = callsign.strip().upper()
    key = f"route:{callsign}"
    hit, cached = _get_cached(key)
    if hit:
        return cached

    try:
        resp = await client.get(
            f"{BASE_URL}/route/icao/{callsign}",
            timeout=10.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            route_str = data.get("route", "")
            if not route_str:
                _set_cached(key, None)
                return None

            # Route format is typically "KJFK-KBOS" or "KJFK KBOS"
            parts = route_str.replace("-", " ").split()
            result = {
                "callsign": callsign,
                "route": route_str,
                "origin": parts[0] if len(parts) >= 1 else "",
                "destination": parts[-1] if len(parts) >= 2 else "",
            }
            _set_cached(key, result)
            return result
        _set_cached(key, None)
        return None
    except Exception:
        return None


async def enrich_flight(
    client: httpx.AsyncClient, icao24: str, callsign: str | None
) -> dict:
    """Fetch aircraft info and route in parallel, return combined enrichment."""
    import asyncio

    aircraft_task = asyncio.create_task(lookup_aircraft(client, icao24))
    route_task = asyncio.create_task(lookup_route(client, callsign or ""))

    aircraft, route = await asyncio.gather(aircraft_task, route_task)

    return {
        "aircraft": aircraft,
        "route": route,
    }
