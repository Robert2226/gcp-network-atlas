import { createSnowEngine } from './snow-launch.js';
import { celebrate, getSavedName, setSavedName, showToast } from './feedback.js';
import { createStore, getMyReactionsMap, getMyVotesMap, parseTimeToMinutes } from './store.js';
import { createHalfDomeGame } from './game-halfdome.js';

const TARGET_TIME = new Date('2026-12-30T05:30:00-08:00').getTime();

const REACTION_META = [
  { key: 'heart', emoji: '❤️', label: 'Love' },
  { key: 'snow', emoji: '❄️', label: 'Snowy' },
  { key: 'tree', emoji: '🎄', label: 'Festive' },
  { key: 'hands', emoji: '🙌', label: 'Count me in' }
];

const WMO_MAP = {
  0: ['Clear sky', 'sun'], 1: ['Mainly clear', 'sun'], 2: ['Partly cloudy', 'cloud'],
  3: ['Overcast', 'cloud'], 45: ['Valley fog', 'cloud'], 48: ['Rime fog', 'cloud'],
  51: ['Light drizzle', 'rain'], 53: ['Drizzle', 'rain'], 55: ['Dense drizzle', 'rain'],
  61: ['Light rain', 'rain'], 63: ['Rain', 'rain'], 65: ['Heavy rain', 'rain'],
  66: ['Freezing rain', 'snow'], 67: ['Heavy freezing rain', 'snow'],
  71: ['Light snow', 'snow'], 73: ['Snowing', 'snow'], 75: ['Heavy snow', 'snow'],
  77: ['Snow grains', 'snow'], 80: ['Rain showers', 'rain'], 81: ['Showers', 'rain'],
  82: ['Heavy showers', 'rain'], 85: ['Snow showers', 'snow'], 86: ['Heavy snow showers', 'snow'],
  95: ['Thunderstorm', 'cloud']
};

const WEATHER_ICONS = {
  sun: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  cloud: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>',
  rain: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 13v8M8 13v8M12 15v8M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"/></svg>',
  snow: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"/><path d="M8 16h.01M8 20h.01M12 18h.01M12 22h.01M16 16h.01M16 20h.01"/></svg>'
};

function esc(str) {
  return String(str || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function formatClock(isoString) {
  if (!isoString) return '--';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

/* ========================
 * SNOW LAUNCH CONTROLS
 * ======================== */
const snowEngine = createSnowEngine(document.getElementById('snow-canvas'));
const replaySnowBtn = document.getElementById('replay-snow-btn');
const toggleSnowBtn = document.getElementById('toggle-snow-btn');

function syncSnowButtonLabel() {
  toggleSnowBtn.textContent = snowEngine.isPaused() ? 'Resume Snow' : 'Pause Snow';
}
syncSnowButtonLabel();

replaySnowBtn.addEventListener('click', () => {
  snowEngine.triggerLaunch();
  syncSnowButtonLabel();
  showToast('Fresh Yosemite snow flurry!', 'celebrate');
});

toggleSnowBtn.addEventListener('click', () => {
  snowEngine.setPaused(!snowEngine.isPaused());
  syncSnowButtonLabel();
});

/* ========================
 * COUNTDOWN & LIVE WEATHER
 * ======================== */
function updateCountdown() {
  const diff = TARGET_TIME - Date.now();
  const body = document.getElementById('countdown-body');
  if (diff <= 0) {
    body.innerHTML = '<div class="cd-live-msg">It’s Yosemite Day! Have the best time.</div>';
    return;
  }
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const elDays = document.getElementById('cd-days');
  if (!elDays) return;
  elDays.textContent = d;
  document.getElementById('cd-hours').textContent = pad(h);
  document.getElementById('cd-mins').textContent = pad(m);
  document.getElementById('cd-secs').textContent = pad(s);
}
updateCountdown();
setInterval(updateCountdown, 1000);

async function loadWeather() {
  try {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=37.7456&longitude=-119.5936&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FLos_Angeles';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Weather unavailable');
    const data = await res.json();
    const cur = data.current || {};
    const daily = data.daily || {};
    const wmo = WMO_MAP[cur.weather_code] || ['Mountain weather', 'cloud'];

    document.getElementById('wx-temp').textContent = `${Math.round(cur.temperature_2m)}°F`;
    document.getElementById('wx-desc').textContent = `${wmo[0]} · Feels ${Math.round(cur.apparent_temperature)}°`;
    document.getElementById('wx-icon').innerHTML = WEATHER_ICONS[wmo[1]] || WEATHER_ICONS.cloud;

    const hi = daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[0]) : '--';
    const lo = daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[0]) : '--';
    const precip = daily.precipitation_probability_max ? daily.precipitation_probability_max[0] : null;
    const wind = cur.wind_speed_10m !== undefined ? Math.round(cur.wind_speed_10m) : '--';
    const sunsetStr = daily.sunset ? formatClock(daily.sunset[0]) : '--';

    document.getElementById('wx-meta').innerHTML =
      `<span>High / Low: <strong>${hi}° / ${lo}°</strong></span>` +
      `<span>Wind: <strong>${wind} mph</strong></span>` +
      (precip !== null ? `<span>Precip: <strong>${precip}%</strong></span>` : '') +
      `<span>Sunset: <strong>${esc(sunsetStr)}</strong></span>`;
  } catch {
    document.getElementById('wx-desc').textContent = 'Check NOAA Weather link below';
    document.getElementById('wx-updated').textContent = 'Offline';
  }
}
loadWeather();

