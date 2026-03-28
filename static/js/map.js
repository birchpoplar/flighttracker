import {
    altitudeToColor, createAircraftSVG, formatAltitude, formatSpeed,
    formatHeading, formatVerticalRate, formatSquawk, isEmergencySquawk,
    categoryLabel, timeAgo
} from './utils.js';

let map;
let markers = new Map();
let dataLabels = new Map();
let trajectoryLine = null;
let trackLines = new Map();
let drawControl = null;
let drawnRect = null;
let layerControl = null;
let currentView = 'normal';
let baseLayers = {};
let overlayLayers = {};
let onBboxDrawn = null;
let enrichmentGetter = null;

// Base tile layers
const TILE_LAYERS = {
    streets: {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        opts: { attribution: '&copy; OpenStreetMap', maxZoom: 19 },
    },
    terrain: {
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        opts: { attribution: '&copy; OpenTopoMap', maxZoom: 17 },
    },
    satellite: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        opts: { attribution: '&copy; Esri', maxZoom: 19 },
    },
    dark: {
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        opts: { attribution: '&copy; CARTO', maxZoom: 20, subdomains: 'abcd' },
    },
};

// Aviation overlay layers (free, no API key needed)
const AVIATION_LAYERS = {
    vfrSectional: {
        name: 'VFR Sectional (US)',
        url: 'https://tiles.arcgis.com/tiles/ssFJjBXIUyZDrSYZ/arcgis/rest/services/VFR_Sectional/MapServer/tile/{z}/{y}/{x}',
        opts: { attribution: '&copy; FAA', maxZoom: 12, opacity: 0.7 },
    },
    ifrLow: {
        name: 'IFR Low (US)',
        url: 'https://tiles.arcgis.com/tiles/ssFJjBXIUyZDrSYZ/arcgis/rest/services/IFR_Low/MapServer/tile/{z}/{y}/{x}',
        opts: { attribution: '&copy; FAA', maxZoom: 12, opacity: 0.7 },
    },
    ifrHigh: {
        name: 'IFR High (US)',
        url: 'https://tiles.arcgis.com/tiles/ssFJjBXIUyZDrSYZ/arcgis/rest/services/IFR_High/MapServer/tile/{z}/{y}/{x}',
        opts: { attribution: '&copy; FAA', maxZoom: 12, opacity: 0.7 },
    },
};

export function initMap(center, zoom) {
    map = L.map('map', {
        center: center || [43.08, -73.78],
        zoom: zoom || 8,
        zoomControl: true,
    });

    // Create base layers
    baseLayers['Streets'] = L.tileLayer(TILE_LAYERS.streets.url, TILE_LAYERS.streets.opts);
    baseLayers['Terrain'] = L.tileLayer(TILE_LAYERS.terrain.url, TILE_LAYERS.terrain.opts);
    baseLayers['Satellite'] = L.tileLayer(TILE_LAYERS.satellite.url, TILE_LAYERS.satellite.opts);
    baseLayers['Dark (ATC)'] = L.tileLayer(TILE_LAYERS.dark.url, TILE_LAYERS.dark.opts);

    baseLayers['Streets'].addTo(map);

    // Create aviation overlay layers
    for (const [key, layer] of Object.entries(AVIATION_LAYERS)) {
        overlayLayers[layer.name] = L.tileLayer(layer.url, layer.opts);
    }

    layerControl = L.control.layers(baseLayers, overlayLayers, { position: 'topright' }).addTo(map);

    // Init draw control for bounding box
    initDrawControl();

    return map;
}

export async function addOpenAIPLayer(tileUrl) {
    if (!tileUrl) return;
    const aviation = L.tileLayer(tileUrl, {
        attribution: '&copy; OpenAIP',
        maxZoom: 14,
        opacity: 0.7,
    });
    overlayLayers['Aviation (OpenAIP)'] = aviation;
    layerControl.addOverlay(aviation, 'Aviation (OpenAIP)');
}

