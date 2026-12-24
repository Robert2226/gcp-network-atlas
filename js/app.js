import {
  BACKBONE_ROUTES,
  CONTINENTS,
  GCP_REGIONS,
  GOOGLE_DATA_CENTERS,
  HIERARCHY_LAYERS,
  SUBSEA_CABLES,
  estimateFiberRttMs,
  haversineKm
} from './gcp-data.js';
import {
  createAtlasStore,
  getSavedName,
  getUpvotedNotesMap,
  setSavedName
} from './atlas-store.js';

const regionById = Object.fromEntries(GCP_REGIONS.map((r) => [r.id, r]));
const dcById = Object.fromEntries(GOOGLE_DATA_CENTERS.map((d) => [d.id, d]));
const cableById = Object.fromEntries(SUBSEA_CABLES.map((c) => [c.id, c]));

let store = null;
let atlasState = {
  mode: 'local',
  notes: [],
  bookmarks: []
};

// Active selection can be a region, dc, or cable
let selected = { type: 'region', id: 'us-west1' };

let continentFilter = 'ALL';
let searchQuery = '';
let showRegions = true;
let showDcs = true;
let showCables = true;
let showBackbone = false;
let measureMode = false;
let measurePair = [];

function esc(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ========================
 * LEAFLET DARK NOC MAP
 * ======================== */
const map = L.map('map', {
  center: [24, 12],
  zoom: 2,
  minZoom: 2,
  maxZoom: 9,
  worldCopyJump: true,
  zoomControl: false
});

L.control.zoom({ position: 'bottomright' }).addTo(map);

L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  maxZoom: 16
}).addTo(map);

L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
  maxZoom: 16,
  opacity: 0.65
}).addTo(map);

const backboneLayer = L.layerGroup().addTo(map);
const cablesLayer = L.layerGroup().addTo(map);
const pairLineLayer = L.layerGroup().addTo(map);
const dcMarkersLayer = L.layerGroup().addTo(map);
const regionMarkersLayer = L.layerGroup().addTo(map);
const measureLayer = L.layerGroup().addTo(map);

function buildGeodesicPoints(a, b, steps = 26) {
  const pts = [];
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;

  const lat1 = toRad(a[0]);
  const lng1 = toRad(a[1]);
  const lat2 = toRad(b[0]);
  const lng2 = toRad(b[1]);

  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2
  ));

  if (d === 0) return [a, b];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
    const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    let lng = toDeg(Math.atan2(y, x));
    if (i > 0) {
      const prevLng = pts[i - 1][1];
      while (lng - prevLng > 180) lng -= 360;
      while (prevLng - lng > 180) lng += 360;
    }
    pts.push([lat, lng]);
  }
  return pts;
}

function buildMultiLegPath(waypoints) {
  const full = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const seg = buildGeodesicPoints(waypoints[i], waypoints[i + 1], 14);
    if (i > 0 && full.length) {
      const prevLng = full[full.length - 1][1];
      seg.forEach((p) => {
        while (p[1] - prevLng > 180) p[1] -= 360;
        while (prevLng - p[1] > 180) p[1] += 360;
      });
      full.push(...seg.slice(1));
    } else {
      full.push(...seg);
    }
  }
  return full;
}

function renderBackbone() {
  backboneLayer.clearLayers();
  if (!showBackbone) return;

  for (const [idA, idB] of BACKBONE_ROUTES) {
    const a = regionById[idA];
    const b = regionById[idB];
    if (!a || !b) continue;
    L.polyline(buildGeodesicPoints([a.lat, a.lng], [b.lat, b.lng], 22), {
      color: '#64748b',
      weight: 1.2,
      opacity: 0.45,
      dashArray: '4 6',
      interactive: false
    }).addTo(backboneLayer);
  }
}

