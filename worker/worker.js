// Sends phone notifications for Ebar Serious!. Runs on Cloudflare's free plan.
// Needs one secret, SERVICE_ACCOUNT: the JSON key file from Firebase. Never put that key in this repo.
const PROJECT = 'ebar-serious', DB = `projects/${PROJECT}/databases/(default)/documents`, API = 'https://firestore.googleapis.com/v1/';
const b64 = x => btoa(typeof x === 'string' ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const txt = s => new TextEncoder().encode(s);
const RSA = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };

// ---- Who is calling? Checks the login that Firebase gave the app.
let keys, keysAt = 0;
async function caller(req) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''), [h, p, s] = t.split('.'); if (!s) return null;
  const head = JSON.parse(new TextDecoder().decode(unb(h))), c = JSON.parse(new TextDecoder().decode(unb(p))), now = Date.now() / 1000;
  if (!keys || Date.now() - keysAt > 36e5) { keys = (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys; keysAt = Date.now(); }
  const k = keys.find(x => x.kid === head.kid);
  if (!k || head.alg !== 'RS256' || c.aud !== PROJECT || c.iss !== 'https://securetoken.google.com/' + PROJECT || !(c.exp > now) || !c.sub) return null;
  const key = await crypto.subtle.importKey('jwk', k, RSA, false, ['verify']);
  if (!await crypto.subtle.verify(RSA.name, key, unb(s), txt(h + '.' + p))) return null;
  return { uid: c.sub, m: String(c.email || '').split('.')[0] };
}

