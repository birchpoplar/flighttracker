import time
from hashlib import md5

import httpx

from server.config import settings

BASE_URL = "https://opensky-network.org/api"
CACHE_TTL = 10  # seconds

STATE_FIELDS = [
    "icao24", "callsign", "origin_country", "time_position", "last_contact",
    "longitude", "latitude", "baro_altitude", "on_ground", "velocity",
    "true_track", "vertical_rate", "sensors", "geo_altitude", "squawk",
    "spi", "position_source", "category",
]

_cache: dict[str, tuple[float, object]] = {}


def _cache_key(endpoint: str, params: dict) -> str:
    raw = f"{endpoint}:{sorted(params.items())}"
    return md5(raw.encode()).hexdigest()


def _get_cached(key: str) -> object | None:
    if key in _cache:
        ts, data = _cache[key]
        if time.monotonic() - ts < CACHE_TTL:
            return data
        del _cache[key]
    return None


def _set_cached(key: str, data: object) -> None:
    _cache[key] = (time.monotonic(), data)


def _parse_states(raw: dict) -> list[dict]:
    states = raw.get("states") or []
    result = []
    for sv in states:
        if len(sv) < 17:
            continue
        flight = {}
        for i, field in enumerate(STATE_FIELDS):
            if i < len(sv):
                flight[field] = sv[i]
        if flight.get("callsign"):
            flight["callsign"] = flight["callsign"].strip()
        result.append(flight)
    return result


def _parse_track(raw: dict) -> dict:
    waypoints = []
    for wp in raw.get("path") or []:
        if len(wp) < 6:
            continue
        waypoints.append({
            "time": wp[0],
            "latitude": wp[1],
            "longitude": wp[2],
            "baro_altitude": wp[3],
            "true_track": wp[4],
            "on_ground": wp[5],
        })
    return {
        "icao24": raw.get("icao24"),
        "callsign": (raw.get("callsign") or "").strip(),
        "start_time": raw.get("startTime"),
        "end_time": raw.get("endTime"),
        "path": waypoints,
    }


async def get_states(
    client: httpx.AsyncClient,
    lamin: float,
    lomin: float,
    lamax: float,
    lomax: float,
) -> list[dict]:
    params = {
        "lamin": lamin,
        "lomin": lomin,
        "lamax": lamax,
        "lomax": lomax,
    }
    key = _cache_key("states", params)
    cached = _get_cached(key)
    if cached is not None:
        return cached

    resp = await client.get(f"{BASE_URL}/states/all", params=params, timeout=15.0)
    resp.raise_for_status()
    data = _parse_states(resp.json())
    _set_cached(key, data)
    return data


async def get_track(client: httpx.AsyncClient, icao24: str) -> dict:
    params = {"icao24": icao24.lower(), "time": 0}
    key = _cache_key("track", params)
    cached = _get_cached(key)
    if cached is not None:
        return cached

    resp = await client.get(f"{BASE_URL}/tracks/all", params=params, timeout=15.0)
    resp.raise_for_status()
    data = _parse_track(resp.json())
    _set_cached(key, data)
    return data
