import { fetchTrack } from './api.js';
import { showTrajectory, clearTrajectory, centerOn, fitBounds } from './map.js';

let focusedIcao = null;
let trackInterval = null;

export function getFocused() {
    return focusedIcao;
}

export async function enterFocusMode(icao24, currentFlights, bbox) {
    focusedIcao = icao24;

    document.getElementById('bbox-controls').hidden = true;
    document.getElementById('btn-back-overview').hidden = false;

    // Center on flight
    const flight = currentFlights.get(icao24);
    if (flight && flight.latitude != null) {
        centerOn(flight.latitude, flight.longitude, 9);
    }

    // Fetch and show trajectory
    await refreshTrack();

    // Refresh track every 30 seconds
    trackInterval = setInterval(refreshTrack, 30000);
}

export function exitFocusMode(bbox) {
    focusedIcao = null;

    document.getElementById('bbox-controls').hidden = false;
    document.getElementById('btn-back-overview').hidden = true;

    clearTrajectory();

    if (trackInterval) {
        clearInterval(trackInterval);
        trackInterval = null;
    }

    if (bbox) fitBounds(bbox);
}

async function refreshTrack() {
    if (!focusedIcao) return;
    try {
        const data = await fetchTrack(focusedIcao);
        showTrajectory(data.path);
    } catch (err) {
        console.warn('Track fetch failed:', err);
    }
}

export function updateFocusPosition(flights) {
    if (!focusedIcao) return;
    const f = flights.get(focusedIcao);
    if (f && f.latitude != null) {
        centerOn(f.latitude, f.longitude);
    }
}
