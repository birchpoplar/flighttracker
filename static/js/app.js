import { fetchStates, fetchConfig, fetchOpenAIPTileUrl, fetchTrack, fetchEnrichment } from './api.js';
import {
    initMap, updateMarkers, fitBounds, getMapBounds, addOpenAIPLayer,
    setView, startDrawing, setBboxDrawnHandler, showFlightTrack,
    clearFlightTrack, setEnrichmentGetter
} from './map.js';
import {
    addToMonitor, removeFromMonitor, updateMonitoredFlights,
    setFocusHandler, setTrackToggleHandler, getMonitored, getMonitoredSet,
    getEnrichment
} from './monitor.js';
import { enterFocusMode, exitFocusMode, getFocused, updateFocusPosition } from './focus.js';
import { initATC, togglePanel as toggleATCPanel } from './atc.js';

// Enrichment cache shared across popup clicks (before adding to monitor)
const popupEnrichCache = new Map();

const state = {
    bbox: null,
    flights: new Map(),
    pollingHandle: null,
    lastUpdate: null,
};

async function init() {
    const config = await fetchConfig();
    state.bbox = config.default_bbox;

    initMap(
        [(state.bbox.lamin + state.bbox.lamax) / 2, (state.bbox.lomin + state.bbox.lomax) / 2],
        8,
    );
    fitBounds(state.bbox);

    // Aviation overlay (OpenAIP)
    if (config.has_openaip) {
        const tileUrl = await fetchOpenAIPTileUrl();
        if (tileUrl) addOpenAIPLayer(tileUrl);
    }

    populateBboxInputs();
    bindControls();

    // Enrichment getter for popup — checks monitor cache then popup cache
    setEnrichmentGetter((icao24) => {
        return getEnrichment(icao24) || popupEnrichCache.get(icao24) || null;
    });

    // Expose handlers for popup buttons
    window.__addToMonitor = (icao24) => {
        const f = state.flights.get(icao24);
        if (f) addToMonitor(icao24, f);
    };

    window.__showTrack = async (icao24) => {
        // Fetch both track and enrichment in parallel
        const f = state.flights.get(icao24);
        const promises = [
            fetchTrack(icao24).then(data => showFlightTrack(icao24, data.path)).catch(err => console.warn('Track fetch failed:', err)),
        ];

        if (!popupEnrichCache.has(icao24) && !getEnrichment(icao24)) {
            promises.push(
                fetchEnrichment(icao24, f?.callsign || '').then(data => {
                    if (data) popupEnrichCache.set(icao24, data);
                }).catch(() => {})
            );
        }

        await Promise.all(promises);
    };

    // Monitor handlers
    setFocusHandler((icao24) => {
        enterFocusMode(icao24, state.flights, state.bbox);
    });

    setTrackToggleHandler(async (icao24, show) => {
        if (show) {
            try {
                const data = await fetchTrack(icao24);
                showFlightTrack(icao24, data.path);
            } catch (err) {
                console.warn('Track fetch failed:', err);
            }
        } else {
            clearFlightTrack(icao24);
        }
    });

    // Draw bounding box handler
    setBboxDrawnHandler((bbox) => {
        state.bbox = bbox;
        populateBboxInputs();
        fitBounds(bbox);
        poll();
    });

    // ATC Audio
    initATC();
    document.getElementById('btn-atc-feeds').addEventListener('click', toggleATCPanel);

    // Start polling
    await poll();
    state.pollingHandle = setInterval(poll, 10000);
}

async function poll() {
    try {
        const data = await fetchStates(state.bbox);
        const flights = data.flights || [];

        state.flights.clear();
        for (const f of flights) {
            state.flights.set(f.icao24, f);
        }

        const monitoredSet = getMonitoredSet();
        updateMarkers(flights, monitoredSet);
        updateMonitoredFlights(flights);

        if (getFocused()) {
            updateFocusPosition(state.flights);
        }

        // Refresh tracks for monitored flights that have track shown
        for (const [icao24, data] of getMonitored()) {
            if (data.showTrack && !data.lost) {
                const now = Date.now();
                if (!data._lastTrackFetch || now - data._lastTrackFetch > 30000) {
                    data._lastTrackFetch = now;
                    fetchTrack(icao24).then(t => showFlightTrack(icao24, t.path)).catch(() => {});
                }
            }
        }

        state.lastUpdate = Date.now();
        document.getElementById('flight-count').textContent = `${flights.length} flights`;
    } catch (err) {
        console.error('Poll failed:', err);
        document.getElementById('flight-count').textContent = 'Error';
    }
}

// Timer display
setInterval(() => {
    const el = document.getElementById('update-timer');
    if (!state.lastUpdate) return;
    const secs = Math.floor((Date.now() - state.lastUpdate) / 1000);
    el.textContent = `${secs}s ago`;
}, 1000);

function populateBboxInputs() {
    document.getElementById('bbox-lamin').value = state.bbox.lamin;
    document.getElementById('bbox-lomin').value = state.bbox.lomin;
    document.getElementById('bbox-lamax').value = state.bbox.lamax;
    document.getElementById('bbox-lomax').value = state.bbox.lomax;
}

function readBboxInputs() {
    return {
        lamin: parseFloat(document.getElementById('bbox-lamin').value),
        lomin: parseFloat(document.getElementById('bbox-lomin').value),
        lamax: parseFloat(document.getElementById('bbox-lamax').value),
        lomax: parseFloat(document.getElementById('bbox-lomax').value),
    };
}

function bindControls() {
    document.getElementById('btn-apply-bbox').addEventListener('click', () => {
        const bbox = readBboxInputs();
        if (isNaN(bbox.lamin) || isNaN(bbox.lomin) || isNaN(bbox.lamax) || isNaN(bbox.lomax)) return;
        state.bbox = bbox;
        fitBounds(bbox);
        poll();
    });

    document.getElementById('btn-use-map-bounds').addEventListener('click', () => {
        state.bbox = getMapBounds();
        populateBboxInputs();
        poll();
    });

    document.getElementById('btn-draw-bbox').addEventListener('click', () => {
        startDrawing();
        document.getElementById('btn-draw-bbox').classList.add('drawing');
        setTimeout(() => document.getElementById('btn-draw-bbox').classList.remove('drawing'), 5000);
    });

    document.getElementById('btn-back-overview').addEventListener('click', () => {
        exitFocusMode(state.bbox);
    });

    // View mode buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            setView(btn.dataset.view);
        });
    });
}

document.addEventListener('DOMContentLoaded', init);
