// ATC Live Audio Streaming Module
// Uses LiveATC.net Icecast streams (MP3)

const FEEDS = [
    // US - Major Airports
    { id: 'kjfk_twr',       name: 'JFK Tower',         icao: 'KJFK', region: 'US', lat: 40.6413, lon: -73.7781 },
    { id: 'kjfk_gnd_twr',   name: 'JFK Ground',        icao: 'KJFK', region: 'US', lat: 40.6413, lon: -73.7781 },
    { id: 'kjfk_app_final', name: 'JFK Approach',       icao: 'KJFK', region: 'US', lat: 40.6413, lon: -73.7781 },
    { id: 'klax_twr',       name: 'LAX Tower',          icao: 'KLAX', region: 'US', lat: 33.9425, lon: -118.408 },
    { id: 'klax_gnd',       name: 'LAX Ground',         icao: 'KLAX', region: 'US', lat: 33.9425, lon: -118.408 },
    { id: 'klax_app_dep',   name: 'LAX Approach',       icao: 'KLAX', region: 'US', lat: 33.9425, lon: -118.408 },
    { id: 'katl_twr',       name: 'Atlanta Tower',      icao: 'KATL', region: 'US', lat: 33.6407, lon: -84.4277 },
    { id: 'katl_app',       name: 'Atlanta Approach',    icao: 'KATL', region: 'US', lat: 33.6407, lon: -84.4277 },
    { id: 'kord_app',       name: "O'Hare Approach",    icao: 'KORD', region: 'US', lat: 41.9742, lon: -87.9073 },
    { id: 'kord_twr',       name: "O'Hare Tower",       icao: 'KORD', region: 'US', lat: 41.9742, lon: -87.9073 },
    { id: 'ksfo_twr',       name: 'SFO Tower',          icao: 'KSFO', region: 'US', lat: 37.6213, lon: -122.379 },
    { id: 'ksfo_app',       name: 'SFO Approach',       icao: 'KSFO', region: 'US', lat: 37.6213, lon: -122.379 },
    { id: 'kmia_twr',       name: 'Miami Tower',        icao: 'KMIA', region: 'US', lat: 25.7959, lon: -80.2870 },
    { id: 'kmia_app',       name: 'Miami Approach',      icao: 'KMIA', region: 'US', lat: 25.7959, lon: -80.2870 },
    { id: 'kdfw_twr',       name: 'Dallas/FW Tower',    icao: 'KDFW', region: 'US', lat: 32.8998, lon: -97.0403 },
    { id: 'kden_twr',       name: 'Denver Tower',       icao: 'KDEN', region: 'US', lat: 39.8561, lon: -104.674 },
    { id: 'kewr_twr',       name: 'Newark Tower',       icao: 'KEWR', region: 'US', lat: 40.6895, lon: -74.1745 },
    { id: 'kbos_twr',       name: 'Boston Tower',       icao: 'KBOS', region: 'US', lat: 42.3656, lon: -71.0096 },
    { id: 'kbos_app',       name: 'Boston Approach',     icao: 'KBOS', region: 'US', lat: 42.3656, lon: -71.0096 },
    { id: 'klas_twr',       name: 'Las Vegas Tower',    icao: 'KLAS', region: 'US', lat: 36.0840, lon: -115.153 },
    { id: 'ksea_twr',       name: 'Seattle Tower',      icao: 'KSEA', region: 'US', lat: 47.4502, lon: -122.309 },
    { id: 'ksea_app',       name: 'Seattle Approach',    icao: 'KSEA', region: 'US', lat: 47.4502, lon: -122.309 },
    { id: 'kphl_app',       name: 'Philadelphia App',    icao: 'KPHL', region: 'US', lat: 39.8744, lon: -75.2424 },
    { id: 'kdca_twr',       name: 'Reagan Natl Tower',  icao: 'KDCA', region: 'US', lat: 38.8512, lon: -77.0402 },
    { id: 'kiad_twr',       name: 'Dulles Tower',       icao: 'KIAD', region: 'US', lat: 38.9531, lon: -77.4565 },
    { id: 'kmsp_twr',       name: 'Minneapolis Tower',  icao: 'KMSP', region: 'US', lat: 44.8848, lon: -93.2223 },
    { id: 'kphx_twr',       name: 'Phoenix Tower',      icao: 'KPHX', region: 'US', lat: 33.4373, lon: -112.008 },

    // US - ARTCC Centers
    { id: 'zny_east',       name: 'New York Center',    icao: 'ZNY',  region: 'US Center', lat: 40.75, lon: -73.99 },
    { id: 'zbw_remsen',     name: 'Boston Center',      icao: 'ZBW',  region: 'US Center', lat: 42.36, lon: -71.06 },
    { id: 'zla_sector37',   name: 'LA Center',          icao: 'ZLA',  region: 'US Center', lat: 34.05, lon: -118.24 },
    { id: 'zau17',          name: 'Chicago Center',     icao: 'ZAU',  region: 'US Center', lat: 41.88, lon: -87.63 },

    // Europe
    { id: 'egll_app',       name: 'Heathrow Approach',  icao: 'EGLL', region: 'Europe', lat: 51.4700, lon: -0.4543 },
    { id: 'egll_s_twr',     name: 'Heathrow Tower',     icao: 'EGLL', region: 'Europe', lat: 51.4700, lon: -0.4543 },
    { id: 'eham4',          name: 'Schiphol Approach',  icao: 'EHAM', region: 'Europe', lat: 52.3105, lon: 4.7683 },
    { id: 'eham_twr',       name: 'Schiphol Tower',     icao: 'EHAM', region: 'Europe', lat: 52.3105, lon: 4.7683 },
    { id: 'eddf_twr',       name: 'Frankfurt Tower',    icao: 'EDDF', region: 'Europe', lat: 50.0379, lon: 8.5622 },
    { id: 'eddm_twr',       name: 'Munich Tower',       icao: 'EDDM', region: 'Europe', lat: 48.3537, lon: 11.7750 },
    { id: 'lfpg_app',       name: 'Paris CDG Approach',  icao: 'LFPG', region: 'Europe', lat: 49.0097, lon: 2.5479 },
    { id: 'lemd_app',       name: 'Madrid Approach',     icao: 'LEMD', region: 'Europe', lat: 40.4983, lon: -3.5676 },
    { id: 'lszh_twr',       name: 'Zurich Tower',       icao: 'LSZH', region: 'Europe', lat: 47.4647, lon: 8.5492 },
    { id: 'lirf_twr',       name: 'Rome Fiumicino Twr', icao: 'LIRF', region: 'Europe', lat: 41.8003, lon: 12.2389 },
    { id: 'loww_app',       name: 'Vienna Approach',     icao: 'LOWW', region: 'Europe', lat: 48.1103, lon: 16.5697 },
    { id: 'lebl_app',       name: 'Barcelona Approach',  icao: 'LEBL', region: 'Europe', lat: 41.2974, lon: 2.0833 },
    { id: 'ekch_app',       name: 'Copenhagen Approach', icao: 'EKCH', region: 'Europe', lat: 55.6180, lon: 12.6560 },

    // Asia-Pacific
    { id: 'rjtt_twr',       name: 'Tokyo Haneda Tower', icao: 'RJTT', region: 'Asia-Pacific', lat: 35.5494, lon: 139.7798 },
    { id: 'rjtt_app',       name: 'Tokyo Haneda App',   icao: 'RJTT', region: 'Asia-Pacific', lat: 35.5494, lon: 139.7798 },
    { id: 'vhhh_app',       name: 'Hong Kong Approach',  icao: 'VHHH', region: 'Asia-Pacific', lat: 22.3080, lon: 113.9185 },
    { id: 'yssy_app',       name: 'Sydney Approach',     icao: 'YSSY', region: 'Asia-Pacific', lat: -33.9461, lon: 151.1772 },
    { id: 'wsss_app',       name: 'Singapore Approach',  icao: 'WSSS', region: 'Asia-Pacific', lat: 1.3644, lon: 103.9915 },
    { id: 'nzaa_twr',       name: 'Auckland Tower',     icao: 'NZAA', region: 'Asia-Pacific', lat: -37.0082, lon: 174.7850 },
    { id: 'rpll_app',       name: 'Manila Approach',     icao: 'RPLL', region: 'Asia-Pacific', lat: 14.5086, lon: 121.0198 },

    // Americas (non-US)
    { id: 'cyyz_twr',       name: 'Toronto Pearson Twr', icao: 'CYYZ', region: 'Americas', lat: 43.6777, lon: -79.6248 },
    { id: 'cyul_twr',       name: 'Montreal Tower',     icao: 'CYUL', region: 'Americas', lat: 45.4706, lon: -73.7408 },
    { id: 'mmmx_app',       name: 'Mexico City App',    icao: 'MMMX', region: 'Americas', lat: 19.4363, lon: -99.0721 },
    { id: 'sbgr_app',       name: 'Sao Paulo App',      icao: 'SBGR', region: 'Americas', lat: -23.4356, lon: -46.4731 },

    // Middle East / Africa
    { id: 'omdb_twr',       name: 'Dubai Tower',        icao: 'OMDB', region: 'Middle East', lat: 25.2532, lon: 55.3657 },
    { id: 'llbg_app',       name: 'Tel Aviv Approach',   icao: 'LLBG', region: 'Middle East', lat: 32.0114, lon: 34.8867 },
];

