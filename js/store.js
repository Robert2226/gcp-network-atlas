import { FIREBASE_CONFIG, TRIP_ID, isFirebaseConfigured } from './firebase-config.js';

export const STARTER_IDEAS = [
  { id: 'starter-1', time: '5:30 AM', title: 'Roll out from Ripon', why: 'Hot coffee, cozy blankets, and holiday playlists as we head toward Yosemite before the crowds.', addedBy: 'Family', votes: 4, voters: ['Family'], orderHint: 330 },
  { id: 'starter-2', time: '9:00 AM', title: 'Tunnel View Reveal', why: 'First jaw-dropping look at snow-dusted El Capitan, Bridalveil Fall, and Half Dome — the classic group photo spot.', addedBy: 'Family', votes: 6, voters: ['Family'], orderHint: 540 },
  { id: 'starter-3', time: '9:45 AM', title: 'Bridalveil Fall Walk', why: 'Short paved stroll right to the misty base of the falls — feels magical in crisp winter air (watch for slick mist!).', addedBy: 'Family', votes: 3, voters: ['Family'], orderHint: 585 },
  { id: 'starter-4', time: '11:00 AM', title: 'Lower Yosemite Fall Loop', why: 'Easy flat 1-mile loop with towering granite views, frosty bridges, and snow-covered pines all around.', addedBy: 'Family', votes: 4, voters: ['Family'], orderHint: 660 },
  { id: 'starter-5', time: '12:30 PM', title: 'Lunch & Fireplace Break', why: 'Warm up by the massive stone hearth at The Ahwahnee or grab cozy soups, pizza, and sandwiches at Degnan’s Kitchen.', addedBy: 'Family', votes: 5, voters: ['Family'], orderHint: 750 },
  { id: 'starter-6', time: '2:00 PM', title: 'Cook’s Meadow or Mirror Lake Stroll', why: 'Unrushed afternoon walk on the Valley floor — peaceful snow reflections and plenty of time to just soak it all in.', addedBy: 'Family', votes: 3, voters: ['Family'], orderHint: 840 },
  { id: 'starter-7', time: '3:30 PM', title: 'Hot Cocoa at Yosemite Village', why: 'Warm hands around hot chocolate, browse holiday ornaments, and duck into the Ansel Adams Gallery.', addedBy: 'Family', votes: 5, voters: ['Family'], orderHint: 930 },
  { id: 'starter-8', time: '4:15 PM', title: 'Golden Hour Sunset & Roll Out', why: 'Catch the pink alpenglow on Half Dome from Sentinel Bridge (~4:50 PM sunset), then cruise home via CA-140.', addedBy: 'Family', votes: 6, voters: ['Family'], orderHint: 975 }
];

export const STARTER_COMMENTS = [
  {
    id: 'starter-c1',
    date: '2026-12-18',
    name: 'Family',
    text: 'Drop any thoughts, questions, snack requests, or Christmas playlist picks here — everyone can vote and react!',
    reactions: { heart: 2, snow: 3, tree: 2, hands: 1 }
  }
];

export const STARTER_GEAR = [
  { id: 'gear-1', label: 'Tire chains (required in trunk)', claimedBy: '', checked: false },
  { id: 'gear-2', label: 'Hot cocoa & coffee thermoses', claimedBy: '', checked: false },
  { id: 'gear-3', label: 'Warm blankets & extra gloves', claimedBy: '', checked: false },
  { id: 'gear-4', label: 'Road snacks & breakfast burritos', claimedBy: '', checked: false },
  { id: 'gear-5', label: 'Waterproof boots & microspikes', claimedBy: '', checked: false },
  { id: 'gear-6', label: 'Portable power banks & offline maps', claimedBy: '', checked: false }
];

export const DEFAULT_BROADCAST = {
  message: 'Roll-out set for Wed, Dec 30 at 5:30 AM from Ripon! Drop ideas below and vote on your must-do stops.',
  author: 'Trip Host',
  updatedAt: Date.now()
};