function renderCables() {
  cablesLayer.clearLayers();
  if (!showCables) return;

  const q = searchQuery.toLowerCase();
  for (const cable of SUBSEA_CABLES) {
    if (continentFilter === 'SAVED' && !atlasState.bookmarks.includes(cable.id)) continue;
    if (q) {
      const hay = `${cable.name} ${cable.routeSummary} ${cable.status}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }

    const isSelected = selected.type === 'cable' && selected.id === cable.id;
    const style = {
      color: cable.color,
      weight: isSelected ? 4.2 : 2.3,
      opacity: isSelected ? 0.98 : 0.72,
      dashArray: cable.status === 'In Development' ? '7 6' : null
    };

    const drawLeg = (waypoints) => {
      const path = buildMultiLegPath(waypoints);
      const line = L.polyline(path, style)
        .bindTooltip(`${cable.name} (${cable.status}) — ${cable.routeSummary}`, {
          sticky: true,
          className: 'noc-tooltip'
        })
        .on('click', () => {
          selected = { type: 'cable', id: cable.id };
          renderAllMapLayers();
          renderInspector();
        });
      line.addTo(cablesLayer);
    };

    drawLeg(cable.waypoints);
    if (cable.branchWaypoints) drawLeg(cable.branchWaypoints);
  }
}

function renderPairConnectors() {
  pairLineLayer.clearLayers();
  if (!showRegions || !showDcs) return;

  if (selected.type === 'dc') {
    const dc = dcById[selected.id];
    const reg = dc && dc.pairedRegion ? regionById[dc.pairedRegion] : null;
    if (dc && reg) {
      L.polyline([[dc.lat, dc.lng], [reg.lat, reg.lng]], {
        color: '#10b981',
        weight: 2,
        opacity: 0.9,
        dashArray: '3 4',
        interactive: false
      }).addTo(pairLineLayer);
    }
  } else if (selected.type === 'region') {
    const reg = regionById[selected.id];
    if (!reg) return;
    GOOGLE_DATA_CENTERS.filter((d) => d.pairedRegion === reg.id).forEach((dc) => {
      L.polyline([[reg.lat, reg.lng], [dc.lat, dc.lng]], {
        color: '#10b981',
        weight: 1.8,
        opacity: 0.85,
        dashArray: '3 4',
        interactive: false
      }).addTo(pairLineLayer);
    });
  }
}

function matchesItemFilter(item, extraText = '') {
  if (continentFilter === 'SAVED' && !atlasState.bookmarks.includes(item.id)) return false;
  if (continentFilter !== 'ALL' && continentFilter !== 'SAVED' && item.continent !== continentFilter) return false;
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    const hay = `${item.id} ${item.name || ''} ${item.city} ${item.country} ${extraText}`.toLowerCase();
    return hay.includes(q);
  }
  return true;
}

function renderRegionMarkers() {
  regionMarkersLayer.clearLayers();
  if (!showRegions) return;

  for (const r of GCP_REGIONS) {
    if (!matchesItemFilter(r, r.zones.join(' '))) continue;
    const color = CONTINENTS[r.continent]?.color || '#4285f4';
    const isSelected = (selected.type === 'region' && selected.id === r.id) || measurePair.includes(r.id);
    const size = r.hub ? 19 : 15;

    const icon = L.divIcon({
      className: 'gcp-pin-wrap',
      html: `<div class="gcp-pin ${r.hub ? 'hub' : ''} ${isSelected ? 'selected' : ''}" style="--pin-color:${color}"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });

    L.marker([r.lat, r.lng], { icon })
      .bindTooltip(`Region · ${r.id} (${r.city})`, {
        direction: 'top',
        offset: [0, -10],
        className: 'noc-tooltip'
      })
      .on('click', () => handleRegionClick(r.id))
      .addTo(regionMarkersLayer);
  }
}

