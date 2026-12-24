import { FIREBASE_CONFIG, isFirebaseConfigured } from './firebase-config.js';

const ATLAS_ID = 'gcp-v1';

const LOCAL_KEYS = {
  notes: 'gcp_atlas_notes_v1',
  scores: 'gcp_atlas_scores_v1',
  bookmarks: 'gcp_atlas_bookmarks_v1',
  name: 'gcp_atlas_user_name',
  upvotedNotes: 'gcp_atlas_upvoted_notes_v1'
};

const STARTER_NOTES = [
  {
    id: 'starter-n1',
    regionId: 'us-west1',
    author: 'Atlas Guide',
    category: 'sustainability',
    text: 'The Dalles, Oregon (us-west1) is a classic West Coast choice when you want low-carbon hydroelectric grid power and low latency to the Pacific Northwest.',
    upvotes: 3,
    createdAt: Date.now() - 3600000
  },
  {
    id: 'starter-n2',
    regionId: 'us-central1',
    author: 'Atlas Guide',
    category: 'zones',
    text: 'Notice us-central1 offers 4 standard zones (a, b, c, f) — ideal for practicing multi-zone high availability layouts.',
    upvotes: 2,
    createdAt: Date.now() - 2400000
  },
  {
    id: 'starter-n3',
    regionId: 'europe-north1',
    author: 'Atlas Guide',
    category: 'networking',
    text: 'Hamina, Finland (europe-north1) is publicly documented for Gulf of Finland seawater cooling and community heat recovery.',
    upvotes: 4,
    createdAt: Date.now() - 1200000
  }
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore storage errors
  }
  return structuredClone(fallback);
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

export function getSavedName() {
  try {
    return localStorage.getItem(LOCAL_KEYS.name) || '';
  } catch {
    return '';
  }
}

export function setSavedName(name) {
  const clean = String(name || '').trim().slice(0, 40);
  if (!clean) return;
  try {
    localStorage.setItem(LOCAL_KEYS.name, clean);
  } catch {
    // Ignore
  }
}

export function getUpvotedNotesMap() {
  return readJson(LOCAL_KEYS.upvotedNotes, {});
}