/* ========================
 * SMOOTH POSTCARD SCROLLING
 * ======================== */
document.querySelectorAll('[data-scroll-to]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.querySelector(btn.dataset.scrollTo);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

/* ========================
 * APP STATE & RENDERING
 * ======================== */
let store = null;
let appState = {
  mode: 'local',
  ideas: [],
  comments: [],
  gear: [],
  broadcast: null,
  photoAlbumUrl: '',
  scores: []
};
let sortMode = 'schedule';

const syncDot = document.getElementById('sync-dot');
const syncLabel = document.getElementById('sync-label');
const cardsList = document.getElementById('cards-list');
const commentsList = document.getElementById('comments-list');
const gearList = document.getElementById('gear-list');
const readinessProgress = document.getElementById('readiness-progress');
const scoreListEl = document.getElementById('score-list');

function renderSyncStatus() {
  if (appState.mode === 'firebase') {
    syncDot.className = 'sync-dot';
    syncLabel.textContent = 'Live Family Sync';
  } else {
    syncDot.className = 'sync-dot local';
    syncLabel.textContent = 'Interactive Preview (Local)';
  }
}

function renderBroadcast() {
  const b = appState.broadcast || {};
  document.getElementById('broadcast-text').textContent =
    b.message || 'Roll-out set for Wed, Dec 30 at 5:30 AM from Ripon!';
  document.getElementById('broadcast-author').textContent =
    b.author ? `— ${b.author}` : '';
}

function renderPhotoButton() {
  const label = document.getElementById('trip-photos-label');
  const openLink = document.getElementById('photos-open-link');
  const urlInput = document.getElementById('photos-url-input');
  const url = appState.photoAlbumUrl || '';
  if (url) {
    label.textContent = 'Trip Photos ↗';
    openLink.href = url;
    openLink.style.display = 'inline-flex';
  } else {
    label.textContent = 'Add Trip Photos';
    openLink.style.display = 'none';
  }
  if (document.activeElement !== urlInput) {
    urlInput.value = url;
  }
}

function renderGear() {
  const items = appState.gear || [];
  const doneCount = items.filter((g) => g.checked).length;
  readinessProgress.textContent = `${doneCount} / ${items.length} ready`;

  gearList.innerHTML = items.map((g) => `
    <div class="gear-item ${g.checked ? 'checked' : ''}">
      <button class="gear-toggle" type="button" data-gear-toggle="${esc(g.id)}">
        <span class="gear-box">${g.checked ? '✓' : ''}</span>
        <span class="gear-label">${esc(g.label)}</span>
      </button>
      ${g.claimedBy ? `<span class="gear-claim">${esc(g.claimedBy)}</span>` : ''}
      <button class="icon-btn del" type="button" data-gear-del="${esc(g.id)}" title="Remove item" style="padding:3px 8px;min-height:26px;">×</button>
    </div>
  `).join('');

  gearList.querySelectorAll('[data-gear-toggle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const name = getSavedName() || 'Family';
      const item = appState.gear.find((g) => g.id === btn.dataset.gearToggle);
      const willCheck = item && !item.checked;
      await store.toggleGearItem(btn.dataset.gearToggle, name);
      if (willCheck) celebrate('gear', name);
    });
  });

  gearList.querySelectorAll('[data-gear-del]').forEach((btn) => {
    btn.addEventListener('click', () => store.deleteGearItem(btn.dataset.gearDel));
  });
}

