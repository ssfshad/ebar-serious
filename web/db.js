// Everything that talks to Firebase. The screens only use window.DB.
import { initializeApp } from 'firebase/app';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, connectAuthEmulator, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, deleteUser } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, connectFirestoreEmulator, doc, collection, getDoc, onSnapshot, query, where, orderBy, writeBatch, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp, terminate, clearIndexedDbPersistence, waitForPendingWrites } from 'firebase/firestore';

const PROJECT = 'ebar-serious', DOMAIN = PROJECT + '.firebaseapp.com';
const app = initializeApp({ apiKey: 'AIzaSyB1-nBUGnt-NRskqDYtI6nRAiNP4AvaFFU', projectId: PROJECT, authDomain: DOMAIN });
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
const fs = initializeFirestore(app, { localCache: persistentLocalCache() });
if (window.EMU) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectFirestoreEmulator(fs, '127.0.0.1', 8080); }

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))).slice(0, 32);
const rnd = (n, set = 'abcdefghijkmnpqrstuvwxyz23456789') => [...crypto.getRandomValues(new Uint8Array(n))].map(x => set[x % 32]).join('');
const clean = n => n.normalize('NFC').trim();
const mail = (h, v) => `${h}.${v}@${DOMAIN}`;
const fail = code => Object.assign(new Error(code), { code });

let me = null, stops = [], out = () => { }, busy = false;
const roomOf = peer => peer === 'group' ? 'group' : [me, peer].sort().join('_');

// Downloads only what changed since last time, so the free daily limit goes a long way.
function sync(name, path, keep, emit) {
  const key = `ebar:${me}:${path}`; let c; try { c = JSON.parse(localStorage.getItem(key)); } catch { } c ||= { u: 0, d: {} };
  const prev = {}, list = () => Object.values(c.d).filter(x => !x.x), send = emit; emit = l => send(l, Object.values(c.d).filter(x => x.x));
  const store = () => { try { localStorage.setItem(key, JSON.stringify(c)); } catch { } };
  if (Object.keys(c.d).length) emit(list());
  stops.push(onSnapshot(query(collection(fs, path), where('u', '>', Timestamp.fromMillis(Math.max(0, c.u - 120000))), orderBy('u')), s => {
    s.docChanges().forEach(({ type, doc: q }) => {
      const id = q.id;
      if (type === 'removed') { if (id in prev) { if (prev[id]) c.d[id] = prev[id]; else delete c.d[id]; delete prev[id]; } return; } // the server refused the change
      const { u, ...x } = q.data({ serverTimestamps: 'estimate' });
      if (q.metadata.hasPendingWrites) { if (!(id in prev)) prev[id] = c.d[id] || null; } else { delete prev[id]; c.u = Math.max(c.u, u.toMillis()); }
      c.d[id] = { ...x, id };
    });
    if (keep) { const o = Object.values(c.d).sort((a, b) => b.at - a.at); if (o.length > keep) c.d = Object.fromEntries(o.slice(0, keep).map(x => [x.id, x])); }
    if (!s.metadata.hasPendingWrites) store();
    emit(list());
  }, e => { console.warn(name, e.code); if (e.code === 'permission-denied' && auth.currentUser) recheck(); }));
}

let checking = false;
async function recheck() { // was this login replaced by a password reset?
  if (checking) return; checking = true;
  try { await getDoc(doc(fs, 'members', me)); } catch (e) { if (e.code === 'permission-denied') { stop(); await signOut(auth); out({ in: false, ready: true, replaced: true }); } } finally { checking = false; }
}

function listen() {
  const rooms = new Set(), chats = {};
  const room = peer => { if (rooms.has(peer)) return; rooms.add(peer); sync('chat', `rooms/${roomOf(peer)}/msgs`, 300, l => { chats[peer] = l.map(x => ({ ...x, room: peer })); out({ chats: Object.values(chats).flat() }); }); };
  sync('members', 'members', 0, l => { out({ people: l.sort((a, b) => a.at - b.at).map((p, c) => ({ id: p.id, name: p.name, color: p.color, c })) }); l.forEach(p => p.id !== me && room(p.id)); });
  room('group');
  for (const k of ['tasks', 'logs', 'starts', 'notices', 'words', 'quizzes']) sync(k, k, 0, (l, x) => out({ [k]: l.sort((a, b) => (a.at || 0) - (b.at || 0)), ...(k === 'words' ? { gone: x } : {}) }));
  stops.push(onSnapshot(doc(fs, 'cards', me), s => out({ cards: s.data()?.c || {} }), () => { }));
  stops.push(onSnapshot(doc(fs, 'config/group'), s => { const g = s.data(); if (g) out({ goal: { name: g.goal, end: g.end }, weekly: { on: g.weekOn, h: g.weekH }, drive: g.drive, sheet: g.sheet || '', code: g.code }); }, () => { }));
}
const stop = () => { stops.forEach(f => f()); stops = []; me = null; };