// ---- Our own access to Firestore and to the notification service.
let access, accessEnd = 0;
async function token(env) {
  if (access && Date.now() < accessEnd) return access;
  const a = JSON.parse(env.SERVICE_ACCOUNT), now = Math.floor(Date.now() / 1000);
  const body = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64(JSON.stringify({ iss: a.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const key = await crypto.subtle.importKey('pkcs8', unb(a.private_key.replace(/-----[^-]+-----|\s/g, '')), RSA, false, ['sign']);
  const jwt = body + '.' + b64(await crypto.subtle.sign(RSA.name, key, txt(body)));
  const r = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt })).json();
  if (!r.access_token) throw new Error('no access: ' + r.error);
  access = r.access_token; accessEnd = Date.now() + 3e6; return access;
}
const val = v => { const [k, x] = Object.entries(v)[0]; return k === 'integerValue' || k === 'doubleValue' ? +x : k === 'timestampValue' ? Date.parse(x) : k === 'mapValue' ? obj(x) : k === 'nullValue' ? null : k === 'arrayValue' ? (x.values || []).map(val) : x; };
const obj = d => Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, val(v)]));
const row = d => ({ ...obj(d), id: d.name.split('/').pop(), _: d.name });
const call = async (env, url, o = {}) => fetch(url, { ...o, headers: { Authorization: 'Bearer ' + await token(env), 'Content-Type': 'application/json' } });
async function get(env, path) { const r = await call(env, API + DB + '/' + path); return r.ok ? row(await r.json()) : null; }
async function all(env, from, field, value, op = 'EQUAL') { // whole small list, or only rows where field == value
  const q = { from: [{ collectionId: from }], limit: 1000 }; if (field) q.where = { fieldFilter: { field: { fieldPath: field }, op, value: { stringValue: value } } };
  const r = await call(env, API + DB + ':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery: q }) }); if (!r.ok) throw new Error('query ' + r.status);
  return (await r.json()).filter(x => x.document).map(x => row(x.document)).filter(x => !x.x);
}

// kind = which of the sound settings applies. Each phone chose 0 sound, 1 silent, 2 off.
async function deliver(env, list, phones) { // list: [{to, kind, title, body, data}], with phone for one phone only
  phones ||= await all(env, 'devices'); const jobs = [];
  for (const n of list) for (const d of phones.filter(d => d.m === n.to && (!n.phone || n.phone === d.id))) {
    const how = d.prefs?.[n.kind] ?? 0; if (how === 2) continue;
    jobs.push(call(env, `https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, { method: 'POST', body: JSON.stringify({ message: { token: d.token, notification: { title: n.title, body: n.body.slice(0, 300) }, data: n.data, android: { priority: 'HIGH', ttl: '86400s', notification: { channel_id: how === 1 ? 'quiet' : 'loud' } } } }) })
      .then(r => { if (r.status === 404) return call(env, API + d._, { method: 'DELETE' }); if (!r.ok) console.log('send failed', r.status); })); // 404: the app was removed from that phone
  }
  await Promise.all(jobs); return jobs.length;
}
const bn = x => String(x).replace(/\d/g, c => '০১২৩৪৫৬৭৮৯'[c]);
const dur = m => [m >= 60 && bn(Math.floor(m / 60)) + ' ঘণ্টা', (m % 60 || m < 60) && bn(m % 60) + ' মিনিট'].filter(Boolean).join(' ');
const okId = s => typeof s === 'string' && /^[A-Za-z0-9_]{1,80}$/.test(s);

// The app only says "I just saved X". The words come from the database, so nobody can fake a message.
async function notesFor(env, me, q) {
  const people = await all(env, 'members'), name = id => people.find(p => p.id === id)?.name || '', others = people.map(p => p.id).filter(id => id !== me);
  const fresh = d => d && !d.x && (d.p ?? d.by) === me && Date.now() - d.u < 6e5;
  if (q.t === 'quiz') { // only friends who also took a challenge this week
    if (!/^\w{1,40}_\d{4}-\d\d-\d\d$/.test(q.id)) return []; const d = await get(env, 'quizzes/' + q.id); if (!fresh(d)) return [];
    const week = await all(env, 'quizzes', 'date', new Date(Date.parse(d.date) - 6 * 864e5).toISOString().slice(0, 10), 'GREATER_THAN_OR_EQUAL');
    return others.filter(id => week.some(x => x.p === id)).map(to => ({ to, kind: 'quiz', title: `${name(me)} শব্দের চ্যালেঞ্জ দিয়েছে`, body: `${bn(d.n)}-এ ${bn(d.right)}।${week.some(x => x.p === to && x.date === d.date) ? '' : ' তুমি আজ এখনো দাওনি।'}`, data: { go: 'words' } }));
  }
  if (!okId(q.id)) return [];
  if (q.t === 'msg') {
    if (!okId(q.room)) return []; const inside = q.room === 'group' ? others : q.room.split('_').includes(me) ? q.room.split('_').filter(x => x !== me && others.includes(x)) : [];
    const d = await get(env, `rooms/${q.room}/msgs/${q.id}`); if (!fresh(d)) return [];
    const data = { go: 'chat', room: q.room === 'group' ? 'group' : me };
    return inside.map(to => d.poke ? { to, kind: 'poke', title: `${name(me)} তোমাকে খোঁচা দিয়েছে`, body: d.text, data } : { to, kind: 'msg', title: name(me) + (q.room === 'group' ? ' (গ্রুপ)' : ''), body: d.text, data });
  }
  const list = { task: 'tasks', log: 'logs', notice: 'notices' }[q.t]; if (!list) return [];
  const d = await get(env, `${list}/${q.id}`); if (!fresh(d)) return [];
  if (q.t === 'task') return others.map(to => ({ to, kind: 'task', title: `${name(me)} নতুন টাস্ক দিয়েছে`, body: `${d.name}, ${bn(d.h)} ঘণ্টা`, data: { go: 'tasks' } }));
  if (q.t === 'notice') { const text = d.sys ? `${name(d.who)}-এর জন্য পাসওয়ার্ড রিসেট করার লিংক বানিয়েছে` : d.text; return others.map(to => { const hit = d.sys ? d.who === to : text.includes('@সবাই') || text.includes('@' + name(to)); return { to, kind: hit ? 'mention' : 'notice', title: hit && !d.sys ? `${name(me)} তোমাকে মেনশন করেছে` : `${name(me)} নোটিশ দিয়েছে`, body: text, data: { go: 'notice' } }; }); }
  const task = d.task && okId(d.task) ? await get(env, 'tasks/' + d.task) : null, lv = Number.isInteger(q.lv) && q.lv > 1 && q.lv < 1000 ? ` লেভেল ${bn(q.lv)}!` : '';
  return others.map(to => ({ to, kind: d.done ? 'done' : 'log', title: d.done ? `${name(me)} টাস্ক শেষ করেছে` : `${name(me)} পড়েছে`, body: `${task ? task.name : 'অতিরিক্ত অনুশীলন'}, ${dur(d.min)}${d.done || lv ? '।' : ''}${lv}`, data: { go: 'board' } }));
}

// The group's word sheet as CSV. The address comes from the group's own settings, never from the request.
async function sheet(env) {
  const g = await get(env, 'config/group'), m = String(g?.sheet || '').match(/^([\w-]{20,80})(?:\/(\d{1,12}))?$/); if (!m) return { error: 'none' };
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv${m[2] ? '&gid=' + m[2] : ''}`, { headers: { 'Cache-Control': 'no-cache' } });
  if (r.status === 404 || r.status === 400) return { error: 'gone' }; if (!r.ok || !/text\/csv/.test(r.headers.get('Content-Type') || '')) return { error: r.status >= 500 || r.status === 429 ? 'busy' : 'private' };
  const text = await r.text(); return text.length > 2e6 ? { error: 'big' } : { text };
}

// A newer app on the website? Tells every phone that still has an older one, once for each version.
const SITE = 'https://ebar.xdimension.pro.bd';
async function release(env) {
  const r = await fetch(SITE + '/version.json', { headers: { 'Cache-Control': 'no-cache' } }); if (!r.ok) return; const v = await r.json(); if (!(Number.isInteger(v.code) && v.code >= 14)) return; // 14 is the first build that knows about this
  const told = await get(env, 'config/version'); if (told && told.code >= v.code) return;
  const w = await call(env, API + DB + '/config/version', { method: 'PATCH', body: JSON.stringify({ fields: { code: { integerValue: String(v.code) } } }) }); if (!w.ok) throw new Error('save ' + w.status);
  const old = (await all(env, 'devices')).filter(d => !(d.prefs?.code >= v.code)), name = bn(String(v.name).slice(0, 10));
  await deliver(env, old.map(d => ({ to: d.m, phone: d.id, kind: 'update', title: `নতুন ভার্সন ${name} এসেছে`, body: `চাপ দিয়ে নামাও। না এলে: ${SITE.slice(8)}/get`, data: { go: 'update' } })), old);
}

const RESET = `<!doctype html><html lang="bn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Ebar Serious!</title><style>body{margin:0;padding:56px 20px;font:18px/1.5 sans-serif;color:#1b1d20;background:#fff;max-width:480px}h1{font-size:32px;margin:0}a{display:block;margin:24px 0;padding:14px;border-radius:8px;background:#1b1d20;color:#fff;text-align:center;text-decoration:none;font-weight:600}code{word-break:break-all;font-size:15px}</style><h1>Ebar Serious!</h1><p>নতুন পাসওয়ার্ড দিতে অ্যাপটা খোলো।</p><a id="a">অ্যাপে খোলো</a><p>ফোনে অ্যাপ না থাকলে <a id="w" style="display:inline;margin:0;padding:0;background:none;color:inherit;text-decoration:underline">ব্রাউজারে খোলো</a>।</p><p>না খুললে অ্যাপে "পাসওয়ার্ড ভুলে গেছ?" চেপে এই কোডটা দাও:</p><code id="c"></code><script>const c=location.hash.slice(1);if(/^[0-9a-f]{32}\\.[a-z0-9]{28}$/.test(c)){document.getElementById('a').href='intent://r/'+c+'#Intent;scheme=ebar;package=bd.ami.ebarserious;end';document.getElementById('w').href='https://ebar.xdimension.pro.bd/#'+c;document.getElementById('c').textContent=c}else document.body.textContent='লিংকটা ঠিক নেই।'</script></html>`;

const APPS = ['https://appassets.androidplatform.net', 'https://ebar.xdimension.pro.bd', 'https://ebar-serious.pages.dev', 'https://ebar-serious-app.shad-dev26.workers.dev']; // the phone app, the browser version and its older addresses

export default {
  async fetch(req, env) {
    const from = req.headers.get('Origin'), cors = { 'Access-Control-Allow-Origin': APPS.includes(from) ? from : APPS[0], Vary: 'Origin', 'Access-Control-Allow-Headers': 'Authorization, Content-Type' }, { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (pathname === '/r') return new Response(RESET, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    if (!['/send', '/sheet'].includes(pathname) || req.method !== 'POST') return new Response('Ebar Serious!', { status: pathname === '/' ? 200 : 404 });
    try {
      const who = await caller(req).catch(() => null); if (!who || !okId(who.m)) return new Response('login', { status: 401, headers: cors });
      const m = await get(env, 'members/' + who.m); if (!m || m.uid !== who.uid) return new Response('member', { status: 403, headers: cors });
      if (pathname === '/sheet') { const r = await sheet(env); return new Response(r.text ?? r.error, { status: r.error ? 409 : 200, headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' } }); }
      const sent = await deliver(env, await notesFor(env, who.m, await req.json()));
      return Response.json({ sent }, { headers: cors });
    } catch (e) { console.log(e.message); return new Response('error', { status: 500, headers: cors }); }
  },
  async scheduled(event, env) { // every hour: is there a new version, and whose chosen reminder time is it? (Bangladesh time)
    await release(env).catch(e => console.log('release', e.message));
    const now = event.scheduledTime + 6 * 36e5, hour = new Date(now).getUTCHours(), phones = await all(env, 'devices');
    const due = phones.filter(d => (d.prefs?.at ?? 19) === hour && d.prefs?.due !== 2 && (d.prefs?.days ?? [1]).length); if (!due.length) return;
    const people = await all(env, 'members'), notes = [];
    for (const n of [0, 1, 2]) {
      const want = due.filter(d => (d.prefs?.days ?? [1]).includes(n) && people.some(p => p.id === d.m)); if (!want.length) continue;
      const left = {}; // member -> names of unfinished tasks
      for (const t of await all(env, 'tasks', 'due', new Date(now + n * 864e5).toISOString().slice(0, 10))) {
        const done = new Set((await all(env, 'logs', 'task', t.id)).filter(l => l.done).map(l => l.p));
        for (const m of new Set(want.map(d => d.m))) if (!done.has(m)) (left[m] ||= []).push(t.name);
      }
      for (const d of want) if (left[d.m]) notes.push({ to: d.m, phone: d.id, kind: 'due', title: ['আজ', 'কাল', 'পরশু'][n] + ' শেষ দিন', body: left[d.m].join(', ') + ' এখনো বাকি।', data: { go: 'tasks' } });
    }
    if (notes.length) await deliver(env, notes, phones);
  }
};