function getSortedIdeas() {
  const list = [...(appState.ideas || [])];
  if (sortMode === 'votes') {
    return list.sort((a, b) => (Number(b.votes) || 0) - (Number(a.votes) || 0));
  }
  return list.sort((a, b) => {
    const ma = a.orderHint ?? parseTimeToMinutes(a.time);
    const mb = b.orderHint ?? parseTimeToMinutes(b.time);
    if (ma !== mb) return ma - mb;
    return (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
  });
}

function renderIdeas() {
  const list = getSortedIdeas();
  const myVotes = getMyVotesMap();

  if (!list.length) {
    cardsList.innerHTML =
      '<div class="glass empty-state">' +
        '<p>No ideas on the board yet — be the first to drop one!</p>' +
        '<button class="btn-gold" type="button" id="empty-idea-btn">+ Drop an Idea</button>' +
      '</div>';
    document.getElementById('empty-idea-btn')?.addEventListener('click', openNewIdea);
    return;
  }

  cardsList.innerHTML = list.map((item) => {
    const initial = (item.addedBy || 'F').trim().charAt(0).toUpperCase() || 'F';
    const votes = Number(item.votes) || 0;
    const voted = Boolean(myVotes[item.id]);
    const votersText = Array.isArray(item.voters) && item.voters.length
      ? item.voters.slice(0, 4).join(', ') + (item.voters.length > 4 ? ` +${item.voters.length - 4}` : '')
      : '';

    return `
      <article class="glass idea-card">
        <button class="vote-btn ${voted ? 'voted' : ''}" type="button" data-vote-idea="${esc(item.id)}" data-tooltip="Upvote" aria-label="Upvote" aria-pressed="${voted}" title="Upvote">
          <span class="vote-arrow">▲</span>
          <span class="vote-count">${votes}</span>
        </button>
        <div>
          <div class="idea-top">
            ${item.time ? `<span class="time-pill">${esc(item.time)}</span>` : ''}
            <h3 class="idea-title">${esc(item.title)}</h3>
          </div>
          ${item.why ? `<p class="idea-why">${esc(item.why)}</p>` : ''}
          <div class="idea-meta-row">
            <div class="idea-meta">
              <span class="avatar-dot">${esc(initial)}</span>
              <span>Added by ${esc(item.addedBy || 'Family')}</span>
            </div>
            ${votersText ? `<span class="voters-tag">Liked by ${esc(votersText)}</span>` : ''}
          </div>
        </div>
        <div class="card-actions">
          <button class="icon-btn" type="button" data-edit-idea="${esc(item.id)}">Edit</button>
          <button class="icon-btn del" type="button" data-del-idea="${esc(item.id)}">Delete</button>
        </div>
      </article>
    `;
  }).join('');

  cardsList.querySelectorAll('[data-vote-idea]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const voter = getSavedName() || 'Family';
      const added = await store.toggleIdeaVote(btn.dataset.voteIdea, voter);
      if (added) celebrate('vote', voter);
    });
  });

  cardsList.querySelectorAll('[data-edit-idea]').forEach((btn) => {
    btn.addEventListener('click', () => openEditIdea(btn.dataset.editIdea));
  });

  cardsList.querySelectorAll('[data-del-idea]').forEach((btn) => {
    btn.addEventListener('click', () => handleDeleteIdea(btn.dataset.delIdea));
  });
}

