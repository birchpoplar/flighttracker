import csv
from pathlib import Path

_airports: dict[str, dict] = {}
_loaded = False

DATA_PATH = Path(__file__).parent.parent.parent / "data" / "airports.csv"


def _load():
    global _loaded
    if _loaded:
        return
    if not DATA_PATH.exists():
        _loaded = True
        return

    with open(DATA_PATH, encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            icao = row.get("icao_code") or row.get("ident", "")
            iata = row.get("iata_code", "")
            if not icao and not iata:
                continue

            entry = {
                "icao": icao,
                "iata": iata,
                "name": row.get("name", ""),
                "municipality": row.get("municipality", ""),
                "country": row.get("iso_country", ""),
                "latitude": _float(row.get("latitude_deg")),
                "longitude": _float(row.get("longitude_deg")),
                "elevation_ft": _int(row.get("elevation_ft")),
                "type": row.get("type", ""),
            }
            if icao:
                _airports[icao.upper()] = entry
            if iata:
                _airports[iata.upper()] = entry
    _loaded = True


def _float(val):
    try:
        return float(val) if val else None
    except (ValueError, TypeError):
        return None


def _int(val):
    try:
        return int(float(val)) if val else None
    except (ValueError, TypeError):
        return None


def lookup(code: str) -> dict | None:
    _load()
    return _airports.get(code.upper().strip()) if code else None


def lookup_many(codes: list[str]) -> dict[str, dict]:
    _load()
    result = {}
    for code in codes:
        if code:
            entry = _airports.get(code.upper().strip())
            if entry:
                result[code.upper().strip()] = entry
    return result
