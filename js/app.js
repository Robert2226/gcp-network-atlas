import {
  BACKBONE_ROUTES,
  CONTINENTS,
  GCP_REGIONS,
  HIERARCHY_LAYERS,
  estimateFiberRttMs,
  haversineKm
} from './gcp-data.js';
import {
  createAtlasStore,
  getSavedName,
  getUpvotedNotesMap,
  setSavedName
} from './atlas-store.js';
import { buildQuizQuestions } from './atlas-quiz.js';

const regionById = Object.fromEntries(GCP_REGIONS.map((r) => [r.id, r]));

let store = null;
let atlasState = {
  mode: 'local',
  notes: [],
  scores: [],
  bookmarks: []
};

let selectedRegionId = 'us-west1';
let continentFilter = 'ALL';
let searchQuery = '';
let showBackbone = true;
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
  maxZoom: 8,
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
const markersLayer = L.layerGroup().addTo(map);
const measureLayer = L.layerGroup().addTo(map);

function buildGeodesicPoints(a, b, steps = 28) {
  const pts = [];
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;

  const lat1 = toRad(a.lat);
  const lng1 = toRad(a.lng);
  const lat2 = toRad(b.lat);
  const lng2 = toRad(b.lng);

  const d = 2 * Math.asin(Math.sqrt(
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2
  ));

  if (d === 0) return [[a.lat, a.lng], [b.lat, b.lng]];

  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
    const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    let lng = toDeg(Math.atan2(y, x));
    // Prevent horizontal world-wrap zigzags inside a single segment
    if (i > 0) {
      const prevLng = pts[i - 1][1];
      while (lng - prevLng > 180) lng -= 360;
      while (prevLng - lng > 180) lng += 360;
    }
    pts.push([lat, lng]);
  }
  return pts;
}

function renderBackbone() {
  backboneLayer.clearLayers();
  if (!showBackbone) return;

  for (const [idA, idB] of BACKBONE_ROUTES) {
    const a = regionById[idA];
    const b = regionById[idB];
    if (!a || !b) continue;
    const pts = buildGeodesicPoints(a, b, 24);
    L.polyline(pts, {
      color: '#38bdf8',
      weight: 1.4,
      opacity: 0.38,
      dashArray: '4 6',
      interactive: false
    }).addTo(backboneLayer);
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
    text.textContent = 'Click Region A on the map to measure conceptual fiber RTT.';
    return;
  }
  if (measurePair.length === 1) {
    text.innerHTML = `Origin: <strong class="mono">${esc(measurePair[0])}</strong> — now click Region B on the map.`;
    return;
  }

  const a = regionById[measurePair[0]];
  const b = regionById[measurePair[1]];
  if (!a || !b) return;

  const km = Math.round(haversineKm(a, b));
  const mi = Math.round(km * 0.621371);
  const rtt = estimateFiberRttMs(a, b);
  const tip = rtt < 25
    ? 'Great for tight sync services / dual-region.'
    : rtt < 80
      ? 'Use caching or async replication across regions.'
      : 'Use Cloud CDN & multi-region read replicas near users.';

  text.innerHTML =
    `<strong class="mono">${esc(a.id)}</strong> ↔ <strong class="mono">${esc(b.id)}</strong> · ` +
    `<strong>~${rtt} ms</strong> RTT (${km.toLocaleString()} km / ${mi.toLocaleString()} mi) — ${tip}`;

  const pts = buildGeodesicPoints(a, b, 32);
  L.polyline(pts, {
    color: '#fbbc05',
    weight: 3,
    opacity: 0.9,
    interactive: false
  }).addTo(measureLayer);
}

function matchesFilter(r) {
  if (continentFilter === 'SAVED' && !atlasState.bookmarks.includes(r.id)) return false;
  if (continentFilter !== 'ALL' && continentFilter !== 'SAVED' && r.continent !== continentFilter) return false;
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    const hay = `${r.id} ${r.city} ${r.country} ${r.zones.join(' ')}`.toLowerCase();
    return hay.includes(q);
  }
  return true;
}

