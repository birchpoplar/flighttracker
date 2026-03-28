export async function fetchStates(bbox) {
    const params = new URLSearchParams({
        lamin: bbox.lamin,
        lomin: bbox.lomin,
        lamax: bbox.lamax,
        lomax: bbox.lomax,
    });
    const resp = await fetch(`/api/states?${params}`);
    if (!resp.ok) throw new Error(`States API: ${resp.status}`);
    return resp.json();
}

export async function fetchTrack(icao24) {
    const resp = await fetch(`/api/track/${encodeURIComponent(icao24)}`);
    if (!resp.ok) throw new Error(`Track API: ${resp.status}`);
    return resp.json();
}

export async function fetchEnrichment(icao24, callsign) {
    const params = new URLSearchParams({ callsign: callsign || '' });
    const resp = await fetch(`/api/enrich/${encodeURIComponent(icao24)}?${params}`);
    if (!resp.ok) return null;
    return resp.json();
}

export async function fetchConfig() {
    const resp = await fetch('/api/config');
    if (!resp.ok) throw new Error(`Config API: ${resp.status}`);
    return resp.json();
}

export async function fetchOpenAIPTileUrl() {
    const resp = await fetch('/api/openaip-tile-url');
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.url;
}