function renderDcMarkers() {
  dcMarkersLayer.clearLayers();
  if (!showDcs) return;

  for (const dc of GOOGLE_DATA_CENTERS) {
    if (!matchesItemFilter(dc, `${dc.status} ${dc.siteType} ${dc.pairedRegion || ''}`)) continue;
    const isDev = dc.status === 'In Development';
    const isSelected = selected.type === 'dc' && selected.id === dc.id;

    const icon = L.divIcon({
      className: 'gcp-pin-wrap',
      html: `<div class="dc-pin ${isDev ? 'dev' : ''} ${isSelected ? 'selected' : ''}"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });

    L.marker([dc.lat, dc.lng], { icon })
      .bindTooltip(`DC · ${dc.name} (${dc.status})`, {
        direction: 'top',
        offset: [0, -9],
        className: 'noc-tooltip'
      })
      .on('click', () => {
        selected = { type: 'dc', id: dc.id };
        renderAllMapLayers();
        renderInspector();
      })
      .addTo(dcMarkersLayer);
  }
}

function renderMeasureLine() {
  measureLayer.clearLayers();
  const banner = document.getElementById('measure-banner');
  const text = document.getElementById('measure-text');

  if (!measureMode && measurePair.length === 0) {
    banner.classList.add('hidden');
    return;
  }

  banner.classList.remove('hidden');

  if (measurePair.length === 0) {
    text.textContent = 'Click Cloud Region A on the map to measure conceptual fiber RTT.';
    return;
  }
  if (measurePair.length === 1) {
    text.innerHTML = `Origin: <strong class="mono">${esc(measurePair[0])}</strong> — now click Region B.`;
    return;
  }

  const a = regionById[measurePair[0]];
  const b = regionById[measurePair[1]];
  if (!a || !b) return;

  const km = Math.round(haversineKm(a, b));
  const mi = Math.round(km * 0.621371);
  const rtt = estimateFiberRttMs(a, b);
  const tip = rtt < 25
    ? 'Great for dual-region / low-latency sync.'
    : rtt < 80
      ? 'Consider caching or async replication.'
      : 'Pair with Cloud CDN & multi-region replicas.';

  text.innerHTML =
    `<strong class="mono">${esc(a.id)}</strong> ↔ <strong class="mono">${esc(b.id)}</strong> · ` +
    `<strong>~${rtt} ms</strong> RTT (${km.toLocaleString()} km / ${mi.toLocaleString()} mi) — ${tip}`;

  L.polyline(buildGeodesicPoints([a.lat, a.lng], [b.lat, b.lng], 32), {
    color: '#fbbc05',
    weight: 3,
    opacity: 0.92,
    interactive: false
  }).addTo(measureLayer);
}

function handleRegionClick(id) {
  selected = { type: 'region', id };
  if (measureMode) {
    if (measurePair.length >= 2) measurePair = [id];
    else if (!measurePair.includes(id)) measurePair.push(id);
    renderMeasureLine();
  }
  renderAllMapLayers();
  renderInspector();
}

function renderAllMapLayers() {
  renderBackbone();
  renderCables();
  renderPairConnectors();
  renderDcMarkers();
  renderRegionMarkers();
  renderMeasureLine();
}

/* ========================
 * UNIFIED INSPECTOR
 * ======================== */
function renderSyncStatus() {
  const dot = document.getElementById('sync-dot');
  const label = document.getElementById('sync-label');
  if (atlasState.mode === 'firebase') {
    dot.className = 'sync-dot';
    label.textContent = 'Live Atlas Sync';
  } else {
    dot.className = 'sync-dot local';
    label.textContent = 'Local Preview';
  }
}

function renderBookmarkBtn(itemId) {
  const bmBtn = document.getElementById('ins-bookmark-btn');
  const saved = atlasState.bookmarks.includes(itemId);
  bmBtn.textContent = saved ? '★ Saved' : '☆ Save';
  bmBtn.classList.toggle('saved', saved);
  bmBtn.setAttribute('aria-pressed', String(saved));
}

function renderInspector() {
  const badgeEl = document.getElementById('ins-badge');
  const statusEl = document.getElementById('ins-status');
  const titleEl = document.getElementById('ins-title');
  const subEl = document.getElementById('ins-subtitle');
  const noteEl = document.getElementById('ins-note');
  const dynamicEl = document.getElementById('ins-dynamic');
  const docLink = document.getElementById('ins-doc-link');

  renderBookmarkBtn(selected.id);

  if (selected.type === 'dc') {
    const dc = dcById[selected.id] || GOOGLE_DATA_CENTERS[0];
    const cont = CONTINENTS[dc.continent];
    badgeEl.textContent = dc.siteType;
    statusEl.textContent = dc.status;
    statusEl.className = `status-badge ${dc.status === 'In Development' ? 'dev' : ''}`;
    statusEl.classList.remove('hidden');
    titleEl.textContent = dc.name;
    subEl.textContent = `${dc.city}, ${dc.country} · ${cont ? cont.label : dc.continent}`;
    noteEl.textContent = dc.highlight;
    docLink.href = 'https://datacenters.google/locations/';
    docLink.textContent = 'Google DC Locations ↗';

    const paired = dc.pairedRegion ? regionById[dc.pairedRegion] : null;
    dynamicEl.innerHTML = `
      <div class="panel-block">
        <div class="block-head">
          <h3>Paired Cloud Region</h3>
          <span class="mono-muted">City centroid only</span>
        </div>
        ${paired ? `
          <button class="link-row" type="button" data-goto-region="${esc(paired.id)}">
            <span>● <strong class="mono">${esc(paired.id)}</strong> <span style="color:var(--text-muted);">${esc(paired.city)}</span></span>
            <span class="rtt-ms">Inspect →</span>
          </button>
        ` : `<p class="zone-tip">Standalone publicly disclosed Google campus / metro site (not paired 1:1 with a region in this core 21-region set).</p>`}
      </div>
      <div class="panel-block">
        <div class="block-head">
          <h3>Location Privacy Note</h3>
        </div>
        <p class="zone-tip" style="margin-top:0;">Pins show approximate metro/city centers only. Exact street addresses and internal rack/cluster maps are not published or plotted.</p>
      </div>
    `;
    dynamicEl.querySelector('[data-goto-region]')?.addEventListener('click', (e) => {
      const targetId = e.currentTarget.dataset.gotoRegion;
      selected = { type: 'region', id: targetId };
      const r = regionById[targetId];
      if (r) map.flyTo([r.lat, r.lng], Math.max(map.getZoom(), 4), { duration: 0.7 });
      renderAllMapLayers();
      renderInspector();
    });
    renderNotes(dc.id);
    return;
  }

  if (selected.type === 'cable') {
    const cable = cableById[selected.id] || SUBSEA_CABLES[0];
    badgeEl.textContent = 'Subsea / Hybrid Cable';
    statusEl.textContent = cable.status;
    statusEl.className = `status-badge ${cable.status === 'In Development' ? 'dev' : ''}`;
    statusEl.classList.remove('hidden');
    titleEl.textContent = cable.name;
    subEl.textContent = cable.routeSummary;
    noteEl.textContent = cable.note;
    docLink.href = 'https://cloud.google.com/blog/products/infrastructure';
    docLink.textContent = 'Infra Blog ↗';

    dynamicEl.innerHTML = `
      <div class="panel-block">
        <div class="block-head">
          <h3>All Named Cables (${SUBSEA_CABLES.length})</h3>
          <span class="mono-muted">Conceptual paths</span>
        </div>
        <div class="link-list">
          ${SUBSEA_CABLES.map((c) => `
            <button class="link-row ${c.id === cable.id ? 'active' : ''}" type="button" data-goto-cable="${esc(c.id)}">
              <span style="display:inline-flex;align-items:center;gap:8px;">
                <span style="width:10px;height:3px;border-radius:2px;background:${c.color};display:inline-block;"></span>
                <strong>${esc(c.name)}</strong>
              </span>
              <span class="mono-muted">${esc(c.status)}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
    dynamicEl.querySelectorAll('[data-goto-cable]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selected = { type: 'cable', id: btn.dataset.gotoCable };
        showCables = true;
        document.getElementById('toggle-cables-btn').classList.add('active');
        renderAllMapLayers();
        renderInspector();
      });
    });
    renderNotes(cable.id);
    return;
  }

  // Default: Cloud Region
  const r = regionById[selected.id] || GCP_REGIONS[0];
  const cont = CONTINENTS[r.continent];
  badgeEl.textContent = cont ? cont.label : r.continent;
  statusEl.textContent = 'Core Hub';
  statusEl.className = 'status-badge hub';
  statusEl.classList.toggle('hidden', !r.hub);
  titleEl.textContent = r.id;
  subEl.textContent = `${r.city}, ${r.country}`;
  noteEl.textContent = r.note;
  docLink.href = 'https://cloud.google.com/compute/docs/regions-zones';
  docLink.textContent = 'GCP Regions Docs ↗';

  const pairedDcs = GOOGLE_DATA_CENTERS.filter((d) => d.pairedRegion === r.id);
  const others = GCP_REGIONS
    .filter((o) => o.id !== r.id)
    .map((o) => ({ region: o, rtt: estimateFiberRttMs(r, o) }))
    .sort((a, b) => a.rtt - b.rtt);
  const picks = [...others.slice(0, 3), others[others.length - 1]].filter(Boolean);

  dynamicEl.innerHTML = `
    <div class="panel-block">
      <div class="block-head">
        <h3>Standard Zones</h3>
        <span class="mono-muted">${r.zones.length} zones</span>
      </div>
      <div class="zone-grid" id="ins-zones">
        ${r.zones.map((z) => `<button class="zone-card" type="button" data-zone="${esc(z)}">${esc(z)}</button>`).join('')}
      </div>
      <p class="zone-tip" id="zone-tip">Tap a zone to see how failure domains isolate outages.</p>
    </div>

    ${pairedDcs.length ? `
      <div class="panel-block">
        <div class="block-head">
          <h3>Nearby Public DC Sites</h3>
          <span class="mono-muted">${pairedDcs.length} linked</span>
        </div>
        <div class="link-list">
          ${pairedDcs.map((d) => `
            <button class="link-row" type="button" data-goto-dc="${esc(d.id)}">
              <span>◆ <strong>${esc(d.name)}</strong> <span style="color:var(--text-muted);font-size:0.74rem;">${esc(d.status)}</span></span>
              <span class="rtt-ms">View →</span>
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div class="panel-block">
      <div class="block-head">
        <h3>Quick RTT from <span class="mono">${esc(r.id)}</span></h3>
        <span class="mono-muted">Conceptual est.</span>
      </div>
      <div class="rtt-list">
        ${picks.map((p) => `
          <div class="rtt-row" data-jump="${esc(p.region.id)}" title="Click to draw RTT arc">
            <span><strong class="mono">${esc(p.region.id)}</strong> <span style="color:var(--text-muted);font-size:0.74rem;">${esc(p.region.city)}</span></span>
            <span class="rtt-ms">~${p.rtt} ms</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  dynamicEl.querySelectorAll('[data-zone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dynamicEl.querySelectorAll('.zone-card').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('zone-tip').innerHTML =
        `<strong class="mono">${esc(btn.dataset.zone)}</strong> is a single failure domain (independent power, cooling &amp; networking) inside <strong class="mono">${esc(r.id)}</strong>.`;
    });
  });

  dynamicEl.querySelectorAll('[data-goto-dc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dcId = btn.dataset.gotoDc;
      selected = { type: 'dc', id: dcId };
      const dc = dcById[dcId];
      if (dc) map.flyTo([dc.lat, dc.lng], Math.max(map.getZoom(), 5), { duration: 0.7 });
      renderAllMapLayers();
      renderInspector();
    });
  });

  dynamicEl.querySelectorAll('[data-jump]').forEach((row) => {
    row.addEventListener('click', () => {
      measurePair = [r.id, row.dataset.jump];
      measureMode = true;
      document.getElementById('toggle-measure-btn').classList.add('active');
      renderMeasureLine();
      renderRegionMarkers();
    });
  });

  renderNotes(r.id);
}

function renderNotes(entityId) {
  const list = (atlasState.notes || [])
    .filter((n) => n.regionId === entityId)
    .sort((a, b) => (Number(b.upvotes) || 0) - (Number(a.upvotes) || 0));

  const upvoted = getUpvotedNotesMap();
  const container = document.getElementById('notes-list');

  if (!list.length) {
    container.innerHTML = `<p class="zone-tip">No notes for <span class="mono">${esc(entityId)}</span> yet — drop your first takeaway above.</p>`;
    return;
  }

  container.innerHTML = list.map((n) => `
    <article class="note-card">
      <div class="note-card-top">
        <span class="cat-tag">${esc(n.category)}</span>
        <span style="font-size:0.72rem;color:var(--text-muted);">${esc(n.author)}</span>
      </div>
      <p class="note-body">${esc(n.text)}</p>
      <div class="note-foot">
        <button class="mini-btn ${upvoted[n.id] ? 'active' : ''}" type="button" data-note-vote="${esc(n.id)}">▲ ${Number(n.upvotes) || 0}</button>
        <button class="mini-btn del" type="button" data-note-del="${esc(n.id)}">Delete</button>
      </div>
    </article>
  `).join('');

  container.querySelectorAll('[data-note-vote]').forEach((btn) => {
    btn.addEventListener('click', () => store.toggleNoteUpvote(btn.dataset.noteVote));
  });
  container.querySelectorAll('[data-note-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Delete this note?')) return;
      await store.deleteNote(btn.dataset.noteDel);
      showToast('Note deleted');
    });
  });
}

/* ========================
 * HIERARCHY MODAL
 * ======================== */
const hierarchyModal = document.getElementById('hierarchy-modal');
const hierarchyStack = document.getElementById('hierarchy-stack');
const hierarchyDetail = document.getElementById('hierarchy-detail');

function renderHierarchy(activeIdx = 0) {
  hierarchyStack.innerHTML = HIERARCHY_LAYERS.map((l, i) => `
    <button class="layer-btn ${i === activeIdx ? 'active' : ''}" type="button" style="--layer-color:${l.color}" data-layer="${i}">
      ${esc(l.level)}
    </button>
  `).join('');

  const cur = HIERARCHY_LAYERS[activeIdx];
  hierarchyDetail.innerHTML =
    `<div style="color:${cur.color};font-weight:700;margin-bottom:4px;">${esc(cur.level)}</div>` +
    `<p style="margin-bottom:6px;">${esc(cur.summary)}</p>` +
    `<div class="mono-muted">Examples: ${esc(cur.example)}</div>`;

  hierarchyStack.querySelectorAll('[data-layer]').forEach((btn) => {
    btn.addEventListener('click', () => renderHierarchy(Number(btn.dataset.layer)));
  });
}

document.getElementById('open-hierarchy-btn').addEventListener('click', () => {
  renderHierarchy(0);
  hierarchyModal.classList.add('open');
});
document.getElementById('close-hierarchy-btn').addEventListener('click', () => hierarchyModal.classList.remove('open'));
hierarchyModal.addEventListener('click', (e) => {
  if (e.target === hierarchyModal) hierarchyModal.classList.remove('open');
});

/* ========================
 * CONTROLS & FORM EVENTS
 * ======================== */
document.getElementById('brand-stats').textContent =
  `${GCP_REGIONS.length} Regions · ${GOOGLE_DATA_CENTERS.length} DC Sites · ${SUBSEA_CABLES.length} Subsea Cables`;

document.getElementById('region-search').addEventListener('input', (e) => {
  searchQuery = e.target.value.trim();
  renderAllMapLayers();
});

document.querySelectorAll('[data-continent]').forEach((btn) => {
  btn.addEventListener('click', () => {
    continentFilter = btn.dataset.continent;
    document.querySelectorAll('[data-continent]').forEach((b) => b.classList.toggle('active', b === btn));
    renderAllMapLayers();
  });
});

document.getElementById('toggle-regions-btn').addEventListener('click', (e) => {
  showRegions = !showRegions;
  e.currentTarget.classList.toggle('active', showRegions);
  renderAllMapLayers();
});

document.getElementById('toggle-dcs-btn').addEventListener('click', (e) => {
  showDcs = !showDcs;
  e.currentTarget.classList.toggle('active', showDcs);
  renderAllMapLayers();
});

document.getElementById('toggle-cables-btn').addEventListener('click', (e) => {
  showCables = !showCables;
  e.currentTarget.classList.toggle('active', showCables);
  renderAllMapLayers();
});

document.getElementById('toggle-backbone-btn').addEventListener('click', (e) => {
  showBackbone = !showBackbone;
  e.currentTarget.classList.toggle('active', showBackbone);
  renderBackbone();
});

document.getElementById('toggle-measure-btn').addEventListener('click', (e) => {
  measureMode = !measureMode;
  if (!measureMode) measurePair = [];
  e.currentTarget.classList.toggle('active', measureMode);
  renderMeasureLine();
  renderRegionMarkers();
});

document.getElementById('clear-measure-btn').addEventListener('click', () => {
  measurePair = [];
  renderMeasureLine();
  renderRegionMarkers();
});

document.getElementById('ins-bookmark-btn').addEventListener('click', async () => {
  const saved = await store.toggleBookmark(selected.id);
  showToast(saved ? `Saved ${selected.id}` : `Removed ${selected.id}`);
});

document.getElementById('note-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const authorEl = document.getElementById('note-author');
  const textEl = document.getElementById('note-text');
  const catEl = document.getElementById('note-category');
  const author = authorEl.value.trim() || getSavedName() || 'Explorer';
  setSavedName(author);

  try {
    await store.addNote({
      regionId: selected.id,
      author,
      category: catEl.value,
      text: textEl.value.trim()
    });
    textEl.value = '';
    showToast(`Saved note on ${selected.id}, ${author}!`);
  } catch (err) {
    showToast(err.message || 'Could not save note');
  }
});

/* ========================
 * BOOTSTRAP
 * ======================== */
document.getElementById('note-author').value = getSavedName();
renderAllMapLayers();
renderInspector();

createAtlasStore((nextState) => {
  atlasState = nextState;
  renderSyncStatus();
  renderAllMapLayers();
  renderInspector();
}).then((created) => {
  store = created;
});