async function enter(user) { // is this login still the current one for its name?
  const h = user.email.split('.')[0]; me = h;
  try { const s = await getDoc(doc(fs, 'members', h)); if (s.exists() && s.data().uid !== user.uid) throw fail('permission-denied'); }
  catch (e) { if (e.code === 'permission-denied') { me = null; await signOut(auth); return out({ in: false, ready: true, replaced: true }); } } // no internet: carry on with what is saved
  out({ in: true, ready: true, me: h }); listen();
}

const DB = {
  start(cb) { out = cb; onAuthStateChanged(auth, u => { if (busy) return; if (u) enter(u); else { stop(); out({ in: false, ready: true }); } }); },
  me: () => me, newId: () => rnd(20),

  async login(name, pass, code) {
    name = clean(name); const h = await sha(name.toLowerCase()); busy = true;
    try {
      let s; try { s = await getDoc(doc(fs, 'names', h)); } catch (e) { throw fail(e.code === 'unavailable' ? 'offline' : e.code); }
      if (s.exists()) { const u = await signInWithEmailAndPassword(auth, mail(h, s.data().v), pass); await enter(u.user); return {}; }
      const v = rnd(12), u = await createUserWithEmailAndPassword(auth, mail(h, v), pass);
      try {
        const b = writeBatch(fs); let made = '';
        if (!code) {
          let g = null; try { g = await getDoc(doc(fs, 'config/group')); } catch (e) { if (e.code !== 'permission-denied') throw e; }
          if (!g || g.exists()) throw fail('need-code');
          made = code = rnd(8); b.set(doc(fs, 'config/group'), { code, goal: '', end: '', weekOn: false, weekH: 15, drive: '' });
        }
        b.set(doc(fs, 'names', h), { v });
        b.set(doc(fs, 'members', h), { name, uid: u.user.uid, code: code.trim().toLowerCase(), at: Date.now(), u: serverTimestamp() });
        await b.commit(); await enter(u.user); return { made };
      } catch (e) { await deleteUser(u.user).catch(() => { }); throw e.code === 'permission-denied' ? fail('bad-code') : e; }
    } finally { busy = false; }
  },
  async logout(token) { // unsent work goes first, then this phone forgets the group
    busy = true; // stay on the waiting screen until the app has reloaded
    if (token) await deleteDoc(doc(fs, 'devices', await sha(token))).catch(() => { });
    await Promise.race([waitForPendingWrites(fs), new Promise(r => setTimeout(r, 4000))]).catch(() => { });
    stop(); Object.keys(localStorage).filter(k => k.startsWith('ebar:')).forEach(k => localStorage.removeItem(k));
    await signOut(auth); await terminate(fs).catch(() => { }); await clearIndexedDbPersistence(fs).catch(() => { }); location.reload();
  },

  put(col, id, data) { const { id: _, u, ...x } = data; for (const k in x) if (x[k] === undefined) delete x[k]; return setDoc(doc(fs, col, id), { ...x, u: serverTimestamp() }); },
  del(col, data) { return DB.put(col, data.id, { ...data, x: true }); },
  say(peer, id, data) { return setDoc(doc(fs, `rooms/${roomOf(peer)}/msgs`, id), { ...data, u: serverTimestamp() }); },
  unsay(peer, d) { return DB.say(peer, d.id, { p: d.p, at: d.at, text: '', x: true }); },
  cards(c) { return setDoc(doc(fs, 'cards', me), { c }, { merge: true }); }, // only my own flashcard days; sends just the changed ones
  colour(n) { return updateDoc(doc(fs, 'members', me), { color: n, u: serverTimestamp() }); },
  group(g) { return setDoc(doc(fs, 'config/group'), g, { merge: true }); },
  async device(token, prefs) { return setDoc(doc(fs, 'devices', await sha(token)), { m: me, token, prefs }); },

  async makeReset(who) {
    const r = rnd(28), n = rnd(20), b = writeBatch(fs);
    b.set(doc(fs, 'resets', r), { m: who, n, at: serverTimestamp() });
    b.set(doc(fs, 'notices', n), { p: me, sys: 'reset', who, text: '', at: Date.now(), u: serverTimestamp() });
    await b.commit(); return { code: `${who}.${r}`, notice: n };
  },
  async useReset(code, pass) {
    const [h, r] = code.trim().split('.'); if (!/^[0-9a-f]{32}$/.test(h) || !/^[a-z0-9]{28}$/.test(r || '')) throw fail('bad-reset');
    busy = true;
    try {
      const v = rnd(12), u = await createUserWithEmailAndPassword(auth, mail(h, v), pass);
      try {
        const b = writeBatch(fs);
        b.update(doc(fs, 'members', h), { uid: u.user.uid, rid: r, u: serverTimestamp() }); b.set(doc(fs, 'names', h), { v }); b.delete(doc(fs, 'resets', r));
        await b.commit();
      } catch (e) { await deleteUser(u.user).catch(() => { }); throw e.code === 'permission-denied' ? fail('bad-reset') : e; }
      await enter(u.user);
    } finally { busy = false; }
  },
  idToken: () => auth.currentUser.getIdToken(),
  room: roomOf,
};
window.DB = DB;
