// Tries to break in. Run inside the Firebase emulator.
import { initializeTestEnvironment, assertFails as no, assertSucceeds as yes } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, collection, writeBatch, serverTimestamp as ts, Timestamp, query, where, orderBy } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
const env = await initializeTestEnvironment({ projectId: 'ebar-serious', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } }); await env.clearFirestore();
const as = (uid, h, v = 'v') => env.authenticatedContext(uid, { email: `${h}.${v}@ebar-serious.firebaseapp.com` }).firestore();
const A = as('ua', 'a'), B = as('ub', 'b'), C = as('uc', 'c'), X = as('ux', 'x'), out = env.unauthenticatedContext().firestore();
const join = (db, h, uid, code, v = 'v', o = {}) => { const b = writeBatch(db); if (o.found) b.set(doc(db, 'config/group'), { code: o.found, goal: '', end: '', weekOn: false, weekH: 15, drive: '' }); b.set(doc(db, 'names', h), { v }); b.set(doc(db, 'members', h), { name: h, uid, code, at: 1, u: ts() }); return b.commit(); };
await yes(getDoc(doc(A, 'config/group'))); await yes(join(A, 'a', 'ua', 'codecode', 'v', { found: 'codecode' }));
await no(getDoc(doc(X, 'config/group'))); await no(join(X, 'x', 'ux', 'wrongone')); await no(join(X, 'x', 'ux', 'newgroup', 'v', { found: 'newgroup' })); await no(join(X, 'b', 'ux', 'codecode')); await no(join(X, 'x', 'other', 'codecode'));
await yes(join(B, 'b', 'ub', 'codecode')); await yes(join(C, 'c', 'uc', 'codecode'));
const task = { name: 'T', link: '', note: '', h: 2, due: null, by: 'a', at: 1, u: ts() }, log = { p: 'a', task: 'T1', min: 60, date: '2026-12-30', at: 1, key: '', stuck: '', done: true, u: ts() };
await yes(setDoc(doc(A, 'tasks/T1'), task)); await yes(setDoc(doc(A, 'logs/L1'), log)); await yes(getDocs(query(collection(B, 'tasks'), where('u', '>', Timestamp.fromMillis(0)), orderBy('u'))));
for (const c of ['members', 'tasks', 'logs', 'starts', 'notices', 'rooms/group/msgs', 'devices', 'resets', 'names', 'config']) { await no(getDocs(collection(X, c))); await no(getDocs(collection(out, c))); }
await yes(getDoc(doc(out, 'names/a'))); await no(getDoc(doc(out, 'members/a'))); await no(getDoc(doc(X, 'tasks/T1')));
await no(setDoc(doc(B, 'tasks/T1'), task)); await no(setDoc(doc(B, 'tasks/T1'), { ...task, by: 'b' })); await no(setDoc(doc(B, 'tasks/T2'), task)); await no(deleteDoc(doc(A, 'tasks/T1')));
await no(setDoc(doc(B, 'logs/L1'), { ...log, min: 1 })); await no(setDoc(doc(B, 'logs/L2'), log)); await no(setDoc(doc(A, 'logs/L3'), { ...log, min: 5000 })); await no(setDoc(doc(A, 'logs/L3'), { ...log, u: Timestamp.fromMillis(1) })); await no(setDoc(doc(A, 'logs/a"b'), log)); await yes(setDoc(doc(A, 'logs/L1'), { ...log, x: true }));
await yes(updateDoc(doc(B, 'config/group'), { goal: 'IELTS' })); await no(updateDoc(doc(B, 'config/group'), { code: 'mycode12' })); await no(updateDoc(doc(X, 'config/group'), { goal: 'x' }));
const msg = p => ({ p, at: 1, text: 'hi', u: ts() });
await yes(setDoc(doc(A, 'rooms/a_b/msgs/m1'), msg('a'))); await yes(getDocs(collection(B, 'rooms/a_b/msgs'))); await no(getDocs(collection(C, 'rooms/a_b/msgs'))); await no(setDoc(doc(C, 'rooms/a_b/msgs/m2'), msg('c'))); await no(setDoc(doc(B, 'rooms/a_b/msgs/m3'), msg('a'))); await no(setDoc(doc(A, 'rooms/a_b/msgs/m1'), msg('a')).then(() => updateDoc(doc(B, 'rooms/a_b/msgs/m1'), { text: 'x', u: ts() })));
await yes(setDoc(doc(A, 'devices/d1'), { m: 'a', token: 't', prefs: {} })); await no(getDoc(doc(B, 'devices/d1'))); await no(setDoc(doc(B, 'devices/d2'), { m: 'a', token: 't', prefs: {} }));
await no(setDoc(doc(B, 'rooms/a_b/msgs/m1'), { p: 'a', at: 1, text: '', x: true, u: ts() })); await no(updateDoc(doc(A, 'rooms/a_b/msgs/m1'), { text: 'edited', u: ts() })); await yes(setDoc(doc(A, 'rooms/a_b/msgs/m1'), { p: 'a', at: 1, text: '', x: true, u: ts() }));
// vocabulary
const word = { p: 'a', w: 'lucid', m: 'clear', s: '', a: '', e: '', at: 1, u: ts() }, qz = { p: 'a', date: '2026-12-30', n: 2, right: 1, at: 1, q: ['w1:m:1', 'w2:s:0'], u: ts() };
for (const c of ['words', 'quizzes', 'cards']) { await no(getDocs(collection(X, c))); await no(getDocs(collection(out, c))); }
await yes(setDoc(doc(A, 'words/w1'), word)); await yes(getDocs(collection(B, 'words'))); await no(setDoc(doc(B, 'words/w1'), word)); await no(setDoc(doc(B, 'words/w1'), { ...word, p: 'b' })); await no(setDoc(doc(B, 'words/w2'), word)); await no(setDoc(doc(X, 'words/w2'), { ...word, p: 'x' })); await no(setDoc(doc(A, 'words/w3'), { ...word, m: '' })); await no(setDoc(doc(A, 'words/w3'), { ...word, w: 'x'.repeat(41) })); await yes(setDoc(doc(A, 'words/w1'), { ...word, x: true }));
await no(setDoc(doc(A, 'quizzes/a_2026-12-30'), { ...qz, right: 3 })); await no(setDoc(doc(A, 'quizzes/a_2026-12-31'), qz)); await no(setDoc(doc(B, 'quizzes/a_2026-12-30'), qz)); await no(setDoc(doc(B, 'quizzes/b_2026-12-30'), qz)); await no(setDoc(doc(A, 'quizzes/a_2026-12-30'), { ...qz, n: 50, right: 50 })); await yes(setDoc(doc(A, 'quizzes/a_2026-12-30'), qz)); await no(setDoc(doc(A, 'quizzes/a_2026-12-30'), { ...qz, right: 2 })); await no(deleteDoc(doc(A, 'quizzes/a_2026-12-30'))); await yes(getDocs(collection(B, 'quizzes')));
await yes(getDoc(doc(A, 'cards/a'))); await yes(setDoc(doc(A, 'cards/a'), { c: { w1: [1, '2027-01-02'] } }, { merge: true })); await yes(setDoc(doc(A, 'cards/a'), { c: { w2: [0, '2027-01-01'] } }, { merge: true })); await no(getDoc(doc(B, 'cards/a'))); await no(setDoc(doc(B, 'cards/a'), { c: {} })); await no(setDoc(doc(X, 'cards/x'), { c: {} }));
await yes(updateDoc(doc(A, 'members/a'), { color: 3, u: ts() })); await no(updateDoc(doc(A, 'members/a'), { color: 10, u: ts() })); await no(updateDoc(doc(A, 'members/a'), { color: 1, name: 'z', u: ts() })); await no(updateDoc(doc(B, 'members/a'), { color: 1, u: ts() })); await no(updateDoc(doc(A, 'members/a'), { uid: 'zz', u: ts() }));
// password reset
const R = 'r'.repeat(28), R2 = 's'.repeat(28), make = (db, by, m, r, n, notice = true) => { const b = writeBatch(db); b.set(doc(db, 'resets', r), { m, n, at: ts() }); if (notice) b.set(doc(db, 'notices', n), { p: by, sys: 'reset', who: m, text: '', at: 1, u: ts() }); return b.commit(); };
const use = (db, h, uid, r, v, del = true) => { const b = writeBatch(db); b.update(doc(db, 'members', h), { uid, rid: r, u: ts() }); b.set(doc(db, 'names', h), { v }); if (del) b.delete(doc(db, 'resets', r)); return b.commit(); };
await no(make(A, 'a', 'b', R, 'n0', false)); await no(make(X, 'x', 'b', R, 'n0')); await yes(make(A, 'a', 'b', R, 'n1')); await no(getDoc(doc(B, 'resets', R))); await no(setDoc(doc(A, 'notices/n1'), { p: 'a', text: 'hidden', at: 1, u: ts(), x: true }));
const N = as('un', 'b', 'v2'), Z = as('uz', 'c', 'v2');
await no(use(N, 'b', 'un', 'q'.repeat(28), 'v2')); await no(use(Z, 'c', 'uz', R, 'v2')); await no(use(N, 'b', 'un', R, 'v2', false)); await no(updateDoc(doc(N, 'names/b'), { v: 'v2' }));
await yes(use(N, 'b', 'un', R, 'v2')); await yes(getDoc(doc(N, 'tasks/T1'))); await no(getDoc(doc(B, 'tasks/T1'))); await no(use(as('u3', 'b', 'v3'), 'b', 'u3', R, 'v3'));
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'resets', R2), { m: 'c', n: 'z', at: Timestamp.fromMillis(Date.now() - 3.7e6) })); await no(use(Z, 'c', 'uz', R2, 'v2'));
console.log('rules OK'); await env.cleanup(); process.exit(0);
