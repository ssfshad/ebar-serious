const $ = s => document.querySelector(s), KEY = 'ebar-local';
const COL = ['#2f6299', '#dba33f', '#b9623a', '#3f8464', '#5f3459', '#86bcd6', '#d9899f', '#a99bd6', '#9aa84a', '#7a7f86'], CNAME = ['নীল', 'সোনালি', 'ইট', 'সবুজ', 'বেগুনি', 'আকাশি', 'গোলাপি', 'হালকা বেগুনি', 'জলপাই', 'ধূসর'], LOGO = ['#66829c', '#b07f63', '#5f806b', '#bd9d52', '#9c7480'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const { bn, num } = L, today = () => L.ds(new Date());
// Shared things come from DB (Firebase). Only these stay on this phone alone:
const N = window.Native; // the Android side; missing in a normal browser
const LOCAL = { prefs: { poke: 0, msg: 0, mention: 0, task: 0, notice: 0, due: 0, done: 1, log: 1, quiz: 1, at: 19, days: [1] }, seenNotice: 0, seenChat: {}, setup: false, quiz: null, many: 20, lvl: 0, seenWords: 0 };
let S = { ready: false, in: false, me: null, people: [], goal: { name: '', end: '' }, weekly: { on: false, h: 15 }, drive: '', code: '', tasks: [], logs: [], starts: [], notices: [], chats: [], words: [], gone: [], sheet: '', quizzes: [], cards: {}, ...LOCAL };
try { const o = JSON.parse(localStorage.getItem(KEY)); Object.assign(S, o, { prefs: { ...LOCAL.prefs, ...o.prefs } }); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ prefs: S.prefs, seenNotice: S.seenNotice, seenChat: S.seenChat, setup: S.setup, quiz: S.quiz, many: S.many, lvl: S.lvl, seenWords: S.seenWords })); } catch { } };
// Shows a change at once and sends it. If the server refuses it, DB puts the old value back.
const send = (promise, note) => { promise.then(() => note && push(note)).catch(e => { console.warn(e); toast(e.code === 'permission-denied' ? 'সেভ হয়নি, অনুমতি নেই' : 'সেভ হয়নি, আবার চেষ্টা করো'); }); };
async function push(note) { // asks the sender program to notify the others
  if (!PUSH_URL) return;
  for (const wait of [0, 4000]) {
    await new Promise(r => setTimeout(r, wait));
    try { const r = await fetch(PUSH_URL + '/send', { method: 'POST', headers: { Authorization: 'Bearer ' + await DB.idToken(), 'Content-Type': 'application/json' }, body: JSON.stringify(note) }); if (r.ok || r.status < 500) return; } catch { }
  }
}
let stack = [{ s: 'board' }], sheet = null, draft = {}, month = null, room = 'group', logMode = 'task', editing = null, showDone = false;