export async function createAtlasStore(onChange) {
  const state = {
    mode: 'local', // 'firebase' | 'local'
    notes: [],
    scores: [],
    bookmarks: []
  };

  let fb = null;
  let db = null;
  let uid = null;

  function emit() {
    onChange({
      mode: state.mode,
      notes: state.notes,
      scores: state.scores,
      bookmarks: state.bookmarks
    });
  }

  function loadLocal() {
    state.mode = 'local';
    state.notes = readJson(LOCAL_KEYS.notes, STARTER_NOTES);
    state.scores = readJson(LOCAL_KEYS.scores, []);
    state.bookmarks = readJson(LOCAL_KEYS.bookmarks, ['us-west1', 'europe-west1']);
    emit();
  }

  async function seedFirestoreIfEmpty() {
    const base = `atlas/${ATLAS_ID}`;
    const snap = await fb.getDocs(fb.collection(db, `${base}/notes`));
    if (snap.empty) {
      await Promise.all(
        STARTER_NOTES.map((n) =>
          fb.setDoc(fb.doc(db, `${base}/notes`, n.id), {
            regionId: n.regionId,
            author: n.author,
            category: n.category,
            text: n.text,
            upvotes: n.upvotes,
            createdAt: n.createdAt,
            updatedAt: Date.now()
          })
        )
      );
    }
  }

  async function initFirebase() {
    const [appMod, authMod, fsMod] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/11.1.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/11.1.0/firebase-firestore.js')
    ]);

    const app = appMod.initializeApp(FIREBASE_CONFIG);
    const auth = authMod.getAuth(app);
    const cred = await authMod.signInAnonymously(auth);
    uid = cred.user.uid;

    db = fsMod.getFirestore(app);
    fb = fsMod;
    state.mode = 'firebase';

    await seedFirestoreIfEmpty();

    const base = `atlas/${ATLAS_ID}`;

    fb.onSnapshot(fb.collection(db, `${base}/notes`), (snap) => {
      state.notes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    });

    const scoresQ = fb.query(
      fb.collection(db, `${base}/scores`),
      fb.orderBy('score', 'desc'),
      fb.limit(10)
    );
    fb.onSnapshot(scoresQ, (snap) => {
      state.scores = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    });

    fb.onSnapshot(fb.doc(db, `${base}/bookmarks`, uid), (docSnap) => {
      state.bookmarks = docSnap.exists() && Array.isArray(docSnap.data().regions)
        ? docSnap.data().regions
        : [];
      emit();
    });
  }

  if (isFirebaseConfigured()) {
    try {
      await initFirebase();
    } catch (err) {
      console.warn('Atlas Firestore unavailable, using local storage:', err);
      loadLocal();
    }
  } else {
    loadLocal();
  }

  async function addNote({ regionId, author, category, text }) {
    const allowedCats = ['networking', 'zones', 'latency', 'sustainability', 'general'];
    const clean = {
      regionId: String(regionId || '').trim().toLowerCase().slice(0, 40),
      author: (String(author || '').trim() || 'Explorer').slice(0, 40),
      category: allowedCats.includes(category) ? category : 'general',
      text: String(text || '').trim().slice(0, 400),
      upvotes: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    if (!clean.regionId || !clean.text) {
      throw new Error('Please write a study note first.');
    }

    if (state.mode === 'firebase') {
      await fb.addDoc(fb.collection(db, `atlas/${ATLAS_ID}/notes`), clean);
      return;
    }
    state.notes = [...state.notes, { id: 'note-' + Date.now(), ...clean }];
    writeJson(LOCAL_KEYS.notes, state.notes);
    emit();
  }

  async function toggleNoteUpvote(id) {
    const note = state.notes.find((n) => n.id === id);
    if (!note) return false;
    const map = getUpvotedNotesMap();
    const already = Boolean(map[id]);
    const nextVotes = already
      ? Math.max(0, (Number(note.upvotes) || 0) - 1)
      : Math.min(500, (Number(note.upvotes) || 0) + 1);

    if (already) delete map[id];
    else map[id] = true;
    writeJson(LOCAL_KEYS.upvotedNotes, map);

    if (state.mode === 'firebase') {
      await fb.updateDoc(fb.doc(db, `atlas/${ATLAS_ID}/notes`, id), {
        upvotes: nextVotes,
        updatedAt: Date.now()
      });
      return !already;
    }
    state.notes = state.notes.map((n) => (n.id === id ? { ...n, upvotes: nextVotes } : n));
    writeJson(LOCAL_KEYS.notes, state.notes);
    emit();
    return !already;
  }

  async function deleteNote(id) {
    if (state.mode === 'firebase') {
      await fb.deleteDoc(fb.doc(db, `atlas/${ATLAS_ID}/notes`, id));
      return;
    }
    state.notes = state.notes.filter((n) => n.id !== id);
    writeJson(LOCAL_KEYS.notes, state.notes);
    emit();
  }

  async function toggleBookmark(regionId) {
    const exists = state.bookmarks.includes(regionId);
    const next = exists
      ? state.bookmarks.filter((r) => r !== regionId)
      : [...state.bookmarks, regionId].slice(0, 50);

    if (state.mode === 'firebase' && uid) {
      await fb.setDoc(fb.doc(db, `atlas/${ATLAS_ID}/bookmarks`, uid), {
        regions: next,
        updatedAt: Date.now()
      });
      return !exists;
    }
    state.bookmarks = next;
    writeJson(LOCAL_KEYS.bookmarks, next);
    emit();
    return !exists;
  }

  async function saveScore({ name, score, correct, total, mode }) {
    const clean = {
      name: (String(name || '').trim() || 'Net Engineer').slice(0, 40),
      score: Math.max(0, Math.min(10000, Math.round(Number(score) || 0))),
      correct: Math.max(0, Math.min(50, Math.round(Number(correct) || 0))),
      total: Math.max(1, Math.min(50, Math.round(Number(total) || 1))),
      mode: ['region', 'latency', 'hierarchy'].includes(mode) ? mode : 'region',
      createdAt: Date.now()
    };

    if (state.mode === 'firebase') {
      await fb.addDoc(fb.collection(db, `atlas/${ATLAS_ID}/scores`), clean);
      return;
    }
    state.scores = [...state.scores, { id: 'score-' + Date.now(), ...clean }]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    writeJson(LOCAL_KEYS.scores, state.scores);
    emit();
  }

  return {
    addNote,
    toggleNoteUpvote,
    deleteNote,
    toggleBookmark,
    saveScore
  };
}
