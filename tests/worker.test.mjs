import assert from 'node:assert'; import { readFileSync } from 'node:fs'; import { generateKeyPairSync, createSign } from 'node:crypto';
const src = readFileSync(new URL('../worker/worker.js', import.meta.url)), W = (await import('data:text/javascript;base64,' + src.toString('base64'))).default;
const login = generateKeyPairSync('rsa', { modulusLength: 2048 }), svc = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = { SERVICE_ACCOUNT: JSON.stringify({ client_email: 'x@y', private_key: svc.privateKey.export({ type: 'pkcs8', format: 'pem' }) }) };
const f = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v } : v === null ? { nullValue: null } : v instanceof Date ? { timestampValue: v.toISOString() } : Array.isArray(v) ? { arrayValue: v.length ? { values: v.map(f) } : {} } : typeof v === 'object' ? { mapValue: { fields: enc(v) } } : { integerValue: String(v) }, enc = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
const now = new Date(), R = 'projects/ebar-serious/databases/(default)/documents/', prefs = { poke: 0, msg: 0, mention: 0, task: 0, notice: 1, due: 0, done: 1, log: 2 };
const tomorrow = new Date(Date.now() + 6 * 36e5 + 864e5).toISOString().slice(0, 10);
const D = { 'members/a': { name: 'রাফি', uid: 'ua' }, 'members/b': { name: 'নাদিয়া', uid: 'ub' }, 'members/c': { name: 'ইমরান', uid: 'uc' }, 'devices/1': { m: 'a', token: 'TA', prefs }, 'devices/2': { m: 'b', token: 'TB', prefs }, 'devices/3': { m: 'c', token: 'TC', prefs },
  'tasks/T1': { name: 'Part 1.2 Writing', h: 2, by: 'a', due: tomorrow, u: now }, 'logs/L1': { p: 'a', task: 'T1', min: 90, done: true, u: now }, 'logs/L2': { p: 'a', task: null, min: 30, done: false, u: now }, 'notices/N1': { p: 'a', text: '@নাদিয়া দেখো', u: now }, 'notices/OLD': { p: 'a', text: 'x', u: new Date(Date.now() - 7e6) }, 'notices/B': { p: 'b', text: 'hi', u: now },
  'rooms/group/msgs/M1': { p: 'a', text: 'হাই', u: now }, 'rooms/a_b/msgs/P1': { p: 'a', text: 'পড়তে বসো!', poke: true, u: now }, 'rooms/b_c/msgs/X': { p: 'b', text: 'secret', u: now } };
let VER = null, sent = [], gone = [], dead = '';
globalThis.fetch = async (u, o = {}) => { u = String(u); const J = (x, status = 200) => new Response(JSON.stringify(x), { status });
  if (u.includes('/jwk/')) return J({ keys: [{ ...login.publicKey.export({ format: 'jwk' }), kid: 'k', alg: 'RS256' }] });
  if (u.endsWith('/version.json')) return VER ? J(VER) : J({}, 404);
  if (u.includes('oauth2')) return J({ access_token: 'AT' }); assert.equal(o.headers.Authorization, 'Bearer AT');
  if (u.includes('fcm')) { const m = JSON.parse(o.body).message; if (m.token === dead) return J({}, 404); sent.push([m.token, m.android.notification.channel_id, m.notification.title, m.notification.body, m.data.go, m.data.room]); return J({}); }
  if (u.endsWith(':runQuery')) { const q = JSON.parse(o.body).structuredQuery, w = q.where?.fieldFilter; return J([{ readTime: 'x' }, ...Object.entries(D).filter(([k, v]) => k.startsWith(q.from[0].collectionId + '/') && (!w || (w.op === 'EQUAL' ? v[w.field.fieldPath] === w.value.stringValue : v[w.field.fieldPath] >= w.value.stringValue))).map(([k, v]) => ({ document: { name: R + k, fields: enc(v) } }))]); }
  const k = u.split('/documents/')[1]; if (o.method === 'PATCH') { D[k] = { code: +JSON.parse(o.body).fields.code.integerValue }; return J({}); } if (o.method === 'DELETE') { gone.push(k); return J({}); } return D[k] ? J({ name: R + k, fields: enc(D[k]) }) : J({}, 404); };