function renderComments() {
  const list = [...(appState.comments || [])].sort(
    (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
  );
  const myReacts = getMyReactionsMap();

  if (!list.length) {
    commentsList.innerHTML =
      '<div class="glass empty-state">' +
        '<p>No comments yet — drop a quick note or question anytime.</p>' +
        '<button class="btn-outline" type="button" id="empty-comment-btn">+ Add a Comment</button>' +
      '</div>';
    document.getElementById('empty-comment-btn')?.addEventListener('click', openNewComment);
    return;
  }

  commentsList.innerHTML = list.map((c) => {
    const initial = (c.name || 'F').trim().charAt(0).toUpperCase() || 'F';
    const reactionsHtml = REACTION_META.map((r) => {
      const count = Number(c.reactions?.[r.key]) || 0;
      const active = Boolean(myReacts[`${c.id}:${r.key}`]);
      return `
        <button class="react-btn ${active ? 'active' : ''}" type="button" data-react-id="${esc(c.id)}" data-react-key="${r.key}" title="${r.label}" aria-pressed="${active}">
          <span>${r.emoji}</span>
          ${count > 0 ? `<span>${count}</span>` : ''}
        </button>
      `;
    }).join('');

    return `
      <article class="glass idea-card comment-card">
        <div>
          <p class="comment-text">${esc(c.text)}</p>
          <div class="idea-meta">
            <span class="avatar-dot">${esc(initial)}</span>
            <span>${esc(c.name || 'Family')}${c.date ? ' &middot; ' + esc(c.date) : ''}</span>
          </div>
          <div class="reaction-bar">${reactionsHtml}</div>
        </div>
        <div class="card-actions">
          <button class="icon-btn" type="button" data-edit-comment="${esc(c.id)}">Edit</button>
          <button class="icon-btn del" type="button" data-del-comment="${esc(c.id)}">Delete</button>
        </div>
      </article>
    `;
  }).join('');

  commentsList.querySelectorAll('[data-react-id]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const added = await store.toggleCommentReaction(btn.dataset.reactId, btn.dataset.reactKey);
      if (added) celebrate('reaction', getSavedName() || 'friend');
    });
  });

  commentsList.querySelectorAll('[data-edit-comment]').forEach((btn) => {
    btn.addEventListener('click', () => openEditComment(btn.dataset.editComment));
  });

  commentsList.querySelectorAll('[data-del-comment]').forEach((btn) => {
    btn.addEventListener('click', () => handleDeleteComment(btn.dataset.delComment));
  });
}

function renderLeaderboard() {
  const scores = appState.scores || [];
  if (!scores.length) {
    scoreListEl.innerHTML = '<li class="score-row"><span>No scores yet — play a round!</span></li>';
    return;
  }
  scoreListEl.innerHTML = scores.slice(0, 8).map((s, i) => `
    <li class="score-row">
      <span><strong>#${i + 1}</strong> ${esc(s.name)}</span>
      <span style="color:var(--gold-bright);font-weight:700;">${esc(s.score)} pts</span>
    </li>
  `).join('');
}

function renderAll() {
  renderSyncStatus();
  renderBroadcast();
  renderPhotoButton();
  renderGear();
  renderIdeas();
  renderComments();
  renderLeaderboard();
}

/* ========================
 * COMPOSERS & FORMS
 * ======================== */
const ideaForm = document.getElementById('idea-form');
const ideaHeading = document.getElementById('composer-heading');
const fieldId = document.getElementById('field-id');
const fieldTime = document.getElementById('field-time');
const fieldTitle = document.getElementById('field-title');
const fieldWhy = document.getElementById('field-why');
const fieldBy = document.getElementById('field-by');
const saveIdeaBtn = document.getElementById('save-idea-btn');

const commentForm = document.getElementById('comment-form');
const commentHeading = document.getElementById('comment-heading');
const cId = document.getElementById('c-id');
const cName = document.getElementById('c-name');
const cText = document.getElementById('c-text');
const saveCommentBtn = document.getElementById('save-comment-btn');

function openNewIdea() {
  commentForm.classList.remove('open');
  fieldId.value = '';
  fieldTime.value = '';
  fieldTitle.value = '';
  fieldWhy.value = '';
  fieldBy.value = getSavedName();
  ideaHeading.textContent = 'Drop a New Idea';
  saveIdeaBtn.textContent = 'Save Idea';
  ideaForm.classList.add('open');
  ideaForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => fieldTitle.focus(), 140);
}

function openEditIdea(id) {
  const item = appState.ideas.find((it) => it.id === id);
  if (!item) return;
  commentForm.classList.remove('open');
  fieldId.value = item.id;
  fieldTime.value = item.time || '';
  fieldTitle.value = item.title || '';
  fieldWhy.value = item.why || '';
  fieldBy.value = item.addedBy || '';
  ideaHeading.textContent = 'Edit Idea';
  saveIdeaBtn.textContent = 'Update Idea';
  ideaForm.classList.add('open');
  ideaForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => fieldTitle.focus(), 140);
}

async function handleDeleteIdea(id) {
  const item = appState.ideas.find((it) => it.id === id);
  if (!item || !confirm(`Remove "${item.title}" from the list?`)) return;
  await store.deleteIdea(id);
  showToast('Idea removed');
}

