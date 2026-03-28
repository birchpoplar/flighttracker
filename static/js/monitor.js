import {
    formatAltitude, formatSpeed, formatHeading, formatVerticalRate,
    formatSquawk, isEmergencySquawk
} from './utils.js';
import { fetchEnrichment } from './api.js';

const monitored = new Map();
// History: icao24 -> { altitudes: [], speeds: [], timestamps: [] }
const history = new Map();
// Enrichment cache: icao24 -> { aircraft, route }
const enrichments = new Map();

const MAX_HISTORY = 60; // ~10 minutes at 10s intervals

let onFocus = null;
let onTrackToggle = null;

export function setFocusHandler(handler) {
    onFocus = handler;
}

export function setTrackToggleHandler(handler) {
    onTrackToggle = handler;
}

export async function addToMonitor(icao24, flightData) {
    if (monitored.has(icao24)) return;
    monitored.set(icao24, { ...flightData, lost: false, showTrack: false });
    if (!history.has(icao24)) {
        history.set(icao24, { altitudes: [], speeds: [], timestamps: [] });
    }
    pushHistory(icao24, flightData);

    // Fetch enrichment data in background
    if (!enrichments.has(icao24)) {
        fetchEnrichment(icao24, flightData.callsign).then(data => {
            if (data) {
                enrichments.set(icao24, data);
                renderList(); // Re-render with new data
            }
        }).catch(() => {});
    }

    renderList();
}

export function removeFromMonitor(icao24) {
    monitored.delete(icao24);
    history.delete(icao24);
    enrichments.delete(icao24);
    renderList();
}

export function isMonitored(icao24) {
    return monitored.has(icao24);
}

export function getMonitored() {
    return monitored;
}

export function getMonitoredSet() {
    return new Set(monitored.keys());
}

export function getEnrichment(icao24) {
    return enrichments.get(icao24) || null;
}

export function toggleTrack(icao24) {
    const data = monitored.get(icao24);
    if (!data) return;
    data.showTrack = !data.showTrack;
    monitored.set(icao24, data);
    if (onTrackToggle) onTrackToggle(icao24, data.showTrack);
    renderList();
}

export function updateMonitoredFlights(allFlights) {
    const flightMap = new Map(allFlights.map(f => [f.icao24, f]));

    for (const [icao24, data] of monitored) {
        const updated = flightMap.get(icao24);
        if (updated) {
            const showTrack = data.showTrack;
            monitored.set(icao24, { ...updated, lost: false, showTrack });
            pushHistory(icao24, updated);
        } else {
            data.lost = true;
            monitored.set(icao24, data);
        }
    }
    renderList();
    updateCount();
}

function pushHistory(icao24, f) {
    let h = history.get(icao24);
    if (!h) {
        h = { altitudes: [], speeds: [], timestamps: [] };
        history.set(icao24, h);
    }
    const now = Date.now();
    if (h.timestamps.length > 0 && now - h.timestamps[h.timestamps.length - 1] < 5000) return;

    h.altitudes.push(f.baro_altitude != null ? f.baro_altitude * 3.28084 : null);
    h.speeds.push(f.velocity != null ? f.velocity * 1.94384 : null);
    h.timestamps.push(now);

    if (h.altitudes.length > MAX_HISTORY) {
        h.altitudes.shift();
        h.speeds.shift();
        h.timestamps.shift();
    }
}

function detectPhase(f) {
    if (f.on_ground) return { label: 'GROUND', cls: 'phase-ground' };
    const vr = f.vertical_rate;
    if (vr != null) {
        const fpm = vr * 3.28084 * 60;
        if (fpm > 300) return { label: 'CLIMB', cls: 'phase-climb' };
        if (fpm < -300) return { label: 'DESCENT', cls: 'phase-descent' };
    }
    return { label: 'CRUISE', cls: 'phase-cruise' };
}

function updateCount() {
    const el = document.getElementById('monitor-count');
    if (el) el.textContent = `(${monitored.size})`;
}