const jwt = (c = {}, key = login.privateKey) => { const b = x => Buffer.from(JSON.stringify(x)).toString('base64url'), s = b({ alg: 'RS256', kid: 'k' }) + '.' + b({ aud: 'ebar-serious', iss: 'https://securetoken.google.com/ebar-serious', exp: Date.now() / 1e3 + 999, sub: 'ua', email: 'a.v@ebar-serious.firebaseapp.com', ...c }); return s + '.' + createSign('RSA-SHA256').update(s).sign(key).toString('base64url'); };
const go = async (q, t = jwt()) => { sent = []; const r = await W.fetch(new Request('https://w/send', { method: 'POST', headers: { Authorization: 'Bearer ' + t }, body: JSON.stringify(q) }), env); return r.status; };
assert.equal(await go({ t: 'msg', room: 'group', id: 'M1' }), 200); assert.deepEqual(sent.map(x => x[0]), ['TB', 'TC']); assert.equal(sent[0][1], 'loud');
await go({ t: 'msg', room: 'a_b', id: 'P1' }); assert.deepEqual(sent, [['TB', 'loud', 'রাফি তোমাকে খোঁচা দিয়েছে', 'পড়তে বসো!', 'chat', 'a']]);
await go({ t: 'msg', room: 'b_c', id: 'X' }); assert.equal(sent.length, 0, 'not in that room');
await go({ t: 'log', id: 'L1', lv: 3 }); assert.equal(sent[0][1], 'quiet'); assert.equal(sent[0][3], 'Part 1.2 Writing, ১ ঘণ্টা ৩০ মিনিট। লেভেল ৩!');
await go({ t: 'log', id: 'L2' }); assert.equal(sent.length, 0, 'turned off');
await go({ t: 'notice', id: 'N1' }); assert.deepEqual(sent.map(x => [x[0], x[1]]), [['TB', 'loud'], ['TC', 'quiet']]);
await go({ t: 'notice', id: 'OLD' }); assert.equal(sent.length, 0); await go({ t: 'notice', id: 'B' }); assert.equal(sent.length, 0, "someone else's");
await go({ t: 'task', id: 'T1' }); assert.equal(sent[0][3], 'Part 1.2 Writing, ২ ঘণ্টা');
D['quizzes/a_2027-01-08'] = { p: 'a', date: '2027-01-08', n: 10, right: 7, u: now }; D['quizzes/b_2027-01-03'] = { p: 'b', date: '2027-01-03', n: 10, right: 9, u: now }; D['quizzes/c_2026-12-20'] = { p: 'c', date: '2026-12-20', n: 10, right: 9, u: now };
await go({ t: 'quiz', id: 'a_2027-01-08' }); assert.deepEqual(sent.map(x => [x[0], x[2], x[3], x[4]]), [['TB', 'রাফি শব্দের চ্যালেঞ্জ দিয়েছে', '১০-এ ৭। তুমি আজ এখনো দাওনি।', 'words']], 'only friends who play'); await go({ t: 'quiz', id: 'b_2027-01-03' }); assert.equal(sent.length, 0, "someone else's score"); await go({ t: 'quiz', id: '../members/a' }); assert.equal(sent.length, 0);
for (const k of ['a_2027-01-08', 'b_2027-01-03', 'c_2026-12-20']) delete D['quizzes/' + k];
dead = 'TB'; await go({ t: 'task', id: 'T1' }); assert.deepEqual(gone, ['devices/2']); dead = '';
assert.equal(await go({ t: 'task', id: 'T1' }, jwt({}, svc.privateKey)), 401, 'forged'); assert.equal(await go({}, jwt({ exp: 1 })), 401); assert.equal(await go({}, jwt({ aud: 'other' })), 401); assert.equal(await go({}, 'junk'), 401);
assert.equal(await go({}, jwt({ sub: 'old' })), 403, 'login replaced by a reset'); assert.equal(await go({}, jwt({ email: 'zz.v@x' })), 403);
const DAY = d => new Date(Date.now() + 6 * 36e5 + d * 864e5).toISOString().slice(0, 10), at = async h => { sent = []; await W.scheduled({ scheduledTime: Date.parse(DAY(0) + 'T00:00:00Z') + (h - 6) * 36e5 }, env); return sent.map(x => [x[0], x[2], x[3]]); };
D['tasks/T2'] = { name: 'Map', h: 1, by: 'a', due: DAY(0), u: now }; D['tasks/T3'] = { name: 'Part 2', h: 1, by: 'a', due: DAY(1), u: now };
assert.deepEqual(await at(19), [['TA', 'কাল শেষ দিন', 'Part 2 এখনো বাকি।'], ['TB', 'কাল শেষ দিন', 'Part 1.2 Writing, Part 2 এখনো বাকি।'], ['TC', 'কাল শেষ দিন', 'Part 1.2 Writing, Part 2 এখনো বাকি।']], 'phones that never chose: 7 pm, a day before; a finished T1');
assert.deepEqual(await at(8), []); const set = (k, o) => D[k].prefs = { ...prefs, ...o };
set('devices/1', { at: 8, days: [0, 1] }); set('devices/2', { at: 0, days: [0] }); set('devices/3', { days: [] }); D['devices/4'] = { m: 'a', token: 'TA2', prefs: { ...prefs, at: 8, days: [0], due: 2 } };
assert.deepEqual(await at(8), [['TA', 'আজ শেষ দিন', 'Map এখনো বাকি।'], ['TA', 'কাল শেষ দিন', 'Part 2 এখনো বাকি।']]); assert.deepEqual(await at(0), [['TB', 'আজ শেষ দিন', 'Map এখনো বাকি।']], 'midnight'); assert.deepEqual(await at(19), []);
// a new version: told once, only to phones with an older one, and trouble there never stops the reminders
VER = { code: 14, name: '1.2' }; set('devices/2', { code: 14 }); assert.deepEqual(await at(3), [['TA', 'নতুন ভার্সন ১.২ এসেছে', 'চাপ দিয়ে নামাও। না এলে: ebar.xdimension.pro.bd/get'], ['TC', 'নতুন ভার্সন ১.২ এসেছে', 'চাপ দিয়ে নামাও। না এলে: ebar.xdimension.pro.bd/get'], ['TA2', 'নতুন ভার্সন ১.২ এসেছে', 'চাপ দিয়ে নামাও। না এলে: ebar.xdimension.pro.bd/get']]); assert.equal(sent[0][4], 'update'); assert.deepEqual(await at(3), []); VER = { code: 'x' }; assert.deepEqual(await at(3), []); VER = null; assert.equal((await at(8)).length, 2);
for (const [o, w] of [['https://ebar.xdimension.pro.bd', true], ['https://ebar-serious.pages.dev', true], ['https://ebar-serious-app.shad-dev26.workers.dev', true], ['https://evil.example', false]]) assert.equal((await W.fetch(new Request('https://w/send', { method: 'OPTIONS', headers: { Origin: o } }), env)).headers.get('Access-Control-Allow-Origin') === o, w);
const h = await (await W.fetch(new Request('https://w/r'), env)).text(); assert(h.includes('{32}\\.[a-z0-9]{28}')); console.log('worker OK');