const P = id => S.people.find(p => p.id === id) || { id, name: '...', c: 0 }, T = id => S.tasks.find(t => t.id === id), col = id => COL[P(id).c % COL.length];
const poss = n => n + (/[\u09be-\u09cc\u0985-\u0994aeiouAEIOU]$/.test(n) ? 'র' : 'ের');
const nm = id => isMe(id) ? 'তুমি' : esc(P(id).name), isMe = id => id === S.me;
const MON = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const DAY = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const dm = d => { const x = L.pd(d); return bn(x.getDate()) + ' ' + MON[x.getMonth()]; };
const day = d => { const n = L.diff(today(), d); return n === 0 ? 'আজ' : n === 1 ? 'আগামীকাল' : n === -1 ? 'গতকাল' : n > 1 && n < 7 ? DAY[L.pd(d).getDay()] : n < 0 && n > -7 ? bn(-n) + ' দিন আগে' : dm(d); };
const clock = t => { const d = new Date(t), h = d.getHours(); return (h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : h < 20 ? 'সন্ধ্যা' : 'রাত') + ' ' + bn((h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0')); };
const when = t => { const d = L.ds(new Date(t)); return (d === today() ? '' : day(d) + ' ') + clock(t); };
const hr = m => bn(+(m / 60).toFixed(1)) + ' ঘণ্টা';
const dur = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return [h ? bn(h) + ' ঘণ্টা' : '', r || !h ? bn(r) + ' মিনিট' : ''].filter(Boolean).join(' '); };
const url = u => { u = String(u || '').trim(); if (!u) return ''; if (!/^[a-z][\w+.-]*:/i.test(u)) u = 'https://' + u; try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes('.') ? x.href : null; } catch { return null; } };
const tname = id => esc(T(id)?.name || 'মুছে ফেলা টাস্ক');
const kind = u => /drive\.google|docs\.google/.test(u) ? 'ড্রাইভ' : /youtu/.test(u) ? 'ভিডিও' : u ? 'ওয়েবসাইট' : '';
const ment = t => { let h = esc(t); ['সবাই', ...S.people.map(p => p.name)].sort((a, b) => b.length - a.length).forEach(n => h = h.split('@' + esc(n)).join(`<b>@\u2060${esc(n)}</b>`)); return h.replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener" style="text-decoration:underline">${u}</a>`); };
const hitsMe = n => n.p !== S.me && (n.text.includes('@সবাই') || n.text.includes('@' + P(S.me).name));

const I = (d, s = 22, w = 1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const DRV = 'M3 6h6l2 3h10v10H3z', BELL = 'M6 17V11a6 6 0 0112 0v6l2 2H4zM10 21h4', BK = 'M15 5l-7 7 7 7', FW = 'M9 5l7 7-7 7';
const drive = () => `<a class="btn m no" href="${esc(S.drive || '#')}" ${S.drive ? 'target="_blank" rel="noopener"' : 'data-a="goal"'}>${I(DRV, 18, 2)}ড্রাইভ</a>`;
const head = (t, r = drive(), back) => `<header>${back ? `<button class="back" data-a="back" aria-label="ফিরে যাও">${I(BK, 24, 2)}</button>` : ''}<h1>${t}</h1>${r}</header>`;
const NAV = [['board', 'বোর্ড', 'M4 6h16M4 12h11M4 18h7'], ['tasks', 'টাস্ক', 'M4 4h16v16H4zM8 12l3 3 5-6'], ['log', 'লগ', 'M4 20l1-5L16 4l4 4L9 19z'], ['words', 'শব্দ', 'M8 3h12v14H8zM16 17v4H4V7h4'], ['notice', 'নোটিশ', 'M6 3h12v18l-6-4-6 4z'], ['chat', 'চ্যাট', 'M4 5h16v11H10l-5 4v-4H4z']];
const newChat = r => S.chats.some(c => c.room === r && c.p !== S.me && c.at > (S.seenChat[r] || 0));
const nav = cur => `<nav aria-label="মেনু">${NAV.map(([k, t, d]) => `<button data-a="tab" data-v="${k}" ${k === cur ? 'aria-current="page"' : ''}>${I(d, 22, k === cur ? 2.4 : 1.8)}${t}${(k === 'notice' && S.notices.some(n => hitsMe(n) && n.at > S.seenNotice)) || (k === 'chat' && ['group', ...S.people.map(p => p.id)].some(newChat)) ? '<span class="dot" aria-label="নতুন"></span>' : ''}</button>`).join('')}</nav>`;
const sq = id => `<span class="sq" style="background:${col(id)}"></span>`;
const part = (c, f) => `linear-gradient(to right,${c} ${f}%,var(--empty) ${f}%)`;
const frac = (p, t) => Math.max(12, Math.min(92, Math.round(L.minsOn(S, p, t.id) / t.h / 60 * 100)));

const now = p => { const g = S.tasks.filter(t => L.isGoing(S, p, t.id)); const last = t => Math.max(0, ...S.logs.filter(l => l.p === p && l.task === t.id).map(l => l.at), ...S.starts.filter(s => s.p === p && s.task === t.id).map(s => s.at)); return g.sort((a, b) => last(b) - last(a))[0]; };
const lastLog = p => [...L.logsOf(S, p)].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)[0];

let fresh = '', freshCode = 0, asked = 0; // a newer version of the phone app, if there is one
async function news(now) {
  if (!N || !APP_URL || (!now && Date.now() - asked < 36e5)) return; asked = Date.now();
  try { const v = await (await fetch(APP_URL + '/version.json', { cache: 'no-store' })).json(), s = JSON.parse(N.status()); if (Number.isInteger(v.code) && v.code > s.code) { fresh = String(v.name).slice(0, 10); freshCode = v.code; refresh(); } } catch { }
}
let watching = 0;
function watch() { // follows the download while its sheet is open, then opens Android's install screen
  clearTimeout(watching); if (sheet?.s !== 'update') return; const p = JSON.parse(N.progress()); drawSheet();
  if (p.state === 'run') watching = setTimeout(watch, 500); else if (p.state === 'done' && sheet.go) { sheet.go = false; N.install(); }
}
const V = {};
V.board = () => {
  const m = S.goal, td = today(), show = S.tasks.slice(-15), g = L.gap(S, S.me);
  const goal = m.end ? (m.end >= td ? `${dm(m.end)}, আর ${bn(L.diff(td, m.end))} দিন` : `${dm(m.end)} পার হয়ে গেছে`) : 'শেষ সীমা ঠিক হয়নি';
  return `<header><button class="f1 tap" data-a="goal"><span style="display:block;font-size:26px;line-height:1.25;font-weight:700">${esc(m.name || 'লক্ষ্য ঠিক করো')}</span><span class="g">${goal}</span></button>${drive()}<button class="btn i" data-a="go" data-v="settings" aria-label="সেটিংস">${I(BELL)}</button></header>
  <main>${fresh ? `<button class="btn p w" data-a="update" style="margin-bottom:12px">নতুন ভার্সন ${bn(esc(fresh))} এসেছে, নামাও</button>` : ''}${wordNews()}<p class="g" style="font-size:14px">${S.tasks.length > 15 ? `মোট ${bn(S.tasks.length)}টি টাস্কের শেষ ১৫টি নিচে।` : `মোট ${bn(S.tasks.length)}টি টাস্ক।`} ব্লক যত চওড়া, টাস্ক তত বড়। আধা ভরা মানে চলছে।</p>
  ${S.tasks.length ? '' : `<button class="btn p w" data-a="newtask" style="margin-top:14px">প্রথম টাস্ক যোগ করো</button>`}
  ${L.rank(S).map(p => {
    const c = col(p.id), n = now(p.id), l = lastLog(p.id), lt = L.late(S, p.id, td), x = L.xp(S, p.id), wk = L.weekMin(S, p.id, td), me = isMe(p.id), tk = n || (l && l.task && T(l.task));
    return `<section class="per"><div class="top"><div><h2><button class="tap" data-a="person" data-v="${p.id}">${esc(p.name)}${me ? ' (তুমি)' : ''}</button></h2>
    ${tk ? `<button class="g s tap" data-a="panel" data-v="${tk.id}" data-p="${p.id}">${n ? 'চলছে' : day(l.date)}: ${esc(tk.name)}</button>` : `<span class="g s">${l ? day(l.date) + ': অতিরিক্ত অনুশীলন' : 'এখনো শুরু করেনি'}</span>`}</div><div class="pct">${bn(L.pct(S, p.id))}<small>%</small></div></div>
    ${show.length ? `<div class="blocks">${show.map(t => { const d = L.isDone(S, p.id, t.id), go = L.isGoing(S, p.id, t.id), out = lt.includes(t) ? 'var(--red)' : me && g && g.tasks.includes(t) ? c : ''; return `<button data-a="panel" data-v="${t.id}" data-p="${p.id}" aria-label="${esc(t.name)}: ${d ? 'শেষ' : go ? 'চলছে' : 'বাকি'}" style="flex-grow:${t.h};background:${d ? c : go ? part(c, frac(p.id, t)) : out === c ? '#fff' : ''};${out ? `border:2px solid ${out}` : ''}"></button>`; }).join('')}</div>` : ''}
    <div class="row sp g s" style="margin-top:8px"><span><b class="b" style="color:var(--ink)">লেভেল ${bn(L.level(x))}</b>, ${bn(x)} XP</span><span>এই সপ্তাহে ${hr(wk)}${S.weekly.on ? ' / ' + bn(S.weekly.h) : ''}</span></div>
    ${S.weekly.on ? `<div class="fill" style="height:6px;margin-top:6px"><i style="width:${Math.min(100, wk / 60 / S.weekly.h * 100)}%;background:${c}"></i></div>` : ''}
    ${me && g ? `<p style="margin-top:10px;font-size:21px;line-height:1.35;font-weight:600">${esc(poss(g.p.name))} থেকে ${bn(+g.h.toFixed(1))} ঘণ্টা পিছিয়ে</p><p class="g s">দাগ দেওয়া ${bn(g.tasks.length)}টি টাস্ক শেষ করলেই ধরে ফেলবে</p>` : ''}
    ${me && !g && S.tasks.length && L.pct(S, p.id) ? `<p style="margin-top:10px;font-size:21px;font-weight:600">তুমি সবার আগে</p>` : ''}
    ${lt.length ? `<p class="red b s" style="margin-top:4px">${bn(lt.length)}টি টাস্কের সময় পেরিয়ে গেছে</p>` : ''}</section>`;
  }).join('')}</main>${nav('board')}`;
};

V.person = ({ id }) => {
  const p = P(id), x = L.xp(S, id), qx = L.sum(S.quizzes.filter(q => q.p === id).map(q => q.right)), c = col(id), n = now(id), td = today(), ws = L.weekStart(td), me = isMe(id), st = L.streak(S, id, td), wd = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহ', 'শুক্র'];
  const ms = wd.map((_, i) => L.sum(L.logsOf(S, id).filter(l => l.date === L.add(ws, i)).map(l => l.min))), mx = Math.max(120, ...ms), logs = [...L.logsOf(S, id)].sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at);
  const list = me ? logs : logs.filter(l => l.done || l.stuck || !l.task);
  return head(esc(p.name), me ? '' : '', 1) + `<main>
  <div class="row sp" style="align-items:flex-end"><div class="pct" style="font-size:96px">${bn(L.pct(S, id))}<small>%</small></div><div style="text-align:right;padding-bottom:6px"><div style="font-size:20px;font-weight:700">লেভেল ${bn(L.level(x))}</div><div class="g">${bn(x)} XP</div></div></div>
  <div class="fill" style="height:8px;margin-top:14px"><i style="width:${x % 100}%;background:${c}"></i></div>
  <p class="g s" style="margin:5px 0 14px">লেভেল ${bn(L.level(x) + 1)} হতে আর ${bn(100 - x % 100)} XP।${st > 1 ? ` টানা ${bn(st)} দিন পড়ছে।` : ''}${qx ? ` এর মধ্যে শব্দের চ্যালেঞ্জ থেকে ${bn(qx)} XP।` : ''}</p>
  ${n ? `<button class="row sp tap" data-a="panel" data-v="${n.id}" data-p="${id}" style="width:100%;padding:12px 0;border:solid var(--line);border-width:1px 0"><span><span class="g s" style="display:block">এখন পড়ছে</span><span class="big">${esc(n.name)}</span></span>${I(FW, 22, 2)}</button>` : ''}
  <div class="row sp" style="margin-top:16px"><h2 class="big">এই সপ্তাহে ${hr(L.sum(ms))}</h2><span class="g">মোট ${hr(L.sum(logs.map(l => l.min)))}</span></div>
  <div class="bars">${ms.map((m, i) => `<div><span class="b">${m ? bn(+(m / 60).toFixed(1)) : ''}</span><i style="height:${m ? Math.max(4, m / mx * 100) : 3}px;${m ? 'background:' + c : ''}"></i><span class="g">${L.add(ws, i) === td ? 'আজ' : wd[i]}</span></div>`).join('')}</div>
  <h2 class="big" style="margin:20px 0 8px">${me ? 'তোমার সব লগ' : 'কী কী করেছে'}</h2>
  ${list.slice(0, 60).map(l => `<div class="item"><div class="row sp"><span class="b">${l.task ? tname(l.task) : 'অতিরিক্ত অনুশীলন'}${l.done ? '' : l.task ? ' <span class="g" style="font-weight:400">(চলছে)</span>' : ''}</span><span class="g no s">${day(l.date)}</span></div><div class="g s">${dur(l.min)}${l.key ? '। ' + esc(l.key) : ''}</div>${l.stuck ? `<div class="s"><span class="b">আটকে আছে:</span> ${esc(l.stuck)}</div>` : ''}${me ? `<div class="row" style="gap:20px"><button class="link" data-a="editlog" data-v="${l.id}">বদলাও</button><button class="link" data-a="ask" data-k="log" data-v="${l.id}">মুছো</button></div>` : ''}</div>`).join('') || '<p class="g">এখনো কোনো লগ নেই।</p>'}
  ${me ? '' : `<button class="link" data-a="reset" data-v="${id}" style="display:block;margin:12px auto 0">পাসওয়ার্ড রিসেট লিংক বানাও</button>`}</main>
  ${me ? '' : `<div class="comp two"><button class="btn p" data-a="poke" data-v="${id}">খোঁচা দাও</button><button class="btn" data-a="dm" data-v="${id}">মেসেজ</button></div>`}`;
};

const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999');
V.tasks = () => {
  const left = S.tasks.filter(t => !L.isDone(S, S.me, t.id)).sort(byDue), done = S.tasks.filter(t => L.isDone(S, S.me, t.id)), td = today();
  const row = (t, d) => `<div class="item row" style="gap:12px"><div class="f1"><button class="tap" data-a="panel" data-v="${t.id}" data-p="${S.me}" style="font-size:19px;font-weight:600">${esc(t.name)}</button><div class="g s">${t.due ? `<b class="b ${!d && t.due <= L.add(td, 1) ? 'red' : ''}" style="${d || t.due > L.add(td, 1) ? 'color:var(--ink)' : ''}">${!d && t.due < td ? 'সময় শেষ, ' : ''}${day(t.due)}</b>, ` : ''}${bn(t.h)} ঘণ্টা${t.link ? `, <a href="${esc(t.link)}" target="_blank" rel="noopener" style="text-decoration:underline;padding:8px 0">${kind(t.link)}</a>` : ''}</div>
  <div class="who" role="img" aria-label="শেষ করেছে: ${S.people.filter(p => L.isDone(S, p.id, t.id)).map(p => esc(p.name)).join(', ') || 'কেউ না'}">${S.people.map(p => `<span style="background:${L.isDone(S, p.id, t.id) ? col(p.id) : L.isGoing(S, p.id, t.id) ? part(col(p.id), 55) : ''}"></span>`).join('')}</div></div>${d ? '' : `<button class="btn m" data-a="logtask" data-v="${t.id}" data-d="1">শেষ</button>`}</div>`;
  return head('টাস্ক') + `<main><div class="row sp" style="margin-bottom:12px"><span style="font-size:18px"><b class="b">${left.length ? `তোমার বাকি ${bn(left.length)}টি</b>, প্রায় ${bn(+L.sum(left.map(t => t.h)).toFixed(1))} ঘণ্টা` : 'সব শেষ</b>'}</span><button class="btn m p no" data-a="newtask">নতুন টাস্ক</button></div>
  ${left.map(t => row(t)).join('') || `<p class="item g">${S.tasks.length ? 'এখন কোনো টাস্ক বাকি নেই। নতুন একটা যোগ করো, বা অতিরিক্ত অনুশীলন করে XP নাও।' : 'এখনো কোনো টাস্ক নেই। প্রথমটা যোগ করো।'}</p>`}
  ${done.length ? `<button class="row sp item b" data-a="done" style="width:100%;font-size:17px" aria-expanded="${showDone}">তোমার শেষ করা ${bn(done.length)}টি${I(showDone ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7', 22, 2)}</button>${showDone ? done.map(t => row(t, 1)).join('') : ''}` : ''}</main>` + nav('tasks');
};

const F = (id, label, val, ph = '', x = '', hint = '') => `<div><label for="${id}">${label}</label><input id="${id}" value="${esc(val)}" placeholder="${ph}" autocomplete="off" ${x}><div class="err" id="${id}-e"></div>${hint ? `<div class="g" style="font-size:14px;margin-top:4px">${hint}</div>` : ''}</div>`;
V.newtask = ({ id }) => {
  const t = id ? T(id) : null, d = draft.task || (t ? { name: t.name, link: t.link, h: bn(t.h), due: t.due || '', note: t.note } : { name: '', link: '', h: '', due: '', note: '' });
  return head(t ? 'টাস্ক বদলাও' : 'নতুন টাস্ক', '', 1) + `<main><form data-f="task" data-v="${id || ''}">
  ${F('t-name', 'কী পড়তে হবে', d.name, 'যেমন: Listening Section 4', 'maxlength="80"')}
  ${F('t-link', 'লিংক', d.link, 'ড্রাইভ, ওয়েবসাইট বা ভিডিও', 'inputmode="url"', 'ড্রাইভের ফোল্ডার খুলে লিংক কপি করে এখানে দাও।')}
  <div class="two">${F('t-h', 'কত ঘণ্টা লাগবে', d.h, 'যেমন: ২', 'inputmode="decimal"')}${F('t-due', 'ডেডলাইন', d.due, '', 'type="date"')}</div>
  <div><label for="t-note">সবার জন্য কথা (ইচ্ছা হলে)</label><textarea id="t-note" maxlength="300">${esc(d.note)}</textarea></div>
  <div class="item" id="txp"></div>
  <button class="btn p">${t ? 'সেভ করো' : 'সবার জন্য যোগ করো'}</button></form></main>`;
};

V.log = () => {
  const e = editing && S.logs.find(l => l.id === editing), open = S.tasks.filter(t => !L.isDone(S, S.me, t.id) || (e && e.task === t.id)).sort(byDue);
  const d = draft.log ||= e ? { task: e.task || '', h: bn(+(e.min / 60).toFixed(2)), key: e.key, stuck: e.stuck, done: e.done, date: e.date } : { task: (now(S.me) || open[0] || {}).id || '', h: '', key: '', stuck: '', done: false, date: today() };
  if (!open.length) logMode = 'extra';
  const x = logMode === 'extra', td = today();
  return head(e ? 'লগ বদলাও' : 'আজকের পড়া', e ? '' : drive(), e) + `<main><form data-f="log">
  <div class="seg"><button type="button" data-a="mode" data-v="task" aria-pressed="${!x}">টাস্ক</button><button type="button" data-a="mode" data-v="extra" aria-pressed="${x}">অতিরিক্ত অনুশীলন</button></div>
  ${x ? '' : `<div><label for="l-task">কোন টাস্ক</label><select id="l-task">${open.map(t => `<option value="${t.id}" ${t.id === d.task ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>`}
  <div>${F('l-h', 'কত ঘণ্টা পড়লে', d.h, 'যেমন: ১.৫', 'inputmode="decimal"')}<div class="chips" style="margin-top:8px">${[['.৫', '৩০ মিনিট'], ['১', '১ ঘণ্টা'], ['১.৫', '১.৫'], ['২', '২']].map(([v, t]) => `<button type="button" data-a="hours" data-v="${v}">${t}</button>`).join('')}</div><div class="g" id="est" style="font-size:14px;margin-top:6px"></div></div>
  <div><label for="l-date">কবে পড়েছ</label><select id="l-date">${[...new Set([d.date, ...[0, 1, 2, 3].map(n => L.add(td, -n))])].sort().reverse().map(v => `<option value="${v}" ${v === d.date ? 'selected' : ''}>${day(v)}</option>`).join('')}</select></div>
  <div><label for="l-key">মূল কথা</label><textarea id="l-key" maxlength="600" placeholder="কী শিখলে, ২-৩ লাইনে">${esc(d.key)}</textarea></div>
  ${F('l-stuck', 'কোথায় আটকে আছো (ইচ্ছা হলে)', d.stuck, 'বন্ধুরা দেখে সাহায্য করতে পারবে', 'maxlength="200"')}
  ${x ? '' : `<label class="check"><input type="checkbox" id="l-done" ${d.done ? 'checked' : ''}>টাস্কটা শেষ</label>`}
  <div class="item" id="xp"></div><button class="btn p">সেভ করো</button></form></main>` + (e ? '' : nav('log'));
};

const months = () => [...new Set([today().slice(0, 7), ...S.notices.map(n => L.ds(new Date(n.at)).slice(0, 7))])].sort();
const comp = (id, ph) => `<div class="comp"><div class="chips" id="sug" hidden></div><form data-f="${id}"><input id="${id}" aria-label="${ph}" placeholder="${ph}" value="${esc(draft[id] || '')}" autocomplete="off" maxlength="1000"><button class="btn p no" style="width:50px;padding:0" aria-label="পাঠাও">${I('M4 12h15M13 6l6 6-6 6', 22, 2)}</button></form></div>`;
V.notice = () => {
  const ms = months(), cur = ms.includes(month) ? month : ms[ms.length - 1], i = ms.indexOf(cur), [y, m] = cur.split('-');
  const list = S.notices.filter(n => L.ds(new Date(n.at)).slice(0, 7) === cur).sort((a, b) => b.at - a.at), ar = (n, d, l) => `<button class="btn i" data-a="month" data-v="${ms[n] || ''}" aria-label="${l}" ${ms[n] ? '' : 'disabled style="opacity:.35"'}>${I(d, 20, 2)}</button>`;
  return head('নোটিশ') + `<main><div class="row" style="margin-bottom:14px"><div class="f1"><div style="font-size:30px;line-height:1.2;font-weight:700">${MON[m - 1]}</div><div class="g">${bn(y)}, ${bn(list.length)}টি নোটিশ</div></div>${ar(i - 1, BK, 'আগের মাস')}${ar(i + 1, FW, 'পরের মাস')}</div>
  ${list.map(n => n.sys ? `<div class="item row sp g s"><span>${isMe(n.p) ? 'তুমি' : esc(P(n.p).name)} ${esc(poss(P(n.who).name))} জন্য পাসওয়ার্ড রিসেট করার লিংক বানিয়েছে</span><span class="no">${day(L.ds(new Date(n.at)))}</span></div>` : `<article class="item"><div class="row" style="gap:8px">${sq(n.p)}<b class="b f1">${nm(n.p)}</b><span class="g s">${day(L.ds(new Date(n.at)))}</span></div><div style="margin-top:4px;font-size:17px;white-space:pre-wrap">${ment(n.text)}</div>${hitsMe(n) ? '<div class="red b s">তোমাকে মেনশন করেছে</div>' : ''}${isMe(n.p) ? `<button class="link" data-a="ask" data-k="notice" data-v="${n.id}">মুছো</button>` : ''}</article>`).join('') || '<p class="item g">এই মাসে এখনো কোনো নোটিশ নেই।</p>'}</main>${cur === today().slice(0, 7) ? comp('notice', 'নোটিশ লেখো, @ দিয়ে মেনশন') : ''}` + nav('notice');
};
V.chat = () => {
  const list = S.chats.filter(c => c.room === room).sort((a, b) => a.at - b.at);
  return head('চ্যাট') + `<div class="chips tabs">${[['group', 'গ্রুপ'], ...S.people.filter(p => !isMe(p.id)).map(p => [p.id, esc(p.name)])].map(([k, t]) => `<button data-a="room" data-v="${k}" aria-pressed="${k === room}">${k === 'group' ? '' : sq(k)}${t}${k !== room && newChat(k) ? '<span class="sq" style="border-radius:50%;width:9px;height:9px;background:var(--red)" aria-label="নতুন"></span>' : ''}</button>`).join('')}</div>
  <main id="msgs" style="padding-top:16px">${list.map(c => c.poke ? `<div class="poke">${isMe(c.p) ? `তুমি ${esc(P(c.room).name)}কে খোঁচা দিয়েছ` : `${esc(P(c.p).name)} তোমাকে খোঁচা দিয়েছে`}<div class="g" style="font-size:16px;font-weight:400">${esc(c.text)} ${when(c.at)}</div></div>` : `<div class="msg ${isMe(c.p) ? 'me' : ''}">${isMe(c.p) ? '' : `<div class="row b s" style="gap:6px">${sq(c.p)}${esc(P(c.p).name)}</div>`}<div class="bub">${ment(c.text)}</div><div class="tm">${when(c.at)}${isMe(c.p) ? `<button data-a="ask" data-k="chat" data-v="${c.id}" style="padding:8px 0 8px 12px;text-decoration:underline">মুছো</button>` : ''}</div></div>`).join('') || '<p class="g">এখনো কোনো মেসেজ নেই।</p>'}</main>
  ${room === 'group' ? '' : `<div style="flex:none;padding:0 20px 10px"><button class="btn m w" data-a="poke" data-v="${room}">খোঁচা দাও</button></div>`}${comp('chat', 'মেসেজ লেখো')}` + nav('chat');
};

const PR = [['poke', 'খোঁচা', 'রাফি তোমাকে খোঁচা দিয়েছে', 'পড়তে বসো!'], ['msg', 'মেসেজ', 'নাদিয়া', 'আজ রাতে একসাথে পড়বে?'], ['mention', 'মেনশন', 'রাফি তোমাকে মেনশন করেছে', 'Listening Section 2 কাল শেষ দিন।'], ['task', 'নতুন টাস্ক', 'নতুন টাস্ক', 'Listening Section 4, ২ ঘণ্টা'], ['notice', 'নতুন নোটিশ', 'নাদিয়া নোটিশ দিয়েছে', 'শুক্রবার রাত ৯টায় একসাথে Speaking।'], ['due', 'ডেডলাইন মনে করানো', 'কাল শেষ দিন', 'Listening Section 2 এখনো বাকি।'], ['done', 'কেউ টাস্ক শেষ করলে', 'তানভীর টাস্ক শেষ করেছে', 'Reading Passage 3'], ['log', 'কেউ পড়ার লগ দিলে', 'রাফি আজ পড়েছে', 'Writing Task 1, ১ ঘণ্টা ৩০ মিনিট'], ['quiz', 'কেউ শব্দের চ্যালেঞ্জ দিলে', 'রাফি শব্দের চ্যালেঞ্জ দিয়েছে', '১০-এ ৭। তুমি আজ এখনো দাওনি।']];
function phone() { // what on this phone can block notifications
  if (!N) return ''; let s; try { s = JSON.parse(N.status()); } catch { return ''; }
  const line = (ok, t, y, n) => `<div class="kv"><span>${t}</span><b class="${ok ? '' : 'red'}">${ok ? y : n}</b></div>`, gone = Date.now() - s.due > 15e3, sec = Math.round((s.got - s.due) / 1000);
  const last = !s.due ? '' : s.got ? line(sec < 15, 'শেষ পরীক্ষা', 'ঠিক সময়ে এসেছে', `${dur(sec / 60 < 1 ? 1 : sec / 60)} দেরিতে এসেছে`) : gone ? line(false, 'শেষ পরীক্ষা', '', 'ফোন আটকে দিয়েছে') : line(true, 'শেষ পরীক্ষা', 'অপেক্ষা চলছে', '');
  return `<div class="item" style="padding:16px 0"><h2 class="big" style="margin-bottom:8px">অ্যাপ বন্ধ থাকলে নোটিফিকেশন আসে না?</h2>
  ${last}${line(s.notes, 'নোটিফিকেশনের অনুমতি', 'আছে', 'নেই')}${line(s.loud === -1 || s.loud >= 3, 'শব্দের অনুমতি', 'আছে', 'নেই')}${line(!s.limited, 'পেছনে চলার অনুমতি', 'আছে', 'নেই')}${line(s.exact, 'সময়মতো চালু হওয়া', 'পারবে', 'পারবে না')}${line(s.free, 'ব্যাটারি সীমা', 'নেই', 'আছে')}
  <button class="btn p w" data-a="native" data-v="battery" style="margin-top:6px">১. ব্যাটারি সীমা তুলে দাও</button><button class="btn w" data-a="native" data-v="autostart" style="margin-top:10px">২. অটোস্টার্ট চালু করো</button><button class="btn w" data-a="native" data-v="settings" style="margin-top:10px">৩. অ্যাপের সব সেটিংস</button>
  ${s.token ? '' : `<p class="red b s" style="margin-top:12px">এই ফোন এখনো নোটিফিকেশনের জন্য তৈরি হয়নি। ইন্টারনেট চালু করে অ্যাপটা আবার খোলো।</p><p class="g s">${esc(s.pushError)}</p>`}
  <p class="g s" style="margin-top:10px">${esc(s.phone)}<br>ভার্সন ${esc(s.version)}</p></div>`;
}
const phoneSettings = () => `<p class="g" style="margin-bottom:14px">কোনটায় শব্দ হবে তুমি ঠিক করো। এটা শুধু তোমার ফোনের জন্য।</p>
  ${PR.map(([k, t]) => `<div class="row" style="padding:10px 0;border-top:1px solid var(--line)"><span class="f1 b" style="font-size:17px;line-height:1.3">${t}</span><div class="seg t" role="group" aria-label="${t}">${['শব্দ', 'নীরব', 'বন্ধ'].map((n, i) => `<button data-a="pref" data-k="${k}" data-v="${i}" aria-pressed="${S.prefs[k] === i}">${n}</button>`).join('')}</div></div>`).join('')}
  <div class="item" style="padding:16px 0"><b class="big">ডেডলাইন কখন মনে করাবে?</b><p class="g">এটাও শুধু তোমার জন্য। ওই দিনের কোনো টাস্ক বাকি না থাকলে কিছু আসবে না।</p>
  <label for="rem-at" style="margin-top:10px">কয়টায়</label><select id="rem-at">${[...Array(24).keys()].map(h => `<option value="${h}" ${h === S.prefs.at ? 'selected' : ''}>${clock(new Date(2027, 0, 1, h))}</option>`).join('')}</select>
  <div class="chips" style="margin-top:10px" role="group" aria-label="কত দিন আগে">${['শেষ দিনেই', '১ দিন আগে', '২ দিন আগে'].map((t, i) => `<button data-a="remday" data-v="${i}" aria-pressed="${S.prefs.days.includes(i)}">${t}</button>`).join('')}</div>
  ${S.prefs.due === 2 ? '<p class="red b s" style="margin-top:8px">ওপরে এটা বন্ধ করা আছে, তাই আসবে না।</p>' : S.prefs.days.length ? '' : '<p class="red b s" style="margin-top:8px">কোনো দিন বাছা নেই, তাই আসবে না।</p>'}</div>
  <div class="item" style="padding:16px 0"><label for="test">পরীক্ষা করে দেখো</label><select id="test">${PR.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select><button class="btn w" data-a="test" style="margin-top:10px">৫ সেকেন্ড পরে পাঠাও</button><p class="g s" style="margin-top:6px">চেপে অ্যাপ থেকে বেরিয়ে যাও, তাহলে আসল নোটিফিকেশনের মতো দেখবে।</p></div>
  ${phone()}`;
V.settings = () => head('সেটিংস', '', 1) + `<main><button class="row tap" data-a="colour" style="width:100%;min-height:52px;padding-bottom:14px;gap:12px"><span style="flex:none;width:34px;height:34px;border-radius:8px;background:${col(S.me)}"></span><b class="b f1" style="font-size:17px">তোমার রং</b><span class="g">বদলাও</span>${I(FW, 22, 2)}</button>${N ? phoneSettings() : '<p class="g" style="margin-bottom:14px">নোটিফিকেশন শুধু ফোনের অ্যাপে আসে। কোনটায় শব্দ হবে আর ডেডলাইন কখন মনে করাবে, সেগুলো ফোনে ঠিক করো।</p>'}
  <div class="item" style="padding:16px 0"><b class="big">বন্ধুকে যোগ করো</b><p class="g">অ্যাপের লিংক আর এই গ্রুপ কোড একসাথে পাঠাও। কোডটা শুধু প্রথমবার লাগবে।</p><div style="font-size:30px;font-weight:700;letter-spacing:2px;margin:6px 0">${esc(S.code)}</div><button class="btn w" data-a="invite">লিংক আর কোড পাঠাও</button></div>
  <div class="item" style="padding:16px 0"><b class="big">গ্রুপের তথ্যের কপি</b><p class="g">মাসে একবার রেখে দাও। তোমার নিজের মেসেজও এতে থাকবে।</p><button class="btn w" data-a="backup" style="margin-top:10px">কপি সেভ করো</button></div>
  <div class="item"><button class="link" data-a="ask" data-k="out">লগ আউট</button></div></main>`;

let resetting = null, working = false; // the reset code while someone sets a new password
const logo = `<div class="logo" aria-hidden="true">${[3, 2, 3, 1, 2].map((w, i) => `<span style="flex:${w};background:${LOGO[i]}"></span>`).join('')}</div>`;
V.wait = () => `<main style="padding-top:56px">${logo}<p class="g" style="margin-top:28px;font-size:18px">একটু দাঁড়াও...</p></main>`;
V.login = () => `<main style="padding-top:44px;padding-bottom:28px;display:flex;flex-direction:column">${logo}
  <h1 style="margin-top:24px;font-size:40px;line-height:1.2;font-weight:700">Ebar Serious!</h1><p class="g" style="margin-bottom:22px;font-size:18px">${S.replaced ? 'এই নামের পাসওয়ার্ড বদলানো হয়েছে। নতুনটা দিয়ে ঢোকো।' : resetting !== null ? 'নতুন পাসওয়ার্ড দাও।' : 'কে কতদূর এগোল, সবাই দেখি।'}</p>
  ${resetting !== null ? `<form data-f="reset" style="flex:1">${F('a-r', 'রিসেট কোড', resetting, 'বন্ধুর পাঠানো কোড')}${F('a-p', 'নতুন পাসওয়ার্ড', '', 'অন্তত ৬ অক্ষর', 'type="password"')}<div class="err" id="a-e"></div><button class="btn p" style="margin-top:auto">সেভ করে ঢোকো</button><button type="button" class="link" data-a="resetform">ফিরে যাও</button></form>`
  : `<form data-f="login" style="flex:1">${F('a-n', 'নাম', '', 'যেমন: শিহান', 'maxlength="20"')}${F('a-p', 'পাসওয়ার্ড', '', 'অন্তত ৬ অক্ষর', 'type="password"')}${F('a-c', 'গ্রুপ কোড', '', 'শুধু প্রথমবার লাগবে', 'autocapitalize="none"')}
  <div class="err" id="a-e"></div><button class="btn p" style="margin-top:auto">ঢুকে পড়ো</button><button type="button" class="link" data-a="resetform">পাসওয়ার্ড ভুলে গেছ? বন্ধুর পাঠানো রিসেট কোড দাও</button></form>`}</main>`;

// ---- Vocabulary
const W = id => S.words.find(w => w.id === id), KIND = { m: 'Meaning', s: 'Synonym', a: 'Antonym' };
const quizOf = (p, d = today()) => S.quizzes.find(q => q.p === p && q.date === d);
const running = () => S.quiz && S.quiz.me === S.me && S.quiz.d === today() && !quizOf(S.me) ? S.quiz : null; // a challenge left half way
let find = '', more = 30, scoreTab = 'week', deck = null, pickc = null;
const tag = w => w.l ? `<span class="lv" lang="en">Level ${w.l}</span>` : '';
const wordList = () => {
  const f = L.norm(find), l = S.words.filter(w => !f || L.norm(w.w).includes(f) || L.norm(w.m).includes(f)).sort((a, b) => b.at - a.at);
  return l.slice(0, more).map(w => `<button class="item tap" data-a="word" data-v="${w.id}" style="width:100%"><span class="row b" lang="en" style="gap:8px;font-size:18px">${sq(w.p)}<span class="f1" style="overflow-wrap:anywhere">${esc(w.w)}</span>${tag(w)}</span><span class="g" lang="en" style="display:block;padding-left:20px">${esc(w.m)}</span></button>`).join('') + (l.length > more ? `<button class="btn w" data-a="more" style="margin-top:10px">আরও দেখাও</button>` : '') || `<p class="item g">${S.words.length ? 'এমন শব্দ পাওয়া যায়নি।' : 'এখনো কোনো শব্দ নেই।'}</p>`;
};
function dayChart() { // the last 14 days, one block for each word; solid bars when there are too many to count
  const td = today(), days = [...Array(14).keys()].map(i => L.add(td, i - 13)), by = {}; S.words.forEach(w => { const d = L.wday(w); (by[d] ||= {})[w.p] = (by[d][w.p] || 0) + 1; });
  const most = Math.max(...days.map(d => L.sum(Object.values(by[d] || {})))), h = Math.min(9, 150 / Math.max(most, 1) - 2);
  return `<div class="days" role="img" aria-label="গত ১৪ দিনে ${S.people.map(p => `${esc(p.name)} ${bn(L.sum(days.map(d => by[d]?.[p.id] || 0)))}`).join(', ')}">${days.map(d => `<div ${h < 3 ? 'style="gap:0"' : ''}>${S.people.map(p => { const n = by[d]?.[p.id] || 0; return !n ? '' : h < 3 ? `<i style="height:${n / most * 100}%;background:${col(p.id)}"></i>` : `<i style="height:${h}px;background:${col(p.id)}"></i>`.repeat(n); }).join('')}</div>`).join('')}</div><div class="row sp g" style="margin-top:6px;font-size:14px"><span>১৪ দিন আগে</span>${h < 3 ? '' : '<span>প্রতি ব্লক একটা শব্দ</span>'}<span>আজ</span></div>`;
}
V.words = () => {
  const td = today(), n = S.words.length, dn = quizOf(S.me), run = running(), can = !dn && (run || L.quiz(S.words, S.quizzes, td)), due = dueNow(), wk = L.scores(S, L.weekStart(td)), others = S.quizzes.filter(q => q.date === td && q.p !== S.me);
  const lv = S.words.some(w => w.l), all = L.due(S.words, S.cards, td);
  return head('শব্দ', `<button class="btn m no" data-a="newword">${I('M12 5v14M5 12h14', 18, 2.2)}নতুন শব্দ</button>`) + `<main>${sheetNews()}
  ${n ? `<div class="row" style="align-items:flex-end"><span style="font-size:72px;line-height:1.1;font-weight:700;letter-spacing:-1px">${bn(n)}</span><span class="big" style="padding-bottom:12px">টি শব্দ জমেছে</span></div>${dayChart()}
  <div style="display:flex;flex-wrap:wrap;gap:4px 20px;margin:10px 0 18px">${S.people.filter(p => S.words.some(w => w.p === p.id)).map(p => { const l = S.words.filter(w => w.p === p.id); return `<span class="row" style="gap:8px">${sq(p.id)}${nm(p.id)} ${bn(l.length)}, আজ ${bn(l.filter(w => L.wday(w) === td).length)}</span>`; }).join('')}</div>`
  : `<p style="font-size:18px;margin-bottom:14px">বাইরে থেকে শেখা নতুন শব্দ এখানে জমাও। সবার শব্দ মিলে এক তালিকা হবে, তারপর ফ্ল্যাশকার্ড আর চ্যালেঞ্জ।</p><button class="btn p w" data-a="newword" style="margin-bottom:10px">প্রথম শব্দ যোগ করো</button><button class="btn w" data-a="sheet" style="margin-bottom:18px">গুগল শিট থেকে আনো</button>`}
  <section class="sec"><h2 style="font-size:22px;font-weight:700;line-height:1.3">আজকের চ্যালেঞ্জ</h2>
  ${dn ? `<p style="font-size:18px">তুমি ${bn(dn.n)}-এ <b>${bn(dn.right)}</b> পেয়েছ। কাল নতুন প্রশ্ন।</p>` : !run && !can.length ? `<p class="g">${n < 4 ? `শুরু করতে অন্তত ৪টা শব্দ লাগবে।` : 'আজকের শব্দগুলো কালকের প্রশ্নে আসবে।'}</p>` : `<p class="g" style="margin-bottom:12px">${bn((run ? run.q : can).length)}টা প্রশ্ন, সবার জন্য একই। দিনে একবার।</p><button class="btn p w" data-a="quiz">${run ? 'বাকিটা দাও' : 'শুরু করো'}</button>`}
  ${others.length ? `<p class="g" style="margin-top:8px">আজ দিয়েছে: ${others.map(q => `${esc(P(q.p).name)} ${bn(q.right)}/${bn(q.n)}`).join(', ')}</p>` : ''}</section>
  ${n ? `<section class="sec"><div class="row sp"><div><h2 class="big">ফ্ল্যাশকার্ড</h2><div class="g">${due.length ? `আজ ${bn(due.length)}টা শব্দ ঝালাই বাকি` : S.lvl && all.length ? `Level ${S.lvl}-এর সব ঝালাই শেষ` : 'আজকের সব ঝালাই শেষ'}</div></div>${due.length ? `<button class="btn m no" data-a="flash">দেখো</button>` : ''}</div>
  ${lv && all.length ? `<div class="g" style="margin:10px 0 6px">কোন Level?</div><div class="seg" role="group" aria-label="কোন Level">${[0, 1, 2, 3].map(l => `<button data-a="lvl" data-v="${l}" aria-pressed="${S.lvl === l}">${l ? bn(l) : 'সব'}</button>`).join('')}</div>` : ''}
  ${due.length ? `<div class="g" style="margin:10px 0 6px">একবারে কয়টা দেখবে?</div><div class="seg" role="group" aria-label="একবারে কয়টা">${[10, 20, 30, 50, 0].map(m => `<button data-a="many" data-v="${m}" aria-pressed="${S.many === m}">${m ? bn(m) : 'সব'}</button>`).join('')}</div>` : ''}</section>` : ''}
  ${wk.length ? `<button class="sec row sp tap" data-a="go" data-v="score" style="width:calc(100% + 40px)"><span><span class="big" style="display:block">স্কোরবোর্ড</span><span class="g">এই সপ্তাহে ${wk.slice(0, 3).map(x => `${nm(x.p.id)} ${bn(x.sum)}`).join(', ')}</span></span>${I(FW, 22, 2)}</button>` : ''}
  ${n ? `<section class="sec" style="padding-bottom:0"><div class="row sp" style="margin-bottom:6px"><label for="find" class="big" style="margin:0">সব শব্দ</label><button class="btn m no" data-a="sheet">${I('M4 4h16v16H4zM4 10h16M10 4v16', 18, 1.8)}গুগল শিট</button></div><input id="find" type="search" placeholder="শব্দ খোঁজো" value="${esc(find)}" autocomplete="off" style="margin-bottom:8px"><div id="list">${wordList()}</div></section>` : ''}</main>` + nav('words');
};
V.newword = ({ id }) => {
  const w = W(id), d = draft.word || w || { w: '', m: '', s: '', a: '', e: '', l: 0 }, k = S.words.filter(x => isMe(x.p) && L.wday(x) === today()).length, en = 'lang="en" autocapitalize="none" spellcheck="true"';
  return head(w ? 'শব্দ বদলাও' : 'নতুন শব্দ', w ? '' : `<span class="g no">আজ তোমার ${bn(k)}টি</span>`, 1) + `<main><form data-f="word" data-v="${id || ''}">
  ${F('w-w', 'Word', d.w, '', en + ' maxlength="40"')}${F('w-m', 'Meaning (English)', d.m, '', en + ' maxlength="160"')}
  ${F('w-s', 'Synonym (ইচ্ছা হলে)', d.s, '', en + ' maxlength="200"', 'একাধিক হলে কমা দাও')}${F('w-a', 'Antonym (ইচ্ছা হলে)', d.a, '', en + ' maxlength="200"')}
  <div><label for="w-e">Example sentence (ইচ্ছা হলে)</label><textarea id="w-e" maxlength="500" lang="en">${esc(d.e)}</textarea></div>
  <div><label for="w-l">Level (ইচ্ছা হলে)</label><select id="w-l">${['নেই', '1, সহজ', '2, মাঝারি', '3, কঠিন'].map((t, i) => `<option value="${i}" ${+(d.l || 0) === i ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  ${w ? '<button class="btn p">সেভ করো</button>' : '<div class="two"><button class="btn" value="more">সেভ, আরেকটা</button><button class="btn p" value="one">সেভ করো</button></div>'}</form></main>`;
};
// ---- The shared Google Sheet: checked when the app opens, added only when someone presses the button
const dueNow = () => L.due(S.words.filter(w => !S.lvl || w.l === S.lvl), S.cards, today());
const plays = () => S.words.some(w => w.p === S.me) || S.quizzes.some(q => q.p === S.me) || Object.keys(S.cards).length > 0;
let sh = { text: null, error: '', busy: false, at: 0, id: '' };
const plan = () => sh.text === null ? null : L.sheet(sh.text, S, S.gone);
async function readSheet(now) {
  if (!S.in || !S.sheet || !PUSH_URL || sh.busy || (!now && sh.id === S.sheet && Date.now() - sh.at < 6e5)) return;
  sh = { ...sh, text: sh.id === S.sheet ? sh.text : null, busy: true, id: S.sheet }; if (now) render();
  try {
    const r = await fetch(PUSH_URL + '/sheet', { method: 'POST', headers: { Authorization: 'Bearer ' + await DB.idToken() } }), t = await r.text();
    sh = r.ok ? { ...sh, text: t, error: '', busy: false, at: Date.now() } : { ...sh, error: r.status === 409 ? t : 'busy', busy: false, at: Date.now() };
  } catch { sh = { ...sh, error: 'net', busy: false }; }
  refresh();
}
const sheetNews = () => { const p = plan(), n = p ? p.add.length + p.edit.length : 0; return n ? `<button class="btn p w" data-a="sheet" style="margin-bottom:14px">গুগল শিটে ${p.add.length ? `${bn(p.add.length)}টা নতুন শব্দ` : `${bn(n)}টা বদল`} আছে, দেখো</button>` : ''; };
function wordNews() { // on the board: what friends added since I last looked, and what waits in the sheet
  if (!plays()) return ''; const by = {}; S.words.forEach(w => { const p = w.by || w.p; if (S.seenWords && w.at > S.seenWords && p !== S.me) by[p] = (by[p] || 0) + 1; }); const l = Object.entries(by);
  return sheetNews() + (l.length ? `<button class="btn w" data-a="tab" data-v="words" style="margin-bottom:14px">${l.map(([p, n]) => `${esc(P(p).name)} ${bn(n)}টা`).join(', ')} নতুন শব্দ যোগ করেছে</button>` : '');
}
const SHERR = { none: 'শিটের লিংক পাওয়া যায়নি।', private: 'শিটটা এখনো বন্ধ। Share চেপে "Anyone with the link" আর Viewer করে দাও।', gone: 'এই লিংকে কোনো শিট নেই। লিংকটা মিলিয়ে দেখো।', big: 'শিটটা বেশি বড়।', busy: 'এখন পড়া যাচ্ছে না। একটু পরে আবার দেখো।', net: 'ইন্টারনেট নেই।' };
const WHY = { word: 'শব্দ লেখা নেই', meaning: 'অর্থ লেখা নেই', bangla: 'অর্থটা ইংরেজিতে লেখো', long: 'লেখা বেশি লম্বা', level: 'Level শুধু 1, 2 বা 3', twice: 'শিটে দুবার আছে', name: 'Name কোনো সদস্যের নামের সাথে মেলে না' };
V.sheet = ({ change }) => {
  const top = head('শব্দের শিট', S.sheet && !change ? `<button class="btn m no" data-a="resheet" ${sh.busy ? 'disabled' : ''}>${sh.busy ? 'দেখছি...' : 'আবার দেখো'}</button>` : '', 1);
  if (!S.sheet || change) return top + `<main><p style="font-size:18px;margin-bottom:14px">সবাই একটা গুগল শিটে শব্দ লেখো। তারপর এখান থেকে এক চাপে সব অ্যাপে আসবে।</p><ol style="padding-left:22px;margin-bottom:18px"><li>প্রথম সারিতে এই নামগুলো থাকবে: <b class="b" lang="en">Word, Meaning, Synonym, Antonym, Example 1, Example 2, Level, Name</b></li><li style="margin-top:8px">Name ঘরে অ্যাপের নামটাই লেখো: ${S.people.map(p => `<b class="b">${esc(p.name)}</b>`).join(', ')}</li><li style="margin-top:8px">Share চেপে "Anyone with the link" আর <b class="b">Viewer</b> করো। লিংক যার কাছে থাকবে সে পড়তে পারবে, তাই শুধু শব্দ রাখো।</li></ol>
  <form data-f="sheet">${F('s-u', 'শিটের লিংক', S.sheet ? sheetUrl() : '', 'https://docs.google.com/spreadsheets/...', 'inputmode="url"')}<button class="btn p">সেভ করো</button></form></main>`;
  const p = plan(), n = p ? p.add.length + p.edit.length : 0, row = (w, who, was) => `<div class="item"><div class="row" style="gap:8px"><span class="f1 b" lang="en" style="font-size:18px;overflow-wrap:anywhere">${esc(w.w)}</span>${tag(w)}</div><div class="g" lang="en">${esc(w.m)}</div>${was ? '' : `<div class="row g s" style="gap:8px">${sq(who)}${nm(who)}</div>`}</div>`;
  const body = sh.error ? `<p class="red b" style="font-size:18px">${SHERR[sh.error] || SHERR.busy}</p>` : !p ? '<p class="g">শিটটা দেখছি...</p>' : !p.head ? '<p class="red b" style="font-size:18px">প্রথম সারিতে Word আর Meaning নামের ঘর পাওয়া যায়নি।</p>' :
    `${n ? `<button class="btn p w" data-a="dosync" style="margin-bottom:6px">${[p.add.length && `${bn(p.add.length)}টা শব্দ যোগ করো`, p.edit.length && `${bn(p.edit.length)}টা বদলাও`].filter(Boolean).join(', ')}</button>` : `<p style="font-size:20px;font-weight:600">${p.rows ? 'শিটের সব শব্দ অ্যাপে আছে।' : 'শিটে এখনো কোনো শব্দ নেই।'}</p>`}
    <p class="g">শিটে মোট ${bn(p.rows)}টা, আগে থেকেই আছে ${bn(p.same)}টা${p.gone ? `, অ্যাপে মুছে ফেলা ${bn(p.gone)}টা` : ''}।</p>
    ${p.bad.length ? `<h2 class="big" style="margin-top:20px">${bn(p.bad.length)}টা সারি বাদ যাচ্ছে</h2>${p.bad.slice(0, 50).map(b => `<div class="item"><b class="b">সারি ${bn(b.row)}${b.w ? `: <span lang="en">${esc(b.w)}</span>` : ''}</b><div class="red">${WHY[b.why]}</div></div>`).join('')}` : ''}
    ${p.add.length ? `<h2 class="big" style="margin-top:20px">নতুন</h2>${p.add.slice(0, 100).map(w => row(w, w.p)).join('')}` : ''}${p.edit.length ? `<h2 class="big" style="margin-top:20px">শিটে বদলেছে</h2>${p.edit.slice(0, 100).map(([, w]) => row(w, '', 1)).join('')}` : ''}`;
  return top + `<main>${body}<div class="row" style="gap:20px;margin-top:20px"><a class="link" href="${sheetUrl()}" target="_blank" rel="noopener" style="display:flex;align-items:center">শিট খোলো</a><button class="link" data-a="newsheet">লিংক বদলাও</button></div></main>`;
};
const sheetUrl = () => { const [id, g] = S.sheet.split('/'); return /^[\w-]+$/.test(id) ? `https://docs.google.com/spreadsheets/d/${id}/edit${g ? '#gid=' + (+g || 0) : ''}` : '#'; };
const facts = w => [['Synonym', w.s], ['Antonym', w.a], ['Example', w.e]].filter(x => x[1]).map(([k, v]) => `<div><div class="g" style="font-size:14px">${k}</div><div lang="en" style="font-size:19px;line-height:1.4;font-weight:500;white-space:pre-line">${esc(v)}</div></div>`).join('');
// A round of flashcards: q = cards still to come. A missed card goes to the back of the round until it is known.
const round = ids => { const a = [...ids]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return { all: a, q: [...a], missed: {}, known: 0, open: false }; };
V.flash = () => {
  deck.q = deck.q.filter(W); const all = deck.all.filter(W), done = all.length - new Set(deck.q).size, w = W(deck.q[0]), again = w && deck.missed[w.id], bar = `<div class="steps" style="height:10px">${all.map((_, k) => `<span style="${k < done ? 'background:' + col(S.me) : ''}"></span>`).join('')}</div>`;
  if (!w) return head('ফ্ল্যাশকার্ড', '', 1) + `<main class="hold">${bar}<div style="padding:40px 0;text-align:center"><div style="font-size:64px;line-height:1.1;font-weight:700">${bn(deck.known)}/${bn(all.length)}</div><p class="big">টা শব্দ প্রথমবারেই জানতে</p><p class="g" style="margin-top:6px">${deck.known < all.length ? 'বাকিগুলো কাল আবার আসবে।' : 'দারুণ।'}</p></div>${dueNow().length ? '<button class="btn w" data-a="flash" style="margin-bottom:10px">আরও দেখো</button>' : ''}<button class="btn p w" data-a="back">শেষ</button></main>`;
  const days = L.diff(today(), L.next(S.cards[w.id], true, today())[1]);
  return head('ফ্ল্যাশকার্ড', `<span class="big no">${bn(done + 1)} / ${bn(all.length)}</span>`, 1) + `<main class="hold" style="display:flex;flex-direction:column">${bar}
  ${deck.open ? `<div class="card"><div lang="en"><div style="font-size:26px;line-height:1.25;font-weight:700">${esc(w.w)}</div><div style="margin-top:6px;font-size:30px;line-height:1.25;font-weight:600">${esc(w.m)}</div></div>${facts(w)}<div class="row g" style="margin-top:auto;gap:8px">${sq(w.p)}${isMe(w.p) ? 'তুমি যোগ করেছ' : esc(P(w.p).name) + ' যোগ করেছে'}</div></div>
  <div class="two" style="margin-top:18px"><button class="btn know" data-a="rate" data-v="0">জানতাম না<small class="g">একটু পরে আবার আসবে</small></button><button class="btn p know" data-a="rate" data-v="1">${again ? 'এবার পেরেছি' : 'জানতাম'}<small>${again ? 'কাল আবার আসবে' : bn(days) + ' দিন পরে আসবে'}</small></button></div>`
  : `<button class="card" data-a="flip" style="align-items:center;justify-content:center;text-align:center">${again ? '<span class="b red">আবার চেষ্টা করো</span>' : tag(w)}<span class="word" lang="en">${esc(w.w)}</span><span class="g">মনে মনে অর্থটা বলো, তারপর উল্টাও</span></button><button class="btn p w know" data-a="flip" style="margin-top:18px">উল্টাও</button>`}</main>`;
};
V.quiz = () => {
  const z = S.quiz, i = z.res.length - (z.ans ? 1 : 0), q = z.q[i], w = W(q.id) || { w: q.w, m: q.ok || '', s: '', a: '' }, a = z.ans, all = q.k === 'm' ? [] : L.answers(S.words, w, q.k), rest = a ? all.filter(x => !a.ok || L.norm(x) !== L.norm(a.t)) : [];
  const verdict = () => `<p style="margin-top:20px;font-size:30px;line-height:1.25;font-weight:700;color:${a.ok ? '#2f6b4f' : 'var(--red)'}">${a.ok ? 'ঠিক হয়েছে, +১' : 'ভুল হয়েছে'}</p>${rest.length ? `<p class="g">${a.ok ? 'এগুলোও ঠিক ছিল' : 'ঠিক উত্তর'}: <b class="b" lang="en" style="color:var(--ink)">${esc(rest.join(', '))}</b></p>` : ''}`;
  return head('আজকের চ্যালেঞ্জ', `<span class="big no">${bn(i + 1)} / ${bn(z.q.length)}</span>`, 1) + `<main class="hold" style="display:flex;flex-direction:column"><div class="steps" role="img" aria-label="${bn(L.sum(z.res))}টি ঠিক">${z.q.map((_, k) => `<span style="${k < z.res.length ? z.res[k] ? 'background:var(--ok)' : 'background:#fff;border:2px solid var(--red)' : k === i ? 'background:#fff;border:2px solid var(--ink)' : ''}"></span>`).join('')}</div>
  <p class="g" style="margin-top:28px;font-size:18px">${{ m: 'অর্থ কোনটা?', s: 'একটা synonym লেখো', a: 'একটা antonym লেখো' }[q.k]}</p><h2 class="word" lang="en" style="margin-bottom:14px">${esc(q.w)}</h2>
  ${q.k === 'm' ? q.o.map((o, n) => `<button class="opt ${a ? o === q.ok ? 'ok' : o === a.t ? 'no' : '' : ''}" lang="en" data-a="choose" data-v="${n}" ${a ? 'disabled' : ''}>${esc(o)}</button>`).join('') + (a ? verdict() : '')
  : a ? `<div class="opt ${a.ok ? 'ok' : 'no'}" lang="en" style="font-size:22px">${esc(a.t) || '<span class="g">উত্তর দাওনি</span>'}</div>${verdict()}` : `<form data-f="quiz"><input id="q-a" lang="en" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="60" value="${esc(z.typed || '')}" aria-label="উত্তর" style="min-height:60px;font-size:22px"><button class="btn p">দেখো ঠিক হলো কিনা</button><button type="button" class="link" data-a="skip">জানি না</button></form>`}
  ${a ? `<button class="btn p w no" data-a="nextq" style="margin-top:auto">${z.res.length < z.q.length ? 'পরের প্রশ্ন' : 'ফল দেখো'}</button>` : ''}</main>`;
};
V.score = () => {
  const td = today(), me = quizOf(S.me), run = running(), from = { day: td, week: L.weekStart(td), all: '' }[scoreTab], list = L.scores(S, from), bad = me ? me.q.filter(x => x.endsWith(':0')).map(x => x.split(':')).filter(x => W(x[0])) : [];
  const days = scoreTab === 'week' ? [...Array(7).keys()].map(i => L.add(from, i)) : [...Array(14).keys()].map(i => L.add(td, i - 13));
  const row = ({ p, q, n, sum }) => { const c = col(p.id), t = q.find(x => x.date === td); return `<section class="per"><div class="top"><div><h2>${esc(p.name)}${isMe(p.id) ? ' (তুমি)' : ''}</h2><span class="g s">${n ? `${bn(n)}টি শব্দ যোগ করেছে` : 'শব্দ যোগ করেনি'}${scoreTab === 'all' && q.length ? `, ${bn(q.length)} দিন চ্যালেঞ্জ` : ''}</span></div><div class="pct">${bn(sum)}</div></div>
  <div class="blocks" style="height:40px">${scoreTab === 'day' ? t ? t.q.map(x => `<span style="flex:1;border-radius:3px;${x.endsWith(':1') ? 'background:' + c : 'border:2px solid ' + c}"></span>`).join('') : '<span class="g s">আজ এখনো দেয়নি</span>' : days.map(d => { const x = S.quizzes.find(x => x.p === p.id && x.date === d); return `<span style="flex:1;border-radius:3px;background:${x ? part(c, x.right / x.n * 100) : 'var(--empty)'}"></span>`; }).join('')}</div></section>`; };
  return head('স্কোরবোর্ড', '', 1) + `<main>${me ? `<div class="row sp" style="align-items:flex-end;margin-bottom:16px"><div><div class="g">আজ পেয়েছ</div><div style="font-size:72px;line-height:1.1;font-weight:700;letter-spacing:-1px">${bn(me.right)}<span style="font-size:36px;font-weight:600">/${bn(me.n)}</span></div></div><div style="text-align:right;padding-bottom:10px"><div style="font-size:26px;line-height:1.2;font-weight:700">+${bn(me.right)} XP</div><div class="g">লেভেল ${bn(L.level(L.xp(S, S.me)))}</div></div></div>` : run || L.quiz(S.words, S.quizzes, td).length ? `<button class="btn p w" data-a="quiz" style="margin-bottom:16px">আজকের চ্যালেঞ্জ ${run ? 'শেষ করো' : 'দাও'}</button>` : ''}
  <div class="seg" role="group" aria-label="সময়">${[['day', 'আজ'], ['week', 'এই সপ্তাহ'], ['all', 'সব মিলিয়ে']].map(([k, t]) => `<button data-a="scoretab" data-v="${k}" aria-pressed="${k === scoreTab}">${t}</button>`).join('')}</div>
  ${list.map(row).join('') || '<p class="item g">এখনো কেউ শুরু করেনি।</p>'}<p class="g" style="margin-top:10px;font-size:14px">${{ day: 'প্রতি ব্লক একটা প্রশ্ন, ভরা মানে ঠিক।', week: 'প্রতি ব্লক একদিনের চ্যালেঞ্জ, শনি থেকে শুক্র। যত ভরা তত ঠিক।', all: 'নিচের ব্লকগুলো শেষ ১৪ দিনের। যত ভরা তত ঠিক।' }[scoreTab]}</p>
  ${bad.length ? `<h2 style="margin:24px 0 6px;font-size:20px;font-weight:700">আজ যা ভুল হয়েছে</h2>${bad.map(([id, k]) => { const w = W(id); return `<div class="item"><div class="b" lang="en" style="font-size:18px">${esc(w.w)}</div><div class="g">${KIND[k]}: <span lang="en" style="color:var(--ink)">${esc(k === 'm' ? w.m : L.answers(S.words, w, k).join(', '))}</span></div></div>`; }).join('')}<button class="btn w" data-a="flashbad" style="margin-top:12px">এগুলো ঝালাই করো</button>` : ''}</main>${nav('words')}`;
};
V.colour = () => {
  const on = pickc ?? P(S.me).c, o = S.people.find(p => !isMe(p.id)), bar = (c, n) => `<div class="blocks" aria-hidden="true">${[2, 1, 3, 1, 2, 1, 2, 3, 1, 2].map((h, i) => `<span style="flex:${h};border-radius:3px;background:${i < n ? COL[c] : 'var(--empty)'}"></span>`).join('')}</div>`;
  return head('তোমার রং', '', 1) + `<main class="hold" style="display:flex;flex-direction:column"><div class="big">${esc(P(S.me).name)} (তুমি)</div>${bar(on, 6)}${o ? `<div class="big" style="margin-top:14px">${esc(o.name)}</div>${bar(o.c, 8)}` : ''}
  <p class="g" style="margin:22px 0 14px">একটা রং একজনেরই। বদলালে সবার ফোনে বদলাবে।</p><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:16px 8px">${COL.map((c, i) => { const who = S.people.find(p => p.c === i && !isMe(p.id)); return `<button class="swatch" data-a="pickc" data-v="${i}" aria-label="${CNAME[i]}${who ? ', ' + esc(who.name) : ''}" aria-pressed="${i === on}" ${who && S.people.length <= COL.length ? 'disabled' : ''}><i style="background:${c}"></i><span style="min-height:19px;max-width:100%;overflow:hidden;text-overflow:ellipsis">${i === on ? 'তুমি' : who ? esc(who.name) : ''}</span></button>`; }).join('')}</div>
  <button class="btn p w no" data-a="savec" style="margin-top:auto">সেভ করো</button></main>`;
};
function answer(t, ok) { // locks the answer at once, so leaving and coming back does not give a second try
  const z = S.quiz, q = z.q[z.res.length], w = W(q.id); if (z.ans) return;
  ok = q.k === 'm' ? t === q.ok : !!w && L.check(S.words, w, q.k, t); z.res.push(ok ? 1 : 0); z.ans = { t, ok }; z.typed = ''; save(); render(1);
}

const SH = {};
SH.update = () => {
  const x = `<button class="btn i" data-a="close" aria-label="বন্ধ করো">${I('M6 6l12 12M18 6L6 18', 20, 2)}</button>`, top = t => `<div class="row sp"><h1 style="font-size:24px">${t}</h1>${x}</div>`; if (!fresh) return top('তোমার অ্যাপ সবচেয়ে নতুন');
  const p = JSON.parse(N.progress()), st = p.code === freshCode ? p.state : 'none';
  return top(`নতুন ভার্সন ${bn(esc(fresh))}`) + `<p class="g" style="margin:4px 0 16px">আগেরটার ওপরেই বসবে। লগইন, শব্দ, XP কিছুই মুছবে না।</p>` + (st === 'run' ? `<div class="fill" style="height:34px" role="progressbar" aria-valuenow="${p.part}"><i style="width:${p.part}%;background:${col(S.me)}"></i></div><p class="b" style="margin-top:8px">নামছে, ${bn(p.part)}%</p>`
    : st === 'done' ? `<button class="btn p w" data-a="install">ইনস্টল করো</button><p class="g s" style="margin-top:10px">প্রথমবার ফোন অনুমতি চাইতে পারে। "Allow from this source" চালু করে ফিরে এসো, তারপর Install চাপো।</p>`
    : `${st === 'fail' ? '<p class="red b" style="margin-bottom:10px">নামানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করো।</p>' : ''}<button class="btn p w" data-a="download">${st === 'fail' ? 'আবার নামাও' : 'নামাও'}</button>`) + `<a class="link" href="${APP_URL}/get" target="_blank" rel="noopener" style="display:block;margin-top:12px;padding:10px 0">ব্রাউজার দিয়ে নামাও</a>`;
};
SH.word = ({ id }) => { const w = W(id); return w ? `${tag(w)}<div class="row sp" style="align-items:flex-start"><div lang="en" class="f1"><h1 style="font-size:28px;line-height:1.25;font-weight:700;overflow-wrap:anywhere">${esc(w.w)}</h1><p style="font-size:21px;line-height:1.35;font-weight:600">${esc(w.m)}</p></div><button class="btn i" data-a="close" aria-label="বন্ধ করো">${I('M6 6l12 12M18 6L6 18', 20, 2)}</button></div><div style="display:flex;flex-direction:column;gap:14px;margin-top:14px">${facts(w)}</div><div class="row g" style="gap:8px;margin-top:16px">${sq(w.p)}${isMe(w.p) ? 'তুমি' : esc(P(w.p).name)}, ${day(L.wday(w))}</div>${isMe(w.p) ? `<div class="row" style="gap:20px"><button class="link" data-a="editword" data-v="${id}">বদলাও</button><button class="link" data-a="ask" data-k="word" data-v="${id}">মুছো</button></div>` : ''}` : ''; };
SH.panel = ({ id, p }) => {
  const t = T(id); if (!t) return ''; const me = isMe(p), d = L.doneLog(S, p, id), mins = L.minsOn(S, p, id), ls = S.logs.filter(l => l.p === p && l.task === id), keys = ls.filter(l => l.key), going = L.isGoing(S, p, id), mine = L.isDone(S, S.me, id), first = [...ls.map(l => l.date), ...S.starts.filter(s => s.p === p && s.task === id).map(s => L.ds(new Date(s.at)))].sort()[0];
  const prev = S.logs.filter(l => l.p === p && l.done && l.task !== id && (!d || l.date < d.date || (l.date === d.date && l.at < d.at))).sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at)[0];
  return `<div class="row sp"><div class="row b" style="gap:8px">${sq(p)}${nm(p)}: ${d ? 'শেষ' : going ? 'এখন চলছে' : me ? 'শুরু করোনি' : 'শুরু করেনি'}</div><button class="btn i" data-a="close" aria-label="বন্ধ করো">${I('M6 6l12 12M18 6L6 18', 20, 2)}</button></div>
  <h1 style="font-size:28px;line-height:1.25;font-weight:700">${esc(t.name)}</h1>
  <div class="row" style="align-items:baseline;margin-top:10px;flex-wrap:wrap"><span style="font-size:36px;line-height:1.1;font-weight:700">${dur(mins)}</span><span class="g">ধরা আছে ${bn(t.h)} ঘণ্টা</span></div>
  <div class="fill" style="height:34px;margin:10px 0 14px"><i style="width:${d ? 100 : Math.min(100, mins / t.h / 60 * 100)}%;background:${col(p)}"></i></div>
  ${first ? `<div class="kv"><span class="g">শুরু</span><b>${day(first)}</b></div>` : ''}${d ? `<div class="kv"><span class="g">শেষ</span><b>${day(d.date)}</b></div>` : ''}${t.due ? `<div class="kv"><span class="g">ডেডলাইন</span><b class="${!d && t.due < today() ? 'red' : ''}">${day(t.due)}</b></div>` : ''}
  ${t.link ? `<a class="btn" href="${esc(t.link)}" target="_blank" rel="noopener" style="margin:4px 0 14px">${I(DRV, 18, 2)}রিসোর্স খোলো (${kind(t.link)})</a>` : ''}
  ${t.note ? `<p style="margin-bottom:14px"><b class="b">সবার জন্য কথা</b><br>${esc(t.note)}</p>` : ''}
  ${keys.length ? `<p style="margin-bottom:14px"><b class="b">মূল কথা</b><br>${keys.map(l => esc(l.key)).join('<br>')}</p>` : ''}
  ${prev ? `<p style="margin-bottom:14px"><b class="b">আগের শেষ করা টাস্ক</b><br>${tname(prev.task)}, ${day(prev.date)}, ${dur(L.minsOn(S, p, prev.task))}</p>` : ''}
  <b class="b">কে কোথায়</b>${S.people.map(q => `<div class="row" style="gap:8px;padding:3px 0">${sq(q.id)}<span class="f1">${nm(q.id)}</span><span class="g">${L.isDone(S, q.id, id) ? 'শেষ, ' + dur(L.minsOn(S, q.id, id)) : L.isGoing(S, q.id, id) ? 'চলছে, ' + dur(L.minsOn(S, q.id, id)) : 'বাকি'}</span></div>`).join('')}
  <div class="${me || mine ? '' : 'two'}" style="margin-top:18px">${mine ? '' : L.isGoing(S, S.me, id) ? `<button class="btn p w" data-a="logtask" data-v="${id}">লগ দাও</button>` : `<button class="btn p w" data-a="start" data-v="${id}">${me ? 'শুরু করি' : 'আমিও শুরু করি'}</button>`}${me ? '' : `<button class="btn w" data-a="poke" data-v="${p}">খোঁচা দাও</button>`}</div>
  ${isMe(t.by) ? `<div class="row" style="gap:20px;margin-top:8px"><button class="link" data-a="edittask" data-v="${id}">টাস্ক বদলাও</button><button class="link" data-a="ask" data-k="task" data-v="${id}">টাস্ক মুছো</button></div>` : `<p class="g s" style="margin-top:10px">যোগ করেছে ${nm(t.by)}</p>`}`;
};
SH.goal = () => `<div class="row sp" style="margin-bottom:12px"><h1 style="font-size:24px">গ্রুপের লক্ষ্য</h1><button class="btn i" data-a="close" aria-label="বন্ধ করো">${I('M6 6l12 12M18 6L6 18', 20, 2)}</button></div><form data-f="goal">${F('g-n', 'লক্ষ্যের নাম', S.goal.name, 'যেমন: IELTS', 'maxlength="30"')}${F('g-e', 'শেষ দিন', S.goal.end, '', 'type="date"', 'ফাঁকা রাখলে কোনো শেষ সীমা থাকবে না।')}
  <label class="check"><input type="checkbox" id="g-on" ${S.weekly.on ? 'checked' : ''}>সাপ্তাহিক ঘণ্টার লক্ষ্য</label>${F('g-h', 'সপ্তাহে কত ঘণ্টা', bn(S.weekly.h), '', 'inputmode="decimal"')}${F('g-d', 'গ্রুপের ড্রাইভ লিংক', S.drive, 'https://drive.google.com/...', 'inputmode="url"')}<button class="btn p">সবার জন্য সেভ করো</button></form>`;
SH.ask = ({ k, v }) => `<h1 style="font-size:24px">${{ word: 'শব্দটা মুছবে?', chat: 'মেসেজটা মুছবে?', log: 'লগটা মুছবে?', notice: 'নোটিশটা মুছবে?', task: 'টাস্কটা মুছবে?', out: 'লগ আউট করবে?', reset: 'রিসেট লিংক বানাবে?' }[k]}</h1><p style="margin:6px 0 18px">${{ word: 'সবার তালিকা আর ফ্ল্যাশকার্ড থেকে চলে যাবে।', chat: 'সবার চ্যাট থেকে চলে যাবে। কেউ আগেই নোটিফিকেশনে দেখে থাকতে পারে।', log: 'এর ঘণ্টা আর XP চলে যাবে।', notice: 'সবার বোর্ড থেকে চলে যাবে।', task: 'এই টাস্কের XP সবার কাছ থেকে চলে যাবে। পড়ার ঘণ্টা থাকবে।', out: 'আবার ঢুকতে নাম আর পাসওয়ার্ড লাগবে।', reset: 'লিংকটা পেলে যে কেউ এই নামে ঢুকতে পারবে, তাই শুধু তাকেই পাঠাও। তুমি বানিয়েছ, এটা নোটিশ বোর্ডে সবাই দেখবে।' }[k]}</p><div class="two"><button class="btn" data-a="close">থাক</button><button class="btn p" data-a="del" data-k="${k}" data-v="${v || ''}">${{ out: 'লগ আউট', reset: 'বানাও' }[k] || 'মুছো'}</button></div>`;
SH.made = ({ code }) => `<h1 style="font-size:24px">গ্রুপ তৈরি হয়েছে</h1><p style="margin:6px 0">বন্ধুরা যোগ দিতে এই কোডটা লাগবে:</p><div style="font-size:36px;font-weight:700;letter-spacing:2px">${esc(code)}</div><p class="g" style="margin:6px 0 18px">পরে ঘণ্টার বোতামে চাপলেও কোডটা পাবে।</p><button class="btn p w" data-a="close">ঠিক আছে</button>`;
const askSetup = () => { if (N && !S.setup) sheet = { s: 'setup' }; };
SH.setup = () => { // first time on this phone
  let s = {}; try { s = JSON.parse(N.status()); } catch { }
  const step = (ok, n, t, d, v) => `<div class="item"><div class="row sp"><b class="b" style="font-size:18px">${bn(n)}. ${t}</b>${ok ? '<span class="g">হয়ে গেছে</span>' : ''}</div><p class="g s">${d}</p>${ok ? '' : `<button class="btn w" data-a="native" data-v="${v}" style="margin-top:8px">চালু করো</button>`}</div>`;
  return `<h1 style="font-size:24px">নোটিফিকেশন ঠিক করে নাও</h1><p class="g" style="margin:4px 0 12px">নাহলে অ্যাপ বন্ধ থাকলে বন্ধুদের খোঁচা আর মেসেজ আসবে না।</p>
  ${step(s.notes, 1, 'নোটিফিকেশনের অনুমতি', 'Allow চাপো।', 'allow')}${step(s.free, 2, 'ব্যাটারি সীমা তুলে দাও', 'Allow বা "No restrictions" বেছে নাও।', 'battery')}${step(false, 3, 'অটোস্টার্ট', 'তালিকায় Ebar Serious! থাকলে চালু করো। এমন কিছু না পেলে বাদ দাও।', 'autostart')}
  <button class="btn p w" data-a="setupdone" style="margin-top:14px">শেষ</button>`;
};
SH.gain = ({ x, up, lv, name }) => `<div style="text-align:center;padding:12px 0"><div class="g big">${esc(name)}</div><div style="font-size:64px;line-height:1.1;font-weight:700">+${bn(x)} XP</div>${up ? `<div style="font-size:24px;font-weight:700;margin-top:6px">লেভেল ${bn(lv)}!</div>` : ''}</div><button class="btn p w" data-a="close" style="margin-top:14px">ঠিক আছে</button>`;
SH.reset = ({ id }) => `<h1 style="font-size:24px">${esc(poss(P(id).name))} রিসেট লিংক তৈরি</h1><p style="margin:6px 0 18px">এটা একবার কাজ করবে, ১ ঘণ্টার মধ্যে। শুধু ${esc(P(id).name)}কেই পাঠাও।</p><div class="two"><button class="btn" data-a="close">বন্ধ করো</button><button class="btn p" data-a="share">পাঠাও</button></div>`;

const share = t => N ? N.share(t) : navigator.clipboard.writeText(t).then(() => toast('কপি হয়েছে, এখন পেস্ট করে পাঠাও'), () => toast(t));
function saveFile(name, t) { if (N) return N.save(name, t); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
let tt; function toast(t) { $('#toast').textContent = t; clearTimeout(tt); tt = setTimeout(() => $('#toast').textContent = '', 2600); }
function notify(k, title, body, wait = 0) { const m = S.prefs[k]; if (m === 2) return false; if (N) N.notify(title, body, m === 0, wait); else setTimeout(() => toast(title + ': ' + body), wait); return true; }

let lastKey = '';
function render(top) {
  const c = !S.ready ? { s: 'wait' } : S.in ? stack[stack.length - 1] : { s: 'login' }, key = c.s + (c.id || '') + (c.s === 'chat' ? room : ''), y = $('#app main')?.scrollTop || 0;
  if (top) $('#toast').textContent = '';
  if (c.s === 'notice') { S.seenNotice = Date.now(); save(); }
  if (c.s === 'chat') { S.seenChat[room] = Date.now(); save(); }
  if (S.in && (c.s === 'words' || !S.seenWords)) { S.seenWords = Date.now(); save(); }
  document.documentElement.style.setProperty('--mine', col(S.me) + '30');
  $('#app').innerHTML = V[c.s](c);
  const m = $('#app main'); if (c.s === 'chat') m.scrollTop = m.scrollHeight; else if (key === lastKey && !top) m.scrollTop = y;
  lastKey = key; drawSheet(); live();
}
function drawSheet() { const h = sheet && SH[sheet.s](sheet); if (h) $('#toast').textContent = ''; $('#sheet').innerHTML = h ? `<div class="sh" role="dialog" aria-modal="true">${h}</div>` : ''; }
const swap = (s, x = {}) => { sheet = null; stack[stack.length - 1] = { s, ...x }; render(1); };
const go = (s, x = {}) => { sheet = null; stack.push({ s, ...x }); render(1); };
const tab = s => { sheet = null; editing = null; stack = s === 'board' ? [{ s }] : [{ s: 'board' }, { s }]; render(1); };
window.goBack = () => { if (sheet) { sheet = null; drawSheet(); return true; } if (S.in && stack.length > 1) { const c = stack.pop(); if (c.s === 'log' && editing) { editing = null; draft.log = null; } if (c.s === 'newtask') draft.task = null; if (c.s === 'newword') draft.word = null; render(1); return true; } return false; };

const entry = () => { const d = draft.log, h = num(d.h); return { id: editing || 'new', p: S.me, task: logMode === 'extra' ? null : d.task, min: Math.round(h * 60), date: d.date, at: Date.now(), key: d.key.trim(), stuck: d.stuck.trim(), done: logMode !== 'extra' && d.done }; };
const withLog = e => ({ ...S, logs: [...S.logs.filter(l => l.id !== e.id), e] });
function live() { // live XP lines on the two forms
  const x = $('#xp'), t = $('#txp');
  if (x) {
    const e = entry(), ok = e.min > 0 && e.min <= 960, task = T(e.task); $('#est').textContent = task ? `টাস্কের জন্য ধরা আছে ${bn(task.h)} ঘণ্টা${L.minsOn(S, S.me, task.id) ? `, আগে দিয়েছ ${dur(L.minsOn(S, S.me, task.id))}` : ''}` : 'প্রতি ৩০ মিনিটে ৫ XP, দিনে সর্বোচ্চ ২০';
    if (!ok) { x.innerHTML = `<span class="g">ঘণ্টা লিখলে এখানে XP দেখাবে।</span>`; return; }
    const g = L.xp(withLog(e), S.me) - L.xp(S, S.me), q = task && e.done && L.taskXP(withLog(e), S.me, task);
    x.innerHTML = `<div style="font-size:40px;line-height:1.1;font-weight:700">${g < 0 ? '−' : '+'}${bn(Math.abs(g))} XP</div><div class="g">${q ? ['টাস্ক ' + bn(q.base), q.early && 'ডেডলাইনের আগে ' + bn(q.early), q.fast && 'কম সময়ে ' + bn(q.fast)].filter(Boolean).join(', ') + (!q.fast && !e.key && L.minsOn(withLog(e), S.me, task.id) < task.h * 60 ? '। মূল কথা লিখলে কম সময়ের বোনাস পাবে।' : '') : task ? 'টাস্ক শেষ করলে XP পাবে।' : 'অতিরিক্ত অনুশীলন'}</div>`;
  }
  if (t) { const h = num($('#t-h').value), b = Math.max(10, Math.round(h * 10)), z = Math.round(b * .2); t.innerHTML = h > 0 ? `<b style="font-size:20px">${bn(b)} XP</b><div class="g">${$('#t-due').value ? `ডেডলাইনের মধ্যে শেষ করলে ${bn(z)}, ` : ''}কম সময়ে করলে আরও ${bn(z)}।</div>` : '<span class="g">ঘণ্টা লিখলে এখানে XP দেখাবে।</span>'; }
}
const err = (id, m) => { $('#' + id + '-e').textContent = m; $('#' + id).focus(); return false; };

const A = {
  sheet: () => { go('sheet'); readSheet(true); }, resheet: () => readSheet(true), newsheet: () => go('sheet', { change: 1 }), lvl: d => { S.lvl = +d.v; save(); render(); },
  dosync: () => {
    const p = plan(), t = Date.now(), n = [...p.add.map((w, i) => ({ ...w, by: S.me, at: t + i })), ...p.edit.map(([was, w]) => { const { l, ...old } = was; return { ...old, ...w, by: S.me }; })]; if (!n.length) return;
    S = { ...S, words: [...S.words.filter(w => !n.some(x => x.id === w.id)), ...n] }; render(1); toast([p.add.length && `${bn(p.add.length)}টা শব্দ যোগ হয়েছে`, p.edit.length && `${bn(p.edit.length)}টা বদলেছে`].filter(Boolean).join(', '));
    Promise.allSettled(n.map(w => DB.put('words', w.id, w))).then(r => { const bad = r.filter(x => x.status === 'rejected'); if (bad.length) { console.warn(bad[0].reason); toast(`${bn(bad.length)}টা সেভ হয়নি, আবার চেষ্টা করো`); refresh(); } });
  },
  update: () => { sheet = { s: 'update' }; watch(); drawSheet(); }, download: () => { if (!N.update(freshCode)) return toast('নামানো যায়নি, নিচের লিংকটা চাপো'); sheet.go = true; watch(); }, install: () => { if (!N.install()) toast('খোলা যায়নি, নিচের লিংকটা চাপো'); },
  newword: () => { draft.word = null; go('newword'); }, editword: d => { draft.word = null; go('newword', { id: d.v }); }, word: d => { sheet = { s: 'word', id: d.v }; drawSheet(); }, more: () => { more += 50; $('#list').innerHTML = wordList(); },
  many: d => { S.many = +d.v; save(); render(); }, scoretab: d => { scoreTab = d.v; render(); }, colour: () => { pickc = null; go('colour'); }, pickc: d => { pickc = +d.v; render(); },
  savec: () => { if (pickc !== null && pickc !== P(S.me).c) { S.people = S.people.map(p => isMe(p.id) ? { ...p, c: pickc, color: pickc } : p); send(DB.colour(pickc)); goBack(); toast('রং বদলেছে'); } else goBack(); },
  flash: () => { const l = dueNow(); deck = round(l.slice(0, S.many || l.length).map(w => w.id)); stack[stack.length - 1].s === 'flash' ? render(1) : go('flash'); },
  flashbad: () => { deck = round(new Set(quizOf(S.me).q.filter(x => x.endsWith(':0')).map(x => x.split(':')[0]))); go('flash'); },
  flip: () => { deck.open = true; render(1); },
  rate: d => { // the first answer decides the next day; later tries in the same round are only practice
    const id = deck.q.shift(), k = d.v === '1'; deck.open = false; if (!k) deck.q.push(id);
    if (!deck.missed[id]) { const c = L.next(S.cards[id], k, today()); S.cards = { ...S.cards, [id]: c }; send(DB.cards({ [id]: c })); if (k) deck.known++; else deck.missed[id] = true; }
    render(1);
  },
  quiz: () => { if (quizOf(S.me)) return toast('আজকেরটা দেওয়া হয়ে গেছে'); if (!running()) { S.quiz = { d: today(), me: S.me, q: L.quiz(S.words, S.quizzes, today()).map(q => ({ ...q, w: W(q.id).w })), res: [] }; save(); } if (S.quiz.res.length === S.quiz.q.length && !S.quiz.ans) return A.nextq(); go('quiz'); },
  choose: d => answer(S.quiz.q[S.quiz.res.length].o[+d.v]), skip: () => answer(''),
  nextq: () => {
    const z = S.quiz; z.ans = null; save(); if (z.res.length < z.q.length) return render(1);
    const x = { p: S.me, date: z.d, n: z.q.length, right: L.sum(z.res), at: Date.now(), q: z.q.map((q, i) => `${q.id}:${q.k}:${z.res[i]}`) }, id = S.me + '_' + z.d, wrong = Object.fromEntries(z.q.filter((_, i) => !z.res[i]).map(q => [q.id, [0, today()]])), was = L.level(L.xp(S, S.me));
    S = { ...S, quizzes: [...S.quizzes.filter(q => q.id !== id), { ...x, id }], cards: { ...S.cards, ...wrong }, quiz: null }; save(); send(DB.put('quizzes', id, x), { t: 'quiz', id }); if (Object.keys(wrong).length) send(DB.cards(wrong));
    scoreTab = 'day'; stack[stack.length - 1].s === 'quiz' ? swap('score') : go('score'); const lv = L.level(L.xp(S, S.me)); if (lv > was) { sheet = { s: 'gain', x: x.right, up: 1, lv, name: 'শব্দের চ্যালেঞ্জ' }; drawSheet(); }
  },
  back: () => goBack(), close: () => { const next = sheet?.s === 'made'; sheet = null; if (next) askSetup(); drawSheet(); }, tab: d => { if (d.v === 'log' && editing) draft.log = null; tab(d.v); }, go: d => go(d.v), person: d => go('person', { id: d.v }),
  panel: d => { sheet = { s: 'panel', id: d.v, p: d.p }; drawSheet(); }, goal: () => { sheet = { s: 'goal' }; drawSheet(); }, ask: d => { sheet = { s: 'ask', k: d.k, v: d.v }; drawSheet(); },
  reset: d => { sheet = { s: 'ask', k: 'reset', v: d.v }; drawSheet(); }, share: () => share(sheet.text),
  invite: () => { const t = `Ebar Serious! অ্যাপে আমাদের গ্রুপে যোগ দাও\nঅ্যাপ: ${APP_URL}/get\nগ্রুপ কোড: ${S.code}`; share(t); }, backup: () => { const { ready, in: _, prefs, seenChat, seenNotice, code, ...x } = S; const t = JSON.stringify({ saved: new Date().toISOString(), ...x }, null, 1); saveFile(`ebar-serious-${today()}.json`, t); },
  resetform: () => { resetting = resetting === null ? '' : null; render(1); }, done: () => { showDone = !showDone; render(); }, newtask: () => { draft.task = null; go('newtask'); }, edittask: d => { draft.task = null; go('newtask', { id: d.v }); },
  mode: d => { logMode = d.v; render(); }, hours: d => { $('#l-h').value = draft.log.h = d.v === '.৫' ? '০.৫' : d.v; $('#l-h-e').textContent = ''; live(); },
  logtask: d => { editing = null; logMode = 'task'; draft.log = { task: d.v, h: '', key: '', stuck: '', done: !!d.d, date: today() }; tab('log'); },
  editlog: d => { editing = d.v; draft.log = null; logMode = S.logs.find(l => l.id === d.v).task ? 'task' : 'extra'; go('log'); },
  start: d => { send(DB.put('starts', S.me + '_' + d.v, { p: S.me, task: d.v, at: Date.now() })); toast('শুরু হলো। পড়া শেষে লগ দিও।'); },
  poke: d => {
    const last = Math.max(0, ...S.chats.filter(c => c.poke && c.p === S.me && c.room === d.v).map(c => c.at)), w = Math.ceil((last + 36e5 - Date.now()) / 6e4);
    if (w > 0) return toast(`আবার খোঁচা দিতে পারবে ${bn(w)} মিনিট পরে`);
    const id = DB.newId(); send(DB.say(d.v, id, { p: S.me, at: Date.now(), text: 'পড়তে বসো!', poke: true }), { t: 'msg', room: DB.room(d.v), id }); toast(`${P(d.v).name}কে খোঁচা দিয়েছ`);
  },
  dm: d => { room = d.v; draft.chat = ''; tab('chat'); }, room: d => { room = d.v; draft.chat = ''; render(1); }, month: d => { month = d.v; render(1); },
  mention: d => { const i = $('.comp input'); i.value = i.value.replace(/@[^\s@]*$/, '@' + d.v + ' '); draft[i.id] = i.value; $('#sug').hidden = true; i.focus(); },
  pref: d => { S.prefs[d.k] = +d.v; save(); device(1); render(); },
  remday: d => { const v = +d.v, l = S.prefs.days; S.prefs.days = l.includes(v) ? l.filter(x => x !== v) : [...l, v].sort(); save(); device(1); render(); },
  test: () => { const [k, , t, b] = PR.find(p => p[0] === $('#test').value); if (N) N.allow(); toast(notify(k, t, b, 5000) ? 'আসছে ৫ সেকেন্ড পরে' : 'এটা বন্ধ করা আছে'); },
  native: d => N[d.v](), setupdone: () => { S.setup = true; save(); A.close(); },
  del: async ({ k, v }) => {
    sheet = null; drawSheet();
    if (k === 'out') { S.ready = false; render(); return DB.logout(N && JSON.parse(N.status()).token); }
    if (k === 'reset') { toast('বানাচ্ছি...'); try { const { code, notice } = await DB.makeReset(v); push({ t: 'notice', id: notice }); const n = P(v).name; sheet = { s: 'reset', id: v, text: PUSH_URL ? `Ebar Serious! ${poss(n)} নতুন পাসওয়ার্ড দাও (১ ঘণ্টার মধ্যে): ${PUSH_URL}/r#${code}` : `Ebar Serious! ${poss(n)} রিসেট কোড (১ ঘণ্টার মধ্যে): ${code}` }; drawSheet(); } catch (e) { toast(e.code === 'unavailable' ? 'ইন্টারনেট নেই' : 'বানানো যায়নি, আবার চেষ্টা করো'); } return; }
    const col = k + 's', x = S[col].find(i => i.id === v); if (!x) return;
    if (k === 'chat') return send(DB.unsay(x.room, x)); if (k === 'task') draft.log = null; if (k === 'word') toast('মুছে গেছে');
    send(DB.del(col, x)); render();
  }
};
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return A.close();
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if (b.tagName === 'A') e.preventDefault(); A[b.dataset.a](b.dataset); }
});
document.addEventListener('input', e => {
  const i = e.target, v = i.type === 'checkbox' ? i.checked : i.value, er = $('#' + i.id + '-e'); if (er) er.textContent = '';
  if (i.id.startsWith('l-') && draft.log) draft.log[i.id.slice(2)] = v;
  if (i.id.startsWith('t-')) draft.task = { name: $('#t-name').value, link: $('#t-link').value, h: $('#t-h').value, due: $('#t-due').value, note: $('#t-note').value };
  if (i.id.startsWith('w-') && i.form) draft.word = { w: $('#w-w').value, m: $('#w-m').value, s: $('#w-s').value, a: $('#w-a').value, e: $('#w-e').value, l: $('#w-l').value };
  if (i.id === 'q-a') S.quiz.typed = v;
  if (i.id === 'find') { find = v; more = 30; $('#list').innerHTML = wordList(); }
  if (i.id === 'notice' || i.id === 'chat') { draft[i.id] = v; const m = v.match(/@([^\s@]*)$/), s = $('#sug'), o = m ? ['সবাই', ...S.people.filter(p => !isMe(p.id)).map(p => p.name)].filter(n => n.startsWith(m[1])) : []; s.hidden = !o.length; s.innerHTML = o.map(n => `<button type="button" data-a="mention" data-v="${esc(n)}">@${esc(n)}</button>`).join(''); }
  live();
});
document.addEventListener('change', e => { if (e.target.id === 'rem-at') { S.prefs.at = +e.target.value; save(); device(1); toast('সেভ হয়েছে'); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.dataset.f, val = id => $('#' + id).value.trim();
  if (f === 'login' || f === 'reset') {
    if (working) return; const pass = $('#a-p').value, n = f === 'login' ? val('a-n') : '', bad = { 'auth/invalid-credential': 'পাসওয়ার্ড ভুল', 'auth/wrong-password': 'পাসওয়ার্ড ভুল', 'auth/network-request-failed': 'ইন্টারনেট নেই', offline: 'ইন্টারনেট নেই', unavailable: 'ইন্টারনেট নেই', 'auth/too-many-requests': 'অনেকবার চেষ্টা হয়েছে, একটু পরে দাও', 'need-code': 'এই নামে কেউ নেই। নতুন হলে গ্রুপ কোড দাও, নাহলে নামটা দেখো', 'bad-code': 'গ্রুপ কোড ঠিক নেই', 'bad-reset': 'কোডটা ভুল, পুরোনো বা আগে ব্যবহার হয়েছে' };
    if (f === 'login') { if (!n) return err('a-n', 'নাম দাও'); if (/[\s@]/.test(n)) return err('a-n', 'নামটা এক শব্দে দাও'); }
    if (f === 'reset' && !val('a-r')) return err('a-r', 'কোড দাও'); if (pass.length < 6) return err('a-p', 'অন্তত ৬ অক্ষর দাও');
    working = true; const b = e.target.querySelector('.btn'), old = b.textContent; b.textContent = 'একটু দাঁড়াও...'; $('#a-e').textContent = '';
    (f === 'login' ? DB.login(n, pass, val('a-c')) : DB.useReset(val('a-r').split('#').pop(), pass)).then(r => { resetting = null; S.replaced = false; tab('board'); if (r?.made) sheet = { s: 'made', code: r.made }; else askSetup(); drawSheet(); })
      .catch(x => { console.warn(x); b.textContent = old; $('#a-e').textContent = bad[x.code] || 'হলো না, আবার চেষ্টা করো (' + (x.code || 'error') + ')'; }).finally(() => working = false);
    return;
  }
  if (f === 'task') {
    const h = num(val('t-h')), link = url(val('t-link')), id = e.target.dataset.v; if (!val('t-name')) return err('t-name', 'টাস্কের নাম দাও'); if (link === null) return err('t-link', 'লিংকটা ঠিক নেই'); if (!(h > 0 && h <= 100)) return err('t-h', '০.১ থেকে ১০০');
    const x = { name: val('t-name'), link, h, due: val('t-due') || null, note: val('t-note') };
    const k = id || DB.newId(), was = T(id); send(DB.put('tasks', k, was ? { ...was, ...x } : { ...x, by: S.me, at: Date.now() }), id ? null : { t: 'task', id: k });
    draft.task = null; tab('tasks'); return toast(id ? 'সেভ হয়েছে' : 'সবার জন্য যোগ হয়েছে');
  }
  if (f === 'log') {
    const n = entry(); if (!(n.min > 0 && n.min <= 960)) return err('l-h', '০.১ থেকে ১৬ ঘণ্টার মধ্যে লেখো');
    const old = S.logs.find(l => l.id === n.id), b = L.xp(S, S.me); if (old) n.at = old.at; else n.id = DB.newId();
    S = withLog(n); send(DB.put('logs', n.id, n), old ? null : { t: 'log', id: n.id, lv: L.level(L.xp(S, S.me)) > L.level(b) ? L.level(L.xp(S, S.me)) : 0 }); const a = L.xp(S, S.me); draft.log = null; editing = null; logMode = 'task'; tab('board');
    if (a > b) { sheet = { s: 'gain', x: a - b, up: L.level(a) > L.level(b), lv: L.level(a), name: n.task ? T(n.task).name : 'অতিরিক্ত অনুশীলন' }; drawSheet(); } else toast('সেভ হয়েছে'); return;
  }
  if (f === 'sheet') { const id = L.sheetId(val('s-u')); if (!id) return err('s-u', 'এটা গুগল শিটের লিংক না'); send(DB.group({ sheet: id })); S.sheet = id; sh = { text: null, error: '', busy: false, at: 0, id: '' }; stack = stack.filter(x => x.s !== 'sheet'); go('sheet'); setTimeout(() => readSheet(true), 1200); return; }
  if (f === 'word') {
    const x = { w: val('w-w'), m: val('w-m'), s: L.words(val('w-s')).join(', '), a: L.words(val('w-a')).join(', '), e: val('w-e'), l: +val('w-l') || undefined }, id = e.target.dataset.v, twin = L.same(S.words, x.w, id), was = W(id);
    if (!L.norm(x.w)) return err('w-w', 'শব্দটা লেখো'); if (twin) return err('w-w', `এটা আগে থেকেই আছে, ${isMe(twin.p) ? 'তুমি' : P(twin.p).name} যোগ করেছ${isMe(twin.p) ? '' : 'ে'}`);
    if (!x.m) return err('w-m', 'অর্থটা লেখো'); if (/[\u0980-\u09ff]/.test(x.m)) return err('w-m', 'অর্থটা ইংরেজিতে লেখো');
    const k = id || DB.newId(), n = was ? { ...was, ...x } : { ...x, p: S.me, at: Date.now() }; S = { ...S, words: [...S.words.filter(q => q.id !== k), { ...n, id: k }] }; if (!n.l) delete n.l; send(DB.put('words', k, n)); draft.word = null;
    if (!id && e.submitter?.value === 'more') { render(1); toast(`${x.w} সেভ হয়েছে`); return $('#w-w').focus(); }
    goBack(); return toast(id ? 'সেভ হয়েছে' : `${x.w} সেভ হয়েছে`);
  }
  if (f === 'quiz') { const a = val('q-a'); if (!a) return $('#q-a').focus(); return answer(a); }
  if (f === 'goal') { const h = num(val('g-h')), d = url(val('g-d')); if (d === null) return err('g-d', 'লিংকটা ঠিক নেই'); if ($('#g-on').checked && !(h > 0 && h <= 168)) return err('g-h', '১ থেকে ১৬৮'); send(DB.group({ goal: val('g-n'), end: val('g-e'), weekOn: $('#g-on').checked, weekH: h > 0 ? h : S.weekly.h, drive: d })); sheet = null; drawSheet(); return toast('সেভ হয়েছে'); }
  if (f === 'notice' || f === 'chat') { const t = val(f); if (!t) return; const id = DB.newId(), m = { p: S.me, at: Date.now(), text: t }; draft[f] = ''; $('#' + f).value = ''; if (f === 'notice') { month = null; send(DB.put('notices', id, m), { t: 'notice', id }); } else send(DB.say(room, id, m), { t: 'msg', room: DB.room(room), id }); if (f === 'chat') $('#chat').focus(); }
});
// Something changed on the server. Never disturb a form or a half-typed message.
let queued = 0;
function refresh() {
  if (queued) return; queued = requestAnimationFrame(() => {
    queued = 0; const a = document.activeElement, c = S.in ? stack[stack.length - 1].s : '';
    if (S.in && /^(log|newtask|newword|quiz|flash|colour|sheet)$/.test(c) && $('#app form,#app .hold') || (sheet && sheet.s === 'goal') || (!S.in && S.ready && $('[data-f=login],[data-f=reset]') && !S.replaced)) return;
    const keep = a && /^(notice|chat|find)$/.test(a.id) ? [a.id, a.selectionStart] : null, sug = $('#sug')?.innerHTML; render();
    if (keep) { const i = $('#' + keep[0]); if (i) { i.focus(); i.setSelectionRange(keep[1], keep[1]); if (sug) { $('#sug').innerHTML = sug; $('#sug').hidden = !/@[^\s@]*$/.test(i.value); } } }
  });
}
// Colours: what each person chose. A member without one takes the free colour shown for them, once.
let pinned = false;
function paint() {
  const c = L.colours(S.people, COL.length), me = S.people.find(isMeP); S.people = S.people.map(p => ({ ...p, c: c[p.id] }));
  if (me && me.color === undefined && !pinned) { pinned = true; DB.colour(c[me.id]).catch(e => console.warn(e)); }
}
const isMeP = p => p.id === S.me, text = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const RULE = { words: ({ l, ...w }) => ({ ...w, w: text(w.w, 40), m: text(w.m, 160), s: text(w.s, 200), a: text(w.a, 200), e: text(w.e, 500), ...([1, 2, 3].includes(l) ? { l } : {}), at: +w.at || 0 }), quizzes: q => ({ ...q, right: +q.right || 0, n: +q.n || 10, q: Array.isArray(q.q) ? q.q.map(String) : [] }), tasks: t => ({ ...t, link: url(t.link) || '', h: +t.h || 1, due: /^\d{4}-\d\d-\d\d$/.test(t.due) ? t.due : null }) }; // never trust a link from outside
let sent = ''; function device(now) { // tells the sender program where this phone is
  if (!N || !S.in) return; const { token: t, code } = JSON.parse(N.status()), p = { ...S.prefs, code: code || 0 }, k = S.me + t + JSON.stringify(p); if (!t) return now === 9 ? 0 : setTimeout(device, 5000, (now || 0) + 1);
  if (k !== sent) { sent = k; DB.device(t, p).catch(e => { sent = ''; console.warn(e); }); }
}
window.onPush = (title, body, d) => { if (d.go === 'update') news(true); const c = S.in && stack[stack.length - 1].s; if (!(c === 'chat' && d.go === 'chat' && d.room === room)) toast(title + ': ' + body); };
window.launched = () => { // opened from a notification or a reset link
  if (!N) return; let d; try { d = JSON.parse(N.launch()); } catch { return; }
  if (d.go === 'update' && S.in) { tab('board'); return news(true).then(A.update); }
  if (d.reset && !S.in) { resetting = d.reset; render(1); } else if (d.reset) toast('আগে লগ আউট করো, তারপর লিংকে চাপো');
  if (S.in && d.go && NAV.some(n => n[0] === d.go)) { if (d.go === 'chat' && d.room) room = d.room; tab(d.go); }
};
if (!N) { // in a browser: the Back button, the Esc key and reset links
  const h = location.hash.slice(1); if (/^[0-9a-f]{32}\.[a-z0-9]{28}$/.test(h)) resetting = h;
  history.replaceState(null, '', location.pathname); history.pushState(null, '');
  addEventListener('popstate', () => goBack() ? history.pushState(null, '') : history.back());
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) A.close(); });
}
DB.start(p => {
  const was = S.in; for (const k in RULE) if (p[k]) p[k] = p[k].map(RULE[k]);
  Object.assign(S, p); if (p.people) paint(); if ('in' in p) { if (!p.in) { stack = [{ s: 'board' }]; sheet = null; } render(1); if (!was || !p.in) launched(); device(); } else refresh(); if (S.in && S.sheet && sh.id !== S.sheet) setTimeout(readSheet, 1500);
});
const back = () => { if (document.hidden) return; news(); readSheet(); if (sheet?.s === 'setup') drawSheet(); if (sheet?.s === 'update') watch(); };
addEventListener('focus', back); setTimeout(news, 3000);
document.addEventListener('visibilitychange', () => { back(); if (!document.hidden && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !sheet) render(); });
render();