function initDrawControl() {
    const drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);

    drawControl = new L.Control.Draw({
        draw: {
            rectangle: {
                shapeOptions: {
                    color: '#00ccff',
                    weight: 2,
                    fillOpacity: 0.1,
                },
            },
            polygon: false,
            circle: false,
            circlemarker: false,
            marker: false,
            polyline: false,
        },
        edit: false,
    });

    map.on(L.Draw.Event.CREATED, (e) => {
        if (drawnRect) {
            map.removeLayer(drawnRect);
        }
        drawnRect = e.layer;
        map.addLayer(drawnRect);

        const bounds = drawnRect.getBounds();
        const bbox = {
            lamin: Math.round(bounds.getSouth() * 100) / 100,
            lomin: Math.round(bounds.getWest() * 100) / 100,
            lamax: Math.round(bounds.getNorth() * 100) / 100,
            lomax: Math.round(bounds.getEast() * 100) / 100,
        };

        if (onBboxDrawn) onBboxDrawn(bbox);

        // Remove rectangle after a moment — the bbox inputs show the selection
        setTimeout(() => {
            if (drawnRect) {
                map.removeLayer(drawnRect);
                drawnRect = null;
            }
        }, 2000);
    });
}

export function startDrawing() {
    new L.Draw.Rectangle(map, drawControl.options.draw.rectangle).enable();
}

export function setBboxDrawnHandler(handler) {
    onBboxDrawn = handler;
}

export function setEnrichmentGetter(getter) {
    enrichmentGetter = getter;
}

export function setView(mode) {
    currentView = mode;
    if (mode === 'atc') {
        document.body.classList.add('atc-mode');
        // Switch to dark base layer
        for (const [name, layer] of Object.entries(baseLayers)) {
            map.removeLayer(layer);
        }
        baseLayers['Dark (ATC)'].addTo(map);
    } else {
        document.body.classList.remove('atc-mode');
        for (const [name, layer] of Object.entries(baseLayers)) {
            map.removeLayer(layer);
        }
        baseLayers['Streets'].addTo(map);
    }
    // Re-render all markers for the new style
    refreshAllMarkers();
}

function refreshAllMarkers() {
    for (const [icao, m] of markers) {
        const f = m.flightData;
        if (!f) continue;
        const color = getMarkerColor(f);
        const icon = L.divIcon({
            className: `aircraft-icon${f.on_ground ? ' on-ground' : ''}`,
            html: createAircraftSVG(f.true_track, color),
            iconSize: [24, 24],
            iconAnchor: [12, 12],
        });
        m.setIcon(icon);
    }
    // Re-render labels
    for (const [icao, label] of dataLabels) {
        const m = markers.get(icao);
        if (m && m.flightData) {
            updateDataLabel(icao, m.flightData);
        }
    }
}

function getMarkerColor(f) {
    if (currentView === 'atc') {
        if (f.on_ground) return '#336644';
        if (isEmergencySquawk(f.squawk)) return '#ff0000';
        return '#00ff88';
    }
    return altitudeToColor(f.on_ground ? 0 : f.baro_altitude);
}

export function updateMarkers(flights, monitoredSet) {
    const currentIcaos = new Set();

    for (const f of flights) {
        if (f.latitude == null || f.longitude == null) continue;
        currentIcaos.add(f.icao24);

        const isMonitored = monitoredSet && monitoredSet.has(f.icao24);
        const color = getMarkerColor(f);
        const icon = L.divIcon({
            className: `aircraft-icon${f.on_ground ? ' on-ground' : ''}${isMonitored ? ' monitored' : ''}`,
            html: createAircraftSVG(f.true_track, color),
            iconSize: [24, 24],
            iconAnchor: [12, 12],
        });

        if (markers.has(f.icao24)) {
            const m = markers.get(f.icao24);
            m.setLatLng([f.latitude, f.longitude]);
            m.setIcon(icon);
            m.flightData = f;
        } else {
            const m = L.marker([f.latitude, f.longitude], { icon });
            m.flightData = f;
            m.on('click', () => {
                openFlightPopup(m);
            });
            m.addTo(map);
            markers.set(f.icao24, m);
        }

        // Update ATC data label
        if (currentView === 'atc' || isMonitored) {
            updateDataLabel(f.icao24, f);
        } else {
            removeDataLabel(f.icao24);
        }
    }

    // Remove stale markers
    for (const [icao, m] of markers) {
        if (!currentIcaos.has(icao)) {
            map.removeLayer(m);
            markers.delete(icao);
            removeDataLabel(icao);
        }
    }
}