function renderMarkers() {
  markersLayer.clearLayers();
  const visible = GCP_REGIONS.filter(matchesFilter);

  for (const r of visible) {
    const color = CONTINENTS[r.continent]?.color || '#4285f4';
    const isSelected = r.id === selectedRegionId || measurePair.includes(r.id);
    const size = r.hub ? 20 : 16;

    const icon = L.divIcon({
      className: 'gcp-pin-wrap',
      html: `<div class="gcp-pin ${r.hub ? 'hub' : ''} ${isSelected ? 'selected' : ''}" style="--pin-color:${color}"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });

    const marker = L.marker([r.lat, r.lng], { icon })
      .bindTooltip(`${r.id} · ${r.city}`, {
        direction: 'top',
        offset: [0, -10],
        className: 'noc-tooltip'
      })
      .on('click', () => handleRegionClick(r.id));

    marker.addTo(markersLayer);
  }
}

function handleRegionClick(id) {
  selectedRegionId = id;
  if (measureMode) {
    if (measurePair.length >= 2) measurePair = [id];
    else if (!measurePair.includes(id)) measurePair.push(id);
    renderMeasureLine();
  }
  renderMarkers();
  renderInspector();
}

/* ========================
 * INSPECTOR & STUDY NOTES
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

function renderInspector() {
  const r = regionById[selectedRegionId] || GCP_REGIONS[0];
  const cont = CONTINENTS[r.continent];
  const saved = atlasState.bookmarks.includes(r.id);

  document.getElementById('ins-continent').textContent = cont ? cont.label : r.continent;
  document.getElementById('ins-hub').classList.toggle('hidden', !r.hub);
  document.getElementById('ins-code').textContent = r.id;
  document.getElementById('ins-city').textContent = `${r.city}, ${r.country}`;
  document.getElementById('ins-note').textContent = r.note;
  document.getElementById('ins-zone-count').textContent = `${r.zones.length} zones`;
  document.getElementById('ins-rtt-from').textContent = r.id;

  const bmBtn = document.getElementById('ins-bookmark-btn');
  bmBtn.textContent = saved ? '★ Saved' : '☆ Save';
  bmBtn.classList.toggle('saved', saved);
  bmBtn.setAttribute('aria-pressed', String(saved));

  // Standard Zones
  const zonesEl = document.getElementById('ins-zones');
  zonesEl.innerHTML = r.zones.map((z) =>
    `<button class="zone-card" type="button" data-zone="${esc(z)}">${esc(z)}</button>`
  ).join('');
  zonesEl.querySelectorAll('[data-zone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      zonesEl.querySelectorAll('.zone-card').forEach((b) => b.classList.toggle('active', b === btn));
      document.getElementById('zone-tip').innerHTML =
        `<strong class="mono">${esc(btn.dataset.zone)}</strong> is a single failure domain (independent power, cooling &amp; networking) inside <strong class="mono">${esc(r.id)}</strong>.`;
    });
  });

  // Quick RTT peers (nearest 3 + farthest 1)
  const others = GCP_REGIONS
    .filter((o) => o.id !== r.id)
    .map((o) => ({ region: o, rtt: estimateFiberRttMs(r, o) }))
    .sort((a, b) => a.rtt - b.rtt);
  const picks = [...others.slice(0, 3), others[others.length - 1]].filter(Boolean);

  const rttList = document.getElementById('ins-rtt-list');
  rttList.innerHTML = picks.map((p) => `
    <div class="rtt-row" data-jump="${esc(p.region.id)}" title="Click to inspect & draw route">
      <span><strong class="mono">${esc(p.region.id)}</strong> <span style="color:var(--text-muted);font-size:0.74rem;">${esc(p.region.city)}</span></span>
      <span class="rtt-ms">~${p.rtt} ms</span>
    </div>
  `).join('');
  rttList.querySelectorAll('[data-jump]').forEach((row) => {
    row.addEventListener('click', () => {
      measurePair = [r.id, row.dataset.jump];
      measureMode = true;
      document.getElementById('toggle-measure-btn').classList.add('active');
      renderMeasureLine();
      renderMarkers();
    });
  });

  renderNotes(r.id);
}

function renderNotes(regionId) {
  const list = (atlasState.notes || [])
    .filter((n) => n.regionId === regionId)
    .sort((a, b) => (Number(b.upvotes) || 0) - (Number(a.upvotes) || 0));

  const upvoted = getUpvotedNotesMap();
  const container = document.getElementById('notes-list');

  if (!list.length) {
    container.innerHTML = `<p class="zone-tip">No study notes for <span class="mono">${esc(regionId)}</span> yet — add your first takeaway above.</p>`;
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
      if (!confirm('Delete this study note?')) return;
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
 * QUIZ MODAL
 * ======================== */
const quizModal = document.getElementById('quiz-modal');
const quizStage = document.getElementById('quiz-stage');
const scoreListEl = document.getElementById('score-list');
const quizNameInput = document.getElementById('quiz-player-name');

let quizMode = 'region';
let quizQuestions = [];
let quizIdx = 0;
let quizCorrect = 0;

function renderLeaderboard() {
  const scores = atlasState.scores || [];
  if (!scores.length) {
    scoreListEl.innerHTML = '<li class="score-row"><span>No scores yet — run a quiz!</span></li>';
    return;
  }
  scoreListEl.innerHTML = scores.slice(0, 8).map((s, i) => `
    <li class="score-row">
      <span><strong>#${i + 1}</strong> ${esc(s.name)} <span style="color:var(--text-muted);">(${esc(s.mode)})</span></span>
      <span class="mono" style="color:var(--cyan);font-weight:600;">${esc(s.score)}</span>
    </li>
  `).join('');
}

function startQuiz() {
  quizQuestions = buildQuizQuestions(quizMode, 5);
  quizIdx = 0;
  quizCorrect = 0;
  renderQuizQuestion();
}

function renderQuizQuestion() {
  if (quizIdx >= quizQuestions.length) {
    const score = quizCorrect * 200;
    const player = quizNameInput.value.trim() || getSavedName() || 'Net Engineer';
    setSavedName(player);
    quizStage.innerHTML = `
      <div class="quiz-q">Run complete! ${esc(player)} scored <span class="mono" style="color:var(--cyan);">${score}</span> (${quizCorrect}/${quizQuestions.length} right)</div>
      <button class="submit-btn" type="button" id="quiz-retry-btn">Play Again</button>
    `;
    document.getElementById('quiz-retry-btn').addEventListener('click', startQuiz);
    store.saveScore({ name: player, score, correct: quizCorrect, total: quizQuestions.length, mode: quizMode });
    showToast(`Logged ${score} pts for ${player}!`);
    return;
  }

  const q = quizQuestions[quizIdx];
  quizStage.innerHTML = `
    <div class="mono-muted" style="margin-bottom:6px;">Question ${quizIdx + 1} / ${quizQuestions.length}</div>
    <div class="quiz-q">${esc(q.prompt)}</div>
    <div class="quiz-options">
      ${q.options.map((opt, i) => {
        const label = typeof opt === 'string' ? opt : opt.label;
        return `<button class="quiz-opt" type="button" data-opt="${i}">${esc(label)}</button>`;
      }).join('')}
    </div>
    <div class="quiz-feedback" id="quiz-feedback"></div>
  `;

  quizStage.querySelectorAll('[data-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.opt);
      const chosen = q.options[idx];
      const isRight = typeof chosen === 'string' ? chosen === q.answer : Boolean(chosen.correct);

      quizStage.querySelectorAll('[data-opt]').forEach((b, bi) => {
        b.disabled = true;
        const optVal = q.options[bi];
        const ok = typeof optVal === 'string' ? optVal === q.answer : Boolean(optVal.correct);
        if (ok) b.classList.add('correct');
        else if (bi === idx) b.classList.add('wrong');
      });

      if (isRight) quizCorrect += 1;
      document.getElementById('quiz-feedback').innerHTML =
        `<strong>${isRight ? 'Correct!' : 'Not quite.'}</strong> ${esc(q.explain || `Answer: ${q.answer}`)} ` +
        `<button class="mini-btn active" type="button" id="quiz-next-btn" style="margin-left:8px;">Next →</button>`;
      document.getElementById('quiz-next-btn').addEventListener('click', () => {
        quizIdx += 1;
        renderQuizQuestion();
      });
    });
  });
}

document.getElementById('open-quiz-btn').addEventListener('click', () => {
  quizNameInput.value = getSavedName();
  renderLeaderboard();
  startQuiz();
  quizModal.classList.add('open');
});
document.getElementById('close-quiz-btn').addEventListener('click', () => quizModal.classList.remove('open'));
quizModal.addEventListener('click', (e) => {
  if (e.target === quizModal) quizModal.classList.remove('open');
});
document.querySelectorAll('[data-qmode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    quizMode = btn.dataset.qmode;
    document.querySelectorAll('[data-qmode]').forEach((b) => b.classList.toggle('active', b === btn));
    startQuiz();
  });
});

/* ========================
 * CONTROLS & FORM EVENTS
 * ======================== */
document.getElementById('region-search').addEventListener('input', (e) => {
  searchQuery = e.target.value.trim();
  renderMarkers();
});

document.querySelectorAll('[data-continent]').forEach((btn) => {
  btn.addEventListener('click', () => {
    continentFilter = btn.dataset.continent;
    document.querySelectorAll('[data-continent]').forEach((b) => b.classList.toggle('active', b === btn));
    renderMarkers();
  });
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
  renderMarkers();
});

document.getElementById('clear-measure-btn').addEventListener('click', () => {
  measurePair = [];
  renderMeasureLine();
  renderMarkers();
});

document.getElementById('ins-bookmark-btn').addEventListener('click', async () => {
  const saved = await store.toggleBookmark(selectedRegionId);
  showToast(saved ? `Saved ${selectedRegionId}` : `Removed ${selectedRegionId} from saved`);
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
      regionId: selectedRegionId,
      author,
      category: catEl.value,
      text: textEl.value.trim()
    });
    textEl.value = '';
    showToast(`Saved note on ${selectedRegionId}, ${author}!`);
  } catch (err) {
    showToast(err.message || 'Could not save note');
  }
});

/* ========================
 * BOOTSTRAP
 * ======================== */
document.getElementById('note-author').value = getSavedName();
renderBackbone();
renderMarkers();
renderInspector();

createAtlasStore((nextState) => {
  atlasState = nextState;
  renderSyncStatus();
  renderMarkers();
  renderInspector();
  renderLeaderboard();
}).then((created) => {
  store = created;
});