function openNewComment() {
  ideaForm.classList.remove('open');
  cId.value = '';
  cName.value = getSavedName();
  cText.value = '';
  commentHeading.textContent = 'Add a Comment';
  saveCommentBtn.textContent = 'Post Comment';
  commentForm.classList.add('open');
  commentForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => cText.focus(), 140);
}

function openEditComment(id) {
  const c = appState.comments.find((it) => it.id === id);
  if (!c) return;
  ideaForm.classList.remove('open');
  cId.value = c.id;
  cName.value = c.name || '';
  cText.value = c.text || '';
  commentHeading.textContent = 'Edit Comment';
  saveCommentBtn.textContent = 'Update Comment';
  commentForm.classList.add('open');
  commentForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => cText.focus(), 140);
}

async function handleDeleteComment(id) {
  if (!confirm('Delete this comment?')) return;
  await store.deleteComment(id);
  showToast('Comment removed');
}

document.getElementById('open-composer-btn').addEventListener('click', () => {
  if (ideaForm.classList.contains('open') && !fieldId.value) ideaForm.classList.remove('open');
  else openNewIdea();
});
document.getElementById('cancel-composer-btn').addEventListener('click', () => ideaForm.classList.remove('open'));

document.getElementById('open-comment-btn').addEventListener('click', () => {
  if (commentForm.classList.contains('open') && !cId.value) commentForm.classList.remove('open');
  else openNewComment();
});
document.getElementById('open-comment-btn-2').addEventListener('click', openNewComment);
document.getElementById('cancel-comment-btn').addEventListener('click', () => commentForm.classList.remove('open'));

document.querySelectorAll('.sort-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sortMode = btn.dataset.sort;
    document.querySelectorAll('.sort-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderIdeas();
  });
});

ideaForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  saveIdeaBtn.disabled = true;
  const isEdit = Boolean(fieldId.value);
  const author = fieldBy.value.trim() || 'Family';
  setSavedName(author);

  try {
    await store.saveIdea({
      id: fieldId.value || null,
      time: fieldTime.value.trim(),
      title: fieldTitle.value.trim(),
      why: fieldWhy.value.trim(),
      addedBy: author
    });
    ideaForm.classList.remove('open');
    celebrate(isEdit ? 'ideaUpdate' : 'idea', author);
  } catch (err) {
    showToast(err.message || 'Could not save idea');
  } finally {
    saveIdeaBtn.disabled = false;
  }
});

commentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  saveCommentBtn.disabled = true;
  const isEdit = Boolean(cId.value);
  const author = cName.value.trim() || 'Family';
  setSavedName(author);

  try {
    await store.saveComment({
      id: cId.value || null,
      name: author,
      text: cText.value.trim()
    });
    commentForm.classList.remove('open');
    celebrate(isEdit ? 'commentUpdate' : 'comment', author);
  } catch (err) {
    showToast(err.message || 'Could not post comment');
  } finally {
    saveCommentBtn.disabled = false;
  }
});

/* ========================
 * BROADCAST & READINESS
 * ======================== */
const broadcastForm = document.getElementById('broadcast-form');
const bAuthor = document.getElementById('b-author');
const bMessage = document.getElementById('b-message');

document.getElementById('edit-broadcast-btn').addEventListener('click', () => {
  bAuthor.value = getSavedName() || appState.broadcast?.author || '';
  bMessage.value = appState.broadcast?.message || '';
  broadcastForm.classList.toggle('open');
});

document.getElementById('cancel-broadcast-btn').addEventListener('click', () => {
  broadcastForm.classList.remove('open');
});

broadcastForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const author = bAuthor.value.trim() || 'Family';
  setSavedName(author);
  try {
    await store.saveBroadcast(bMessage.value.trim(), author);
    broadcastForm.classList.remove('open');
    celebrate('broadcast', author);
  } catch (err) {
    showToast(err.message || 'Could not update banner');
  }
});

const readinessCard = document.getElementById('readiness-card');
const readinessToggle = document.getElementById('readiness-toggle');
const readinessCaret = document.getElementById('readiness-caret');

function toggleReadiness() {
  const open = readinessCard.classList.toggle('open');
  readinessToggle.setAttribute('aria-expanded', String(open));
  readinessCaret.textContent = open ? 'Hide List' : 'Show List';
}
readinessToggle.addEventListener('click', toggleReadiness);
readinessToggle.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    toggleReadiness();
  }
});

