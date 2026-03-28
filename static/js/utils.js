const METERS_TO_FEET = 3.28084;
const MS_TO_KNOTS = 1.94384;
const FEET_PER_MIN = METERS_TO_FEET * 60;

export function altitudeToColor(meters) {
    if (meters == null) return '#888888';
    const ft = meters * METERS_TO_FEET;
    if (ft < 1000) return '#44aa44';
    if (ft < 5000) return '#66cc33';
    if (ft < 10000) return '#aacc00';
    if (ft < 20000) return '#ddaa00';
    if (ft < 30000) return '#ee6600';
    if (ft < 40000) return '#dd3333';
    return '#cc44cc';
}

export function formatAltitude(meters) {
    if (meters == null) return '---';
    const ft = Math.round(meters * METERS_TO_FEET);
    if (ft >= 10000) return `FL${Math.round(ft / 100)}`;
    return `${ft.toLocaleString()}ft`;
}

export function formatSpeed(ms) {
    if (ms == null) return '---';
    return `${Math.round(ms * MS_TO_KNOTS)}kt`;
}

export function formatHeading(deg) {
    if (deg == null) return '---';
    return `${String(Math.round(deg)).padStart(3, '0')}°`;
}

export function formatVerticalRate(ms) {
    if (ms == null) return '';
    const fpm = Math.round(ms * FEET_PER_MIN);
    if (Math.abs(fpm) < 50) return '';
    const sign = fpm > 0 ? '+' : '';
    return `${sign}${fpm}fpm`;
}

export function formatSquawk(code) {
    if (!code) return '----';
    return code;
}

export function isEmergencySquawk(code) {
    return ['7500', '7600', '7700'].includes(code);
}

export function categoryLabel(cat) {
    const labels = {
        0: '', 1: 'None', 2: 'Light', 3: 'Small', 4: 'Large',
        5: 'HvyWake', 6: 'Heavy', 7: 'HiPerf', 8: 'Rotor',
        9: 'Glider', 10: 'Lighter', 11: 'Chute', 12: 'Ultra',
        14: 'UAV', 15: 'Space', 17: 'Emerg', 18: 'Service',
        19: 'Obstruct',
    };
    return labels[cat] || '';
}

export function createAircraftSVG(heading, color, size = 24) {
    const rotation = heading != null ? heading : 0;
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"
        style="transform: rotate(${rotation}deg);">
        <path d="M12 2 L14 9 L21 12 L14 13 L14 20 L12 18 L10 20 L10 13 L3 12 L10 9 Z"
            fill="${color}" stroke="#000" stroke-width="0.8" />
    </svg>`;
}

export function timeAgo(unix) {
    if (!unix) return 'N/A';
    const secs = Math.floor(Date.now() / 1000 - unix);
    if (secs < 5) return 'now';
    if (secs < 60) return `${secs}s ago`;
    return `${Math.floor(secs / 60)}m ago`;
}