const STREAM_BASE = 'https://d.liveatc.net';

// Active audio streams: Map<feedId, { audio, feed, muted, volume }>
const activeStreams = new Map();

let panelVisible = false;
let audioListVisible = false;
let currentFilter = 'All';
let searchQuery = '';

export function initATC() {
    createOverlayHTML();
    createAudioListHTML();
    bindATCControls();
}

function createOverlayHTML() {
    const overlay = document.createElement('div');
    overlay.id = 'atc-overlay';
    overlay.className = 'atc-overlay hidden';
    overlay.innerHTML = `
        <div class="atc-overlay-header">
            <h3>ATC Live Feeds</h3>
            <button class="atc-overlay-close">&times;</button>
        </div>
        <div class="atc-search-bar">
            <input type="text" id="atc-search" placeholder="Search by name, ICAO, or region..." />
        </div>
        <div class="atc-region-tabs" id="atc-region-tabs"></div>
        <div class="atc-feed-list" id="atc-feed-list"></div>
        <div class="atc-overlay-footer">
            Streams via LiveATC.net &mdash; for personal use only
        </div>
    `;
    document.getElementById('map-container').appendChild(overlay);
}

function createAudioListHTML() {
    const audioList = document.createElement('div');
    audioList.id = 'atc-audio-list';
    audioList.className = 'atc-audio-list hidden';
    audioList.innerHTML = `
        <div class="atc-audio-list-header">
            <span class="atc-audio-list-title">ATC Audio <span id="atc-active-count">(0)</span></span>
            <button class="atc-audio-list-collapse" title="Collapse">&ndash;</button>
        </div>
        <div class="atc-audio-list-items" id="atc-audio-list-items"></div>
    `;
    document.getElementById('map-container').appendChild(audioList);
}