function updateDataLabel(icao24, f) {
    const alt = f.baro_altitude != null ? formatAltitude(f.baro_altitude) : '';
    const spd = f.velocity != null ? formatSpeed(f.velocity) : '';
    const vr = formatVerticalRate(f.vertical_rate);
    const arrow = f.vertical_rate > 1 ? '\u2191' : f.vertical_rate < -1 ? '\u2193' : '';

    const text = `${f.callsign || f.icao24}\n${alt} ${spd} ${arrow}${vr}`;

    if (dataLabels.has(icao24)) {
        const label = dataLabels.get(icao24);
        label.setLatLng([f.latitude, f.longitude]);
        label.getElement().innerHTML = text.replace('\n', '<br>');
    } else {
        const label = L.marker([f.latitude, f.longitude], {
            icon: L.divIcon({
                className: 'atc-label',
                html: text.replace('\n', '<br>'),
                iconSize: [120, 30],
                iconAnchor: [-14, -4],
            }),
            interactive: false,
        });
        label.addTo(map);
        dataLabels.set(icao24, label);
    }
}

function removeDataLabel(icao24) {
    if (dataLabels.has(icao24)) {
        map.removeLayer(dataLabels.get(icao24));
        dataLabels.delete(icao24);
    }
}

function openFlightPopup(marker) {
    const f = marker.flightData;
    const vrate = formatVerticalRate(f.vertical_rate);
    const sqClass = isEmergencySquawk(f.squawk) ? 'squawk-emergency' : '';

    // Check for cached enrichment data
    const enrich = enrichmentGetter ? enrichmentGetter(f.icao24) : null;
    let enrichHtml = '';

    if (enrich) {
        const ac = enrich.aircraft;
        const rt = enrich.route;
        if (ac && (ac.type_code || ac.registration || ac.registered_owner)) {
            enrichHtml += '<hr style="margin:6px 0;border-color:#ddd;">';
            if (ac.type_code) enrichHtml += `<span class="popup-label">Type</span><span class="popup-value">${ac.type_code}${ac.type ? ' — ' + ac.type : ''}</span>`;
            if (ac.registration) enrichHtml += `<span class="popup-label">Reg</span><span class="popup-value">${ac.registration}</span>`;
            if (ac.registered_owner) enrichHtml += `<span class="popup-label">Operator</span><span class="popup-value">${ac.registered_owner}</span>`;
        }
        if (rt && rt.origin) {
            enrichHtml += '<hr style="margin:6px 0;border-color:#ddd;">';
            const origName = rt.origin_municipality ? `${rt.origin} (${rt.origin_municipality})` : rt.origin;
            const destName = rt.destination_municipality ? `${rt.destination} (${rt.destination_municipality})` : (rt.destination || '?');
            enrichHtml += `<span class="popup-label">From</span><span class="popup-value">${origName}</span>`;
            enrichHtml += `<span class="popup-label">To</span><span class="popup-value">${destName}</span>`;
        }
    }

    const loadingHint = !enrich ? `<div style="font-size:10px;color:#999;margin-top:4px;">(click Monitor or Track to load details)</div>` : '';

    const html = `
        <div class="flight-popup">
            <h3>${f.callsign || f.icao24}</h3>
            <div class="popup-grid">
                <span class="popup-label">ICAO</span><span class="popup-value">${f.icao24}</span>
                <span class="popup-label">ALT</span><span class="popup-value">${formatAltitude(f.baro_altitude)}</span>
                <span class="popup-label">GS</span><span class="popup-value">${formatSpeed(f.velocity)}</span>
                <span class="popup-label">HDG</span><span class="popup-value">${formatHeading(f.true_track)}</span>
                <span class="popup-label">VS</span><span class="popup-value">${vrate || 'Level'}</span>
                <span class="popup-label">SQK</span><span class="popup-value ${sqClass}">${formatSquawk(f.squawk)}</span>
                <span class="popup-label">Cat</span><span class="popup-value">${categoryLabel(f.category)}</span>
                <span class="popup-label">Origin</span><span class="popup-value">${f.origin_country || '?'}</span>
                <span class="popup-label">Grnd</span><span class="popup-value">${f.on_ground ? 'YES' : 'NO'}</span>
                <span class="popup-label">Seen</span><span class="popup-value">${timeAgo(f.last_contact)}</span>
                ${enrichHtml}
            </div>
            ${loadingHint}
            <div class="popup-actions">
                <button onclick="window.__addToMonitor('${f.icao24}')">Monitor</button>
                <button onclick="window.__showTrack('${f.icao24}')">Track</button>
            </div>
        </div>
    `;
    marker.bindPopup(html, { maxWidth: 300 }).openPopup();
}