const LOCAL_KEYS = {
  ideas: 'yosemite_v5_ideas',
  comments: 'yosemite_v5_comments',
  gear: 'yosemite_v5_gear',
  broadcast: 'yosemite_v5_broadcast',
  config: 'yosemite_v5_config',
  scores: 'yosemite_v5_scores',
  myVotes: 'yosemite_v5_my_votes',
  myReactions: 'yosemite_v5_my_reactions'
};

export function parseTimeToMinutes(timeStr) {
  const s = String(timeStr || '').trim().toUpperCase();
  const match = s.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!match) return 9999;
  let hours = Number(match[1]);
  const mins = Number(match[2] || 0);
  const meridiem = match[3];
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return hours * 60 + mins;
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore parse/storage errors
  }
  return typeof fallback === 'function' ? fallback() : structuredClone(fallback);
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function getMyVotesMap() {
  return readJson(LOCAL_KEYS.myVotes, {});
}

export function getMyReactionsMap() {
  return readJson(LOCAL_KEYS.myReactions, {});
}

export async function createStore(onChange) {
  const state = {
    mode: 'local', // 'firebase' | 'local'
    ideas: [],
    comments: [],
    gear: [],
    broadcast: { ...DEFAULT_BROADCAST },
    photoAlbumUrl: '',
    scores: []
  };

  let fb = null;
  let db = null;

  function emit() {
    onChange({
      mode: state.mode,
      ideas: state.ideas,
      comments: state.comments,
      gear: state.gear,
      broadcast: state.broadcast,
      photoAlbumUrl: state.photoAlbumUrl,
      scores: state.scores
    });
  }

  function loadLocalState() {
    state.mode = 'local';
    state.ideas = readJson(LOCAL_KEYS.ideas, STARTER_IDEAS);
    state.comments = readJson(LOCAL_KEYS.comments, STARTER_COMMENTS);
    state.gear = readJson(LOCAL_KEYS.gear, STARTER_GEAR);
    state.broadcast = readJson(LOCAL_KEYS.broadcast, DEFAULT_BROADCAST);
    const cfg = readJson(LOCAL_KEYS.config, { photoAlbumUrl: '' });
    state.photoAlbumUrl = cfg.photoAlbumUrl || '';
    state.scores = readJson(LOCAL_KEYS.scores, []);
    emit();
  }

  async function seedFirestoreIfEmpty() {
    const { collection, doc, getDocs, getDoc, setDoc } = fb;
    const base = `trips/${TRIP_ID}`;

    const ideasSnap = await getDocs(collection(db, `${base}/ideas`));
    if (ideasSnap.empty) {
      await Promise.all(
        STARTER_IDEAS.map((item, i) =>
          setDoc(doc(db, `${base}/ideas`, item.id), {
            time: item.time,
            title: item.title,
            why: item.why,
            addedBy: item.addedBy,
            votes: item.votes,
            voters: item.voters,
            orderHint: item.orderHint,
            createdAt: Date.now() + i,
            updatedAt: Date.now() + i
          })
        )
      );
    }

    const commentsSnap = await getDocs(collection(db, `${base}/comments`));
    if (commentsSnap.empty) {
      await Promise.all(
        STARTER_COMMENTS.map((c) =>
          setDoc(doc(db, `${base}/comments`, c.id), {
            date: c.date,
            name: c.name,
            text: c.text,
            reactions: c.reactions,
            createdAt: Date.now(),
            updatedAt: Date.now()
          })
        )
      );
    }

    const gearSnap = await getDocs(collection(db, `${base}/gear`));
    if (gearSnap.empty) {
      await Promise.all(
        STARTER_GEAR.map((g, i) =>
          setDoc(doc(db, `${base}/gear`, g.id), {
            label: g.label,
            claimedBy: g.claimedBy,
            checked: g.checked,
            updatedAt: Date.now() + i
          })
        )
      );
    }

    const broadcastSnap = await getDoc(doc(db, `${base}/meta`, 'broadcast'));
    if (!broadcastSnap.exists()) {
      await setDoc(doc(db, `${base}/meta`, 'broadcast'), {
        message: DEFAULT_BROADCAST.message,
        author: DEFAULT_BROADCAST.author,
        updatedAt: Date.now()
      });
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
    await authMod.signInAnonymously(auth);

    db = fsMod.getFirestore(app);
    fb = fsMod;
    state.mode = 'firebase';

    await seedFirestoreIfEmpty();

    const base = `trips/${TRIP_ID}`;

    fb.onSnapshot(fb.collection(db, `${base}/ideas`), (snap) => {
      state.ideas = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    });

    fb.onSnapshot(fb.collection(db, `${base}/comments`), (snap) => {
      state.comments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    });

    fb.onSnapshot(fb.collection(db, `${base}/gear`), (snap) => {
      state.gear = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      emit();
    });

    fb.onSnapshot(fb.doc(db, `${base}/meta`, 'broadcast'), (docSnap) => {
      if (docSnap.exists()) {
        state.broadcast = docSnap.data();
        emit();
      }
    });

    fb.onSnapshot(fb.doc(db, `${base}/meta`, 'config'), (docSnap) => {
      if (docSnap.exists()) {
        state.photoAlbumUrl = docSnap.data().photoAlbumUrl || '';
        emit();
      }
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
  }

  if (isFirebaseConfigured()) {
    try {
      await initFirebase();
    } catch (err) {
      console.warn('Firebase unavailable, falling back to local preview:', err);
      loadLocalState();
    }
  } else {
    loadLocalState();
  }

  /* ========================
   * PUBLIC MUTATION METHODS
   * ======================== */

  async function saveIdea(payload) {
    const clean = {
      time: String(payload.time || '').trim().slice(0, 40),
      title: String(payload.title || '').trim().slice(0, 120),
      why: String(payload.why || '').trim().slice(0, 360),
      addedBy: (String(payload.addedBy || '').trim() || 'Family').slice(0, 40),
      orderHint: parseTimeToMinutes(payload.time),
      updatedAt: Date.now()
    };
    if (!clean.title) throw new Error('Please share what you want to do.');

    if (state.mode === 'firebase') {
      const base = `trips/${TRIP_ID}/ideas`;
      if (payload.id) {
        await fb.updateDoc(fb.doc(db, base, payload.id), clean);
      } else {
        await fb.addDoc(fb.collection(db, base), {
          ...clean,
          votes: 1,
          voters: [clean.addedBy],
          createdAt: Date.now()
        });
      }
      return;
    }

    if (payload.id) {
      state.ideas = state.ideas.map((it) => (it.id === payload.id ? { ...it, ...clean } : it));
    } else {
      state.ideas = [
        ...state.ideas,
        {
          id: 'idea-' + Date.now(),
          ...clean,
          votes: 1,
          voters: [clean.addedBy],
          createdAt: Date.now()
        }
      ];
    }
    writeJson(LOCAL_KEYS.ideas, state.ideas);
    emit();
  }

  async function deleteIdea(id) {
    if (state.mode === 'firebase') {
      await fb.deleteDoc(fb.doc(db, `trips/${TRIP_ID}/ideas`, id));
      return;
    }
    state.ideas = state.ideas.filter((it) => it.id !== id);
    writeJson(LOCAL_KEYS.ideas, state.ideas);
    emit();
  }

  async function toggleIdeaVote(id, voterName) {
    const item = state.ideas.find((it) => it.id === id);
    if (!item) return false;

    const myVotes = getMyVotesMap();
    const alreadyVoted = Boolean(myVotes[id]);
    const cleanName = (String(voterName || '').trim() || 'Family').slice(0, 40);

    const currentVotes = Math.max(0, Number(item.votes) || 0);
    const nextVotes = alreadyVoted ? Math.max(0, currentVotes - 1) : Math.min(500, currentVotes + 1);

    let nextVoters = Array.isArray(item.voters) ? [...item.voters] : [];
    if (alreadyVoted) {
      const idx = nextVoters.lastIndexOf(cleanName);
      if (idx >= 0) nextVoters.splice(idx, 1);
    } else if (nextVoters.length < 50 && !nextVoters.includes(cleanName)) {
      nextVoters.push(cleanName);
    }

    myVotes[id] = !alreadyVoted;
    if (!myVotes[id]) delete myVotes[id];
    writeJson(LOCAL_KEYS.myVotes, myVotes);

    if (state.mode === 'firebase') {
      await fb.updateDoc(fb.doc(db, `trips/${TRIP_ID}/ideas`, id), {
        votes: nextVotes,
        voters: nextVoters,
        updatedAt: Date.now()
      });
    } else {
      state.ideas = state.ideas.map((it) =>
        it.id === id ? { ...it, votes: nextVotes, voters: nextVoters } : it
      );
      writeJson(LOCAL_KEYS.ideas, state.ideas);
      emit();
    }
    return !alreadyVoted;
  }

  async function saveComment(payload) {
    const today = new Date().toISOString().slice(0, 10);
    const clean = {
      name: (String(payload.name || '').trim() || 'Family').slice(0, 40),
      text: String(payload.text || '').trim().slice(0, 500),
      date: payload.date || today,
      updatedAt: Date.now()
    };
    if (!clean.text) throw new Error('Please write a comment before posting.');

    if (state.mode === 'firebase') {
      const base = `trips/${TRIP_ID}/comments`;
      if (payload.id) {
        await fb.updateDoc(fb.doc(db, base, payload.id), clean);
      } else {
        await fb.addDoc(fb.collection(db, base), {
          ...clean,
          reactions: { heart: 0, snow: 0, tree: 0, hands: 0 },
          createdAt: Date.now()
        });
      }
      return;
    }

    if (payload.id) {
      state.comments = state.comments.map((c) => (c.id === payload.id ? { ...c, ...clean } : c));
    } else {
      state.comments = [
        ...state.comments,
        {
          id: 'comment-' + Date.now(),
          ...clean,
          reactions: { heart: 0, snow: 0, tree: 0, hands: 0 },
          createdAt: Date.now()
        }
      ];
    }
    writeJson(LOCAL_KEYS.comments, state.comments);
    emit();
  }

  async function deleteComment(id) {
    if (state.mode === 'firebase') {
      await fb.deleteDoc(fb.doc(db, `trips/${TRIP_ID}/comments`, id));
      return;
    }
    state.comments = state.comments.filter((c) => c.id !== id);
    writeJson(LOCAL_KEYS.comments, state.comments);
    emit();
  }

  async function toggleCommentReaction(commentId, reactionKey) {
    const ALLOWED = ['heart', 'snow', 'tree', 'hands'];
    if (!ALLOWED.includes(reactionKey)) return false;

    const comment = state.comments.find((c) => c.id === commentId);
    if (!comment) return false;

    const myReacts = getMyReactionsMap();
    const key = `${commentId}:${reactionKey}`;
    const already = Boolean(myReacts[key]);

    const current = {
      heart: Number(comment.reactions?.heart) || 0,
      snow: Number(comment.reactions?.snow) || 0,
      tree: Number(comment.reactions?.tree) || 0,
      hands: Number(comment.reactions?.hands) || 0
    };
    current[reactionKey] = already
      ? Math.max(0, current[reactionKey] - 1)
      : Math.min(500, current[reactionKey] + 1);

    if (already) delete myReacts[key];
    else myReacts[key] = true;
    writeJson(LOCAL_KEYS.myReactions, myReacts);

    if (state.mode === 'firebase') {
      await fb.updateDoc(fb.doc(db, `trips/${TRIP_ID}/comments`, commentId), {
        reactions: current,
        updatedAt: Date.now()
      });
    } else {
      state.comments = state.comments.map((c) =>
        c.id === commentId ? { ...c, reactions: current } : c
      );
      writeJson(LOCAL_KEYS.comments, state.comments);
      emit();
    }
    return !already;
  }

  async function saveBroadcast(message, author) {
    const clean = {
      message: String(message || '').trim().slice(0, 240),
      author: (String(author || '').trim() || 'Family').slice(0, 40),
      updatedAt: Date.now()
    };
    if (!clean.message) throw new Error('Broadcast message cannot be empty.');

    if (state.mode === 'firebase') {
      await fb.setDoc(fb.doc(db, `trips/${TRIP_ID}/meta`, 'broadcast'), clean);
      return;
    }
    state.broadcast = clean;
    writeJson(LOCAL_KEYS.broadcast, clean);
    emit();
  }

  async function savePhotoAlbumUrl(url) {
    const clean = String(url || '').trim().slice(0, 300);
    if (clean && !/^https:\/\/\S+/i.test(clean)) {
      throw new Error('Please enter a valid https:// photo album URL.');
    }
    const payload = { photoAlbumUrl: clean, updatedAt: Date.now() };
    if (state.mode === 'firebase') {
      await fb.setDoc(fb.doc(db, `trips/${TRIP_ID}/meta`, 'config'), payload);
      return;
    }
    state.photoAlbumUrl = clean;
    writeJson(LOCAL_KEYS.config, payload);
    emit();
  }

  async function toggleGearItem(id, claimName) {
    const item = state.gear.find((g) => g.id === id);
    if (!item) return;

    const nextChecked = !item.checked;
    const cleanName = (String(claimName || '').trim() || '').slice(0, 40);
    const nextClaimedBy = nextChecked ? (item.claimedBy || cleanName) : '';

    const update = {
      checked: nextChecked,
      claimedBy: nextClaimedBy,
      updatedAt: Date.now()
    };

    if (state.mode === 'firebase') {
      await fb.updateDoc(fb.doc(db, `trips/${TRIP_ID}/gear`, id), update);
      return;
    }
    state.gear = state.gear.map((g) => (g.id === id ? { ...g, ...update } : g));
    writeJson(LOCAL_KEYS.gear, state.gear);
    emit();
  }

  async function addGearItem(label, claimedBy) {
    const clean = {
      label: String(label || '').trim().slice(0, 80),
      claimedBy: String(claimedBy || '').trim().slice(0, 40),
      checked: false,
      updatedAt: Date.now()
    };
    if (!clean.label) throw new Error('Enter an item name.');

    if (state.mode === 'firebase') {
      await fb.addDoc(fb.collection(db, `trips/${TRIP_ID}/gear`), clean);
      return;
    }
    state.gear = [...state.gear, { id: 'gear-' + Date.now(), ...clean }];
    writeJson(LOCAL_KEYS.gear, state.gear);
    emit();
  }

  async function deleteGearItem(id) {
    if (state.mode === 'firebase') {
      await fb.deleteDoc(fb.doc(db, `trips/${TRIP_ID}/gear`, id));
      return;
    }
    state.gear = state.gear.filter((g) => g.id !== id);
    writeJson(LOCAL_KEYS.gear, state.gear);
    emit();
  }

  async function saveGameScore({ name, score, hits, accuracy }) {
    const clean = {
      name: (String(name || '').trim() || 'Snow Ranger').slice(0, 40),
      score: Math.max(0, Math.min(99999, Math.round(Number(score) || 0))),
      hits: Math.max(0, Math.min(500, Math.round(Number(hits) || 0))),
      accuracy: Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0))),
      createdAt: Date.now()
    };
    if (clean.score <= 0) return;

    if (state.mode === 'firebase') {
      await fb.addDoc(fb.collection(db, `trips/${TRIP_ID}/scores`), clean);
      return;
    }
    state.scores = [...state.scores, { id: 'score-' + Date.now(), ...clean }]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    writeJson(LOCAL_KEYS.scores, state.scores);
    emit();
  }

  return {
    saveIdea,
    deleteIdea,
    toggleIdeaVote,
    saveComment,
    deleteComment,
    toggleCommentReaction,
    saveBroadcast,
    savePhotoAlbumUrl,
    toggleGearItem,
    addGearItem,
    deleteGearItem,
    saveGameScore
  };
}