function bindATCControls() {
    // Close overlay
    document.querySelector('.atc-overlay-close').addEventListener('click', togglePanel);

    // Collapse audio list
    document.querySelector('.atc-audio-list-collapse').addEventListener('click', () => {
        const items = document.getElementById('atc-audio-list-items');
        items.classList.toggle('collapsed');
        const btn = document.querySelector('.atc-audio-list-collapse');
        btn.textContent = items.classList.contains('collapsed') ? '+' : '\u2013';
    });

    // Search
    document.getElementById('atc-search').addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderFeedList();
    });

    // Render region tabs
    const regions = ['All', ...new Set(FEEDS.map(f => f.region))];
    const tabsEl = document.getElementById('atc-region-tabs');
    for (const region of regions) {
        const btn = document.createElement('button');
        btn.className = 'atc-region-tab' + (region === 'All' ? ' active' : '');
        btn.textContent = region;
        btn.addEventListener('click', () => {
            currentFilter = region;
            tabsEl.querySelectorAll('.atc-region-tab').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderFeedList();
        });
        tabsEl.appendChild(btn);
    }

    renderFeedList();
}

function renderFeedList() {
    const container = document.getElementById('atc-feed-list');
    const filtered = FEEDS.filter(f => {
        if (currentFilter !== 'All' && f.region !== currentFilter) return false;
        if (searchQuery) {
            const hay = `${f.name} ${f.icao} ${f.region} ${f.id}`.toLowerCase();
            return hay.includes(searchQuery);
        }
        return true;
    });

    container.innerHTML = filtered.map(f => {
        const isActive = activeStreams.has(f.id);
        return `
            <div class="atc-feed-item${isActive ? ' active' : ''}" data-feed-id="${f.id}">
                <div class="atc-feed-info">
                    <span class="atc-feed-name">${f.name}</span>
                    <span class="atc-feed-icao">${f.icao}</span>
                </div>
                <button class="atc-feed-add" data-feed-id="${f.id}" ${isActive ? 'disabled' : ''}>
                    ${isActive ? 'Active' : '+ Add'}
                </button>
            </div>
        `;
    }).join('');

    // Bind add buttons
    container.querySelectorAll('.atc-feed-add:not([disabled])').forEach(btn => {
        btn.addEventListener('click', () => {
            const feedId = btn.dataset.feedId;
            addStream(feedId);
        });
    });
}