// Track lines for monitored flights
export function showFlightTrack(icao24, waypoints) {
    clearFlightTrack(icao24);
    if (!waypoints || waypoints.length === 0) return;

    const latlngs = waypoints
        .filter(w => w.latitude != null && w.longitude != null)
        .map(w => [w.latitude, w.longitude]);

    if (latlngs.length === 0) return;

    const line = L.polyline(latlngs, {
        color: currentView === 'atc' ? '#00ff88' : '#00ccff',
        weight: 2,
        opacity: 0.6,
        dashArray: '6, 4',
    }).addTo(map);

    trackLines.set(icao24, line);
}

export function clearFlightTrack(icao24) {
    if (trackLines.has(icao24)) {
        map.removeLayer(trackLines.get(icao24));
        trackLines.delete(icao24);
    }
}

export function clearAllTracks() {
    for (const [icao, line] of trackLines) {
        map.removeLayer(line);
    }
    trackLines.clear();
}

export function showTrajectory(waypoints) {
    clearTrajectory();
    if (!waypoints || waypoints.length === 0) return;

    const latlngs = waypoints
        .filter(w => w.latitude != null && w.longitude != null)
        .map(w => [w.latitude, w.longitude]);

    if (latlngs.length === 0) return;

    trajectoryLine = L.polyline(latlngs, {
        color: currentView === 'atc' ? '#00ff88' : '#00ccff',
        weight: 3,
        opacity: 0.8,
        dashArray: '8, 6',
    }).addTo(map);
}

export function clearTrajectory() {
    if (trajectoryLine) {
        map.removeLayer(trajectoryLine);
        trajectoryLine = null;
    }
}

export function fitBounds(bbox) {
    map.fitBounds([
        [bbox.lamin, bbox.lomin],
        [bbox.lamax, bbox.lomax],
    ]);
}

export function centerOn(lat, lng, zoom) {
    if (zoom != null) {
        map.setView([lat, lng], zoom);
    } else {
        map.panTo([lat, lng]);
    }
}

export function getMapBounds() {
    const b = map.getBounds();
    return {
        lamin: Math.round(b.getSouth() * 100) / 100,
        lomin: Math.round(b.getWest() * 100) / 100,
        lamax: Math.round(b.getNorth() * 100) / 100,
        lomax: Math.round(b.getEast() * 100) / 100,
    };
}

export function getMap() {
    return map;
}