document.getElementById('gear-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('gear-input');
  const label = input.value.trim();
  if (!label) return;
  try {
    await store.addGearItem(label, getSavedName());
    input.value = '';
    celebrate('gear', getSavedName() || 'friend');
  } catch (err) {
    showToast(err.message || 'Could not add item');
  }
});

/* ========================
 * PHOTO ALBUM MODAL
 * ======================== */
const photosModal = document.getElementById('photos-modal');
document.getElementById('trip-photos-btn').addEventListener('click', () => {
  if (appState.photoAlbumUrl) {
    window.open(appState.photoAlbumUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  photosModal.classList.add('open');
});
document.getElementById('close-photos-btn').addEventListener('click', () => photosModal.classList.remove('open'));
photosModal.addEventListener('click', (e) => {
  if (e.target === photosModal) photosModal.classList.remove('open');
});
document.getElementById('photos-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const url = document.getElementById('photos-url-input').value.trim();
  try {
    await store.savePhotoAlbumUrl(url);
    photosModal.classList.remove('open');
    celebrate('photoLink', getSavedName() || 'friend');
  } catch (err) {
    showToast(err.message || 'Invalid URL');
  }
});

/* ========================
 * HALF DOME SNOWBALL TOSS
 * ======================== */
const gameModal = document.getElementById('game-modal');
const gameOverlay = document.getElementById('game-overlay');
const gameOverlayTitle = document.getElementById('game-overlay-title');
const gameOverlayDesc = document.getElementById('game-overlay-desc');
const startGameBtn = document.getElementById('start-game-btn');
const gameSoundBtn = document.getElementById('game-sound-btn');
const gamePlayerName = document.getElementById('game-player-name');

const halfDomeGame = createHalfDomeGame({
  canvas: document.getElementById('halfdome-canvas'),
  onScoreUpdate: ({ score, combo, timeLeft, wind }) => {
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-combo').textContent = `${combo}x`;
    document.getElementById('hud-time').textContent = `${timeLeft}s`;
    const windMph = Math.round(Math.abs(wind) * 8);
    document.getElementById('hud-wind').textContent =
      windMph < 2 ? 'Calm' : `${wind > 0 ? '→' : '←'} ${windMph} mph`;
  },
  onGameOver: async ({ score, hits, accuracy, bestCombo }) => {
    const player = gamePlayerName.value.trim() || getSavedName() || 'Snow Ranger';
    setSavedName(player);
    gameOverlayTitle.textContent = `Time! ${score} Points`;
    gameOverlayDesc.textContent = `${hits} climber hits · ${accuracy}% accuracy · Best streak ${bestCombo}x!`;
    startGameBtn.textContent = 'Play Again';
    gameOverlay.classList.remove('hidden');

    if (score > 0) {
      await store.saveGameScore({ name: player, score, hits, accuracy });
      celebrate('game', player, `Scored ${score} pts!`);
    }
  }
});

function openGameModal() {
  gamePlayerName.value = getSavedName();
  gameModal.classList.add('open');
  halfDomeGame.renderIdle();
}

function closeGameModal() {
  halfDomeGame.stopRound(true);
  gameOverlay.classList.remove('hidden');
  gameModal.classList.remove('open');
}

document.getElementById('open-game-top-btn').addEventListener('click', openGameModal);
document.getElementById('open-game-card-btn').addEventListener('click', openGameModal);
document.getElementById('close-game-btn').addEventListener('click', closeGameModal);
gameModal.addEventListener('click', (e) => {
  if (e.target === gameModal) closeGameModal();
});

startGameBtn.addEventListener('click', () => {
  const player = gamePlayerName.value.trim();
  if (player) setSavedName(player);
  gameOverlay.classList.add('hidden');
  halfDomeGame.startRound();
});

gameSoundBtn.addEventListener('click', () => {
  const enabled = halfDomeGame.setSoundEnabled(!halfDomeGame.isSoundEnabled());
  gameSoundBtn.textContent = enabled ? '🔊 Sound On' : '🔇 Muted';
});

/* ========================
 * BOOTSTRAP STORE
 * ======================== */
createStore((nextState) => {
  appState = nextState;
  renderAll();
}).then((createdStore) => {
  store = createdStore;
});