function addStream(feedId) {
    if (activeStreams.has(feedId)) return;

    const feed = FEEDS.find(f => f.id === feedId);
    if (!feed) return;

    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'none';

    const streamUrl = `${STREAM_BASE}/${feedId}`;
    audio.src = streamUrl;
    audio.volume = 0.7;

    const entry = { audio, feed, muted: false, volume: 0.7, error: false, loading: true };
    activeStreams.set(feedId, entry);

    audio.addEventListener('playing', () => {
        entry.loading = false;
        entry.error = false;
        renderAudioList();
    });

    audio.addEventListener('error', () => {
        entry.loading = false;
        entry.error = true;
        renderAudioList();
    });

    audio.addEventListener('waiting', () => {
        entry.loading = true;
        renderAudioList();
    });

    audio.play().catch(() => {
        entry.loading = false;
        entry.error = true;
        renderAudioList();
    });

    showAudioList();
    renderAudioList();
    renderFeedList();
}

function removeStream(feedId) {
    const entry = activeStreams.get(feedId);
    if (!entry) return;

    entry.audio.pause();
    entry.audio.src = '';
    entry.audio.load();
    activeStreams.delete(feedId);

    if (activeStreams.size === 0) hideAudioList();
    renderAudioList();
    renderFeedList();
}

function toggleMute(feedId) {
    const entry = activeStreams.get(feedId);
    if (!entry) return;

    entry.muted = !entry.muted;
    entry.audio.muted = entry.muted;
    renderAudioList();
}

function setVolume(feedId, vol) {
    const entry = activeStreams.get(feedId);
    if (!entry) return;

    entry.volume = vol;
    entry.audio.volume = vol;
}

function renderAudioList() {
    const container = document.getElementById('atc-audio-list-items');
    document.getElementById('atc-active-count').textContent = `(${activeStreams.size})`;

    const items = [];
    for (const [feedId, entry] of activeStreams) {
        const statusClass = entry.error ? 'error' : entry.loading ? 'loading' : 'live';
        const statusText = entry.error ? 'ERR' : entry.loading ? '...' : 'LIVE';
        const muteIcon = entry.muted ? '\u{1F507}' : '\u{1F50A}';

        items.push(`
            <div class="atc-audio-item" data-feed-id="${feedId}">
                <span class="atc-audio-status ${statusClass}">${statusText}</span>
                <div class="atc-audio-info">
                    <span class="atc-audio-name">${entry.feed.name}</span>
                    <span class="atc-audio-icao">${entry.feed.icao}</span>
                </div>
                <div class="atc-audio-controls">
                    <button class="atc-btn-mute" data-feed-id="${feedId}" title="${entry.muted ? 'Unmute' : 'Mute'}">${muteIcon}</button>
                    <input type="range" class="atc-volume" data-feed-id="${feedId}" min="0" max="1" step="0.05" value="${entry.volume}" />
                    <button class="atc-btn-remove" data-feed-id="${feedId}" title="Remove">&times;</button>
                </div>
            </div>
        `);
    }

    container.innerHTML = items.join('');

    // Bind controls
    container.querySelectorAll('.atc-btn-mute').forEach(btn => {
        btn.addEventListener('click', () => toggleMute(btn.dataset.feedId));
    });
    container.querySelectorAll('.atc-btn-remove').forEach(btn => {
        btn.addEventListener('click', () => removeStream(btn.dataset.feedId));
    });
    container.querySelectorAll('.atc-volume').forEach(slider => {
        slider.addEventListener('input', (e) => setVolume(slider.dataset.feedId, parseFloat(e.target.value)));
    });
}

export function togglePanel() {
    panelVisible = !panelVisible;
    const overlay = document.getElementById('atc-overlay');
    overlay.classList.toggle('hidden', !panelVisible);
    if (panelVisible) {
        document.getElementById('atc-search').focus();
        renderFeedList();
    }
}

function showAudioList() {
    if (audioListVisible) return;
    audioListVisible = true;
    document.getElementById('atc-audio-list').classList.remove('hidden');
}

function hideAudioList() {
    audioListVisible = false;
    document.getElementById('atc-audio-list').classList.add('hidden');
}