function renderList() {
    const container = document.getElementById('monitor-list');
    container.innerHTML = '';

    for (const [icao24, f] of monitored) {
        const card = document.createElement('div');
        card.className = `monitor-card${f.lost ? ' lost' : ''}`;

        const vrate = formatVerticalRate(f.vertical_rate);
        const vrateClass = f.vertical_rate != null && f.vertical_rate < -1 ? 'descending' : '';
        const sqClass = isEmergencySquawk(f.squawk) ? 'squawk-emergency' : '';
        const phase = detectPhase(f);
        const enrich = enrichments.get(icao24);

        // Build enrichment lines
        let acLine = '';
        let routeLine = '';

        if (enrich) {
            const ac = enrich.aircraft;
            if (ac) {
                const parts = [];
                if (ac.type_code) parts.push(ac.type_code);
                if (ac.registration) parts.push(ac.registration);
                if (ac.registered_owner) parts.push(ac.registered_owner);
                if (parts.length > 0) {
                    acLine = `<div class="monitor-enrichment-line ac-line">${parts.join('  ·  ')}</div>`;
                }
            }
            const rt = enrich.route;
            if (rt && rt.origin) {
                let origin = rt.origin;
                let dest = rt.destination || '?';
                if (rt.origin_municipality) origin += ` (${rt.origin_municipality})`;
                if (rt.destination_municipality) dest += ` (${rt.destination_municipality})`;
                routeLine = `<div class="monitor-enrichment-line route-line">${origin} → ${dest}</div>`;
            }
        }

        card.innerHTML = `
            <div class="monitor-card-header">
                <span class="monitor-callsign">${f.callsign || f.icao24}</span>
                <span class="monitor-phase ${phase.cls}">${phase.label}</span>
            </div>
            ${acLine}
            ${routeLine}
            ${f.lost ? '<div class="monitor-lost">SIGNAL LOST</div>' : ''}
            <div class="monitor-data">
                <div class="monitor-datum"><span class="label">ALT</span> <span class="value">${formatAltitude(f.baro_altitude)}</span></div>
                <div class="monitor-datum"><span class="label">GS</span> <span class="value">${formatSpeed(f.velocity)}</span></div>
                <div class="monitor-datum"><span class="label">HDG</span> <span class="value">${formatHeading(f.true_track)}</span></div>
                <div class="monitor-datum"><span class="label">VS</span> <span class="value monitor-vrate ${vrateClass}">${vrate || 'LVL'}</span></div>
                <div class="monitor-datum"><span class="label">SQK</span> <span class="value ${sqClass}">${formatSquawk(f.squawk)}</span></div>
                <div class="monitor-datum"><span class="label">GRND</span> <span class="value">${f.on_ground ? 'Y' : 'N'}</span></div>
            </div>
            <div class="altitude-chart-container">
                <div class="altitude-chart-label">Altitude</div>
                <canvas class="altitude-chart" data-icao="${icao24}"></canvas>
            </div>
            <div class="speed-chart-container">
                <div class="altitude-chart-label">Speed</div>
                <canvas class="speed-chart" data-icao="${icao24}"></canvas>
            </div>
            <div class="monitor-actions">
                <button class="btn-focus" data-icao="${icao24}">Focus</button>
                <button class="btn-track${f.showTrack ? ' active' : ''}" data-icao="${icao24}">${f.showTrack ? 'Hide Track' : 'Show Track'}</button>
                <button class="btn-remove" data-icao="${icao24}">Remove</button>
            </div>
        `;

        card.querySelector('.btn-focus').addEventListener('click', () => {
            if (onFocus) onFocus(icao24);
        });
        card.querySelector('.btn-track').addEventListener('click', () => {
            toggleTrack(icao24);
        });
        card.querySelector('.btn-remove').addEventListener('click', () => {
            removeFromMonitor(icao24);
            if (onTrackToggle) onTrackToggle(icao24, false);
        });

        container.appendChild(card);

        requestAnimationFrame(() => {
            drawAltitudeChart(card.querySelector('.altitude-chart'), icao24);
            drawSpeedChart(card.querySelector('.speed-chart'), icao24);
        });
    }
    updateCount();
}

function drawAltitudeChart(canvas, icao24) {
    if (!canvas) return;
    const h = history.get(icao24);
    if (!h || h.altitudes.length < 2) {
        drawEmptyChart(canvas, 'Waiting for data...');
        return;
    }

    const ctx = canvas.getContext('2d');
    const w = canvas.offsetWidth;
    const ht = canvas.offsetHeight;
    canvas.width = w * 2;
    canvas.height = ht * 2;
    ctx.scale(2, 2);

    const values = h.altitudes.filter(v => v != null);
    if (values.length < 2) {
        drawEmptyChart(canvas, 'No altitude data');
        return;
    }

    const min = Math.max(0, Math.min(...values) - 500);
    const max = Math.max(...values) + 500;
    const range = max - min || 1;

    ctx.clearRect(0, 0, w, ht);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
        const y = (i / 4) * ht;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Altitude line
    ctx.beginPath();
    ctx.strokeStyle = '#00ccff';
    ctx.lineWidth = 1.5;
    let first = true;
    for (let i = 0; i < h.altitudes.length; i++) {
        const v = h.altitudes[i];
        if (v == null) continue;
        const x = (i / (h.altitudes.length - 1)) * w;
        const y = ht - ((v - min) / range) * (ht - 4) - 2;
        if (first) { ctx.moveTo(x, y); first = false; }
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Current value
    const last = values[values.length - 1];
    ctx.fillStyle = '#00ccff';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(last).toLocaleString()}ft`, w - 2, 10);
}

function drawSpeedChart(canvas, icao24) {
    if (!canvas) return;
    const h = history.get(icao24);
    if (!h || h.speeds.length < 2) {
        drawEmptyChart(canvas, '');
        return;
    }

    const ctx = canvas.getContext('2d');
    const w = canvas.offsetWidth;
    const ht = canvas.offsetHeight;
    canvas.width = w * 2;
    canvas.height = ht * 2;
    ctx.scale(2, 2);

    const values = h.speeds.filter(v => v != null);
    if (values.length < 2) return;

    const min = Math.max(0, Math.min(...values) - 20);
    const max = Math.max(...values) + 20;
    const range = max - min || 1;

    ctx.clearRect(0, 0, w, ht);

    ctx.beginPath();
    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 1.5;
    let first = true;
    for (let i = 0; i < h.speeds.length; i++) {
        const v = h.speeds[i];
        if (v == null) continue;
        const x = (i / (h.speeds.length - 1)) * w;
        const y = ht - ((v - min) / range) * (ht - 4) - 2;
        if (first) { ctx.moveTo(x, y); first = false; }
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    const last = values[values.length - 1];
    ctx.fillStyle = '#ffaa00';
    ctx.font = '9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(last)}kt`, w - 2, 10);
}

function drawEmptyChart(canvas, text) {
    const ctx = canvas.getContext('2d');
    const w = canvas.offsetWidth;
    const ht = canvas.offsetHeight;
    canvas.width = w * 2;
    canvas.height = ht * 2;
    ctx.scale(2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, ht / 2 + 3);
}
