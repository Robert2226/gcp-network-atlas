/**
 * Personalized submission feedback & festive toast notifications.
 */

const NAME_STORAGE_KEY = 'yosemite_v5_user_name';

const TEMPLATES = {
  idea: [
    'Thanks, {name}! That sounds awesome for the Valley.',
    'Ooh, great call, {name} — added to the Yosemite game plan!',
    'Love that idea, {name}! Can’t wait to check that out.',
    'Locked it in, {name} — the trip just got even better!',
    'Nice pick, {name}! Pure winter magic.'
  ],
  ideaUpdate: [
    'Got your tweak, {name} — looking sharp!',
    'Plan updated, {name}! Everyone sees the latest.',
    'Clean edit, {name} — dialed in!'
  ],
  comment: [
    'Thanks for chiming in, {name}! Everyone can see your note.',
    'Got it, {name} — good looking out for the crew!',
    'Appreciate the note, {name}! See you at 5:30 AM!',
    'Loud and clear, {name} — thanks for sharing!'
  ],
  commentUpdate: [
    'Note updated, {name}!',
    'Got your updated note, {name}!'
  ],
  vote: [
    'Counted your vote, {name}!',
    'One more fan for that stop, {name}!',
    '{name} is hyped for this one!'
  ],
  reaction: [
    'Sent some holiday cheer, {name}!',
    'Festive vibe logged, {name}!',
    'Nice reaction, {name}!'
  ],
  broadcast: [
    'Heads-up banner updated by {name}!',
    'Crew alert is live for everyone, {name}!'
  ],
  gear: [
    'Awesome — thanks for claiming that, {name}!',
    'Winter readiness +1, {name}!',
    'You’re a lifesaver, {name}!'
  ],
  photoLink: [
    'Shared album link saved, {name}!'
  ],
  game: [
    'Nice aim, {name}! {extra}',
    'Snowball sniper {name} strikes again! {extra}',
    'Half Dome climbers didn’t see {name} coming! {extra}'
  ]
};

const lastIndexByKey = {};

export function getSavedName() {
  try {
    return localStorage.getItem(NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setSavedName(name) {
  const clean = String(name || '').trim().slice(0, 40);
  if (!clean) return;
  try {
    localStorage.setItem(NAME_STORAGE_KEY, clean);
  } catch {
    // Ignore storage quota errors
  }
}

function pickMessage(category, rawName, extra = '') {
  const list = TEMPLATES[category] || ['Saved, {name}!'];
  const prev = lastIndexByKey[category] ?? -1;
  let idx = Math.floor(Math.random() * list.length);
  if (list.length > 1 && idx === prev) {
    idx = (idx + 1) % list.length;
  }
  lastIndexByKey[category] = idx;

  const displayName = String(rawName || '').trim() || 'friend';
  return list[idx]
    .replaceAll('{name}', displayName)
    .replaceAll('{extra}', extra)
    .trim();
}

let toastTimer = null;

export function showToast(message, variant = 'default') {
  const el = document.getElementById('toast');
  if (!el) return;

  el.textContent = message;
  el.classList.remove('show', 'celebrate');
  // Force reflow so rapid consecutive toasts re-animate crisply
  void el.offsetWidth;
  if (variant === 'celebrate') {
    el.classList.add('celebrate');
  }
  el.classList.add('show');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, 3200);
}

export function celebrate(category, rawName, extra = '') {
  const msg = pickMessage(category, rawName, extra);
  showToast(msg, 'celebrate');
  return msg;
}
