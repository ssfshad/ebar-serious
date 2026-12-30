// Rules only: no screen code here, so it can be tested alone.
const L = (() => {
  const pad = n => String(n).padStart(2, '0');
  const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
  const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const bn = x => String(x).replace(/[0-9]/g, c => '০১২৩৪৫৬৭৮৯'[c]);
  const num = s => { const t = String(s).trim().replace(/[০-৯]/g, c => '০১২৩৪৫৬৭৮৯'.indexOf(c)).replace(',', '.'); return /^\d*\.?\d+$/.test(t) ? +t : NaN; };
  const sum = a => a.reduce((x, y) => x + y, 0);

  const logsOf = (S, p) => S.logs.filter(l => l.p === p);
  const doneLog = (S, p, t) => S.logs.filter(l => l.p === p && l.task === t && l.done).sort((a, b) => a.date < b.date ? -1 : 1)[0];
  const isDone = (S, p, t) => !!doneLog(S, p, t);
  const minsOn = (S, p, t) => sum(S.logs.filter(l => l.p === p && l.task === t).map(l => l.min));
  const isGoing = (S, p, t) => !isDone(S, p, t) && (minsOn(S, p, t) > 0 || S.starts.some(s => s.p === p && s.task === t));

  function taskXP(S, p, task) {
    const d = doneLog(S, p, task.id);
    if (!d) return { base: 0, early: 0, fast: 0 };
    const base = Math.max(10, Math.round(task.h * 10)), bonus = Math.round(base * .2);
    const key = S.logs.some(l => l.p === p && l.task === task.id && (l.key || '').trim());
    return { base, early: task.due && d.date <= task.due ? bonus : 0, fast: key && minsOn(S, p, task.id) < task.h * 60 ? bonus : 0 };
  }
  function extraXP(S, p) {
    const day = {};
    logsOf(S, p).filter(l => !l.task).forEach(l => day[l.date] = (day[l.date] || 0) + l.min);
    return sum(Object.values(day).map(m => Math.min(20, Math.floor(m / 30) * 5)));
  }
  function runs(S, p) {
    const days = [...new Set(logsOf(S, p).map(l => l.date))].sort(), out = [];
    days.forEach((d, i) => { if (i && diff(days[i - 1], d) === 1) out[out.length - 1]++; else out.push(1); });
    return { out, last: days[days.length - 1] };
  }
  const streak = (S, p, today) => { const r = runs(S, p); return r.last && diff(r.last, today) <= 1 ? r.out[r.out.length - 1] : 0; };
  const xp = (S, p) => sum(S.tasks.map(t => { const x = taskXP(S, p, t); return x.base + x.early + x.fast; })) + extraXP(S, p) + sum(runs(S, p).out.map(n => Math.floor(n / 7) * 30)) + sum((S.quizzes || []).filter(q => q.p === p).map(q => q.right)); // 1 XP for each right answer in the daily challenge
  const level = x => Math.floor(x / 100) + 1;
  const pct = (S, p) => S.tasks.length ? Math.round(S.tasks.filter(t => isDone(S, p, t.id)).length / S.tasks.length * 100) : 0;
  const weekStart = today => add(today, -((pd(today).getDay() + 1) % 7)); // Saturday
  const weekMin = (S, p, today) => sum(logsOf(S, p).filter(l => l.date >= weekStart(today) && l.date <= today).map(l => l.min));
  const late = (S, p, today) => S.tasks.filter(t => t.due && t.due < today && !isDone(S, p, t.id));
  const rank = S => [...S.people].sort((a, b) => pct(S, b.id) - pct(S, a.id) || xp(S, b.id) - xp(S, a.id));
  // Who to catch: the best ranked other person who has finished something you haven't.
  function gap(S, me) {
    for (const p of rank(S)) {
      if (p.id === me) return null;
      const tasks = S.tasks.filter(t => isDone(S, p.id, t.id) && !isDone(S, me, t.id));
      if (tasks.length) return { p, tasks, h: sum(tasks.map(t => t.h)) };
    }
    return null;
  }

  // ---- Vocabulary
  const words = s => String(s || '').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
  const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[-\s]+/g, ' ').replace(/^[^\p{L}\p{N}\p{M}]+|[^\p{L}\p{N}\p{M}]+$/gu, '');
  const has = (list, w) => words(list).some(x => norm(x) === norm(w));
  const same = (W, w, not) => W.find(x => x.id !== not && norm(x.w) === norm(w));
  // Any saved synonym or antonym counts, also when it was saved the other way round.
  const answers = (W, w, k) => [...new Map([...words(w[k]), ...W.filter(x => x.id !== w.id && has(x[k], w.w)).map(x => x.w)].map(x => [norm(x), x])).values()];
  const check = (W, w, k, a) => !!norm(a) && answers(W, w, k).some(x => norm(x) === norm(a));
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const wday = w => ds(new Date(w.at));
  // The same questions for everyone on one day, from words saved before that day. Any word can come, but words somebody
  // got wrong last time come most, then new ones; words answered right come less, least of all the day after.
  function quiz(W, past, date) {
    const pool = W.filter(w => wday(w) < date), ord = (list, f) => list.map(x => [f(x), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), h = w => hash(date + w.id);
    if (pool.length < 4) return [];
    const last = {}; // word -> [last day it was asked, kind, did somebody get it wrong]
    past.filter(q => q.date < date).forEach(q => (q.q || []).forEach(x => { const [id, k, ok] = x.split(':'), l = last[id], bad = ok === '0'; if (!l || l[0] < q.date) last[id] = [q.date, k, bad]; else if (l[0] === q.date) l[2] ||= bad; }));
    const ago = w => diff(last[w.id][0], date), wrong = ord(pool.filter(w => last[w.id]?.[2]), h), fresh = ord(pool.filter(w => !last[w.id]), h);
    const right = ord(pool.filter(w => last[w.id] && !last[w.id][2]), w => h(w) - 1.5 * Math.min(ago(w), 14) / 14);
    const pick = [...new Set([...wrong.slice(0, 4), ...fresh.slice(0, 4), ...right.slice(0, 2), ...fresh, ...wrong, ...right])].slice(0, 10);
    return ord(pick, h).map(w => {
      let kinds = ['m', 's', 'a'].filter(k => k === 'm' || answers(pool, w, k).length); if (last[w.id] && kinds.length > 1) kinds = kinds.filter(k => k !== last[w.id][1]);
      const k = kinds[Math.floor(hash(w.id + date) * kinds.length)];
      if (k !== 'm') return { id: w.id, k };
      const verb = /^to /i.test(w.m), seen = new Set([norm(w.m)]), o = [w.m]; // wrong choices of the same sort, never a synonym's meaning
      for (const x of ord(pool, x => hash(date + w.id + x.id) + (/^to /i.test(x.m) === verb ? 0 : 1))) {
        if (o.length === 4) break; if (x.id === w.id || seen.has(norm(x.m)) || has(w.s, x.w) || has(x.s, w.w)) continue;
        seen.add(norm(x.m)); o.push(x.m);
      }
      return { id: w.id, k, o: ord(o, m => hash(w.id + date + m)), ok: w.m };
    });
  }
  // Flashcards: [step, day it comes back]. Known words wait longer each time, the others come back tomorrow.
  const WAIT = [1, 3, 7, 14, 30, 60];
  const next = (c, known, today) => { const b = known ? Math.min((c ? c[0] : 0) + 1, WAIT.length - 1) : 0; return [b, add(today, WAIT[b])]; };
  const due = (W, cards, today) => W.filter(w => !cards[w.id] || cards[w.id][1] <= today).sort((a, b) => (cards[a.id]?.[1] || '9').localeCompare(cards[b.id]?.[1] || '9') || a.at - b.at);
  // ---- The shared Google Sheet, read as CSV
  function csv(t) {
    const rows = [[]]; let f = '', q = false; t = String(t).replace(/^\ufeff/, '');
    const cell = () => { rows[rows.length - 1].push(f.trim()); f = ''; };
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += c; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ',') cell(); else if (c === '\n') { cell(); rows.push([]); } else if (c !== '\r') f += c;
    }
    cell(); return rows;
  }
  const hex = s => (Math.floor(hash(s) * 4294967296) >>> 0).toString(16).padStart(8, '0'), hash16 = s => hex(s) + hex(s + '#2');
  const COLS = { w: ['word'], m: ['meaning'], s: ['synonym'], a: ['antonym'], e: ['example 1', 'example', 'sentence'], e2: ['example 2'], l: ['level'], n: ['name', 'added by'] };
  // What a sync would do: add = new words, edit = [saved word, new version], same = already here, gone = deleted in the app, bad = rows it cannot use.
  // Each word gets its id from its spelling, so two people who sync at once make one word. h remembers the row as it was read:
  // a word changes only when its row changes, so an edit made inside the app is not undone by the next sync.
  function sheet(text, S, gone = []) {
    const rows = csv(text), top = rows[0].map(norm), at = {}, out = { add: [], edit: [], same: 0, gone: 0, bad: [], rows: 0 };
    for (const k in COLS) { at[k] = -1; for (const n of COLS[k]) if (at[k] < 0) at[k] = top.findIndex(t => t === n || t === n + 's'); for (const n of COLS[k]) if (at[k] < 0) at[k] = top.findIndex((t, i) => t.startsWith(n) && !Object.values(at).includes(i)); }
    if (at.w < 0 || at.m < 0) return { ...out, head: false }; out.head = true;
    const seen = new Set();
    rows.slice(1).forEach((r, i) => {
      const g = k => at[k] < 0 ? '' : r[at[k]] || '', w = g('w'), bad = why => out.bad.push({ row: i + 2, w, why });
      if (!['w', 'm', 's', 'a', 'e', 'e2'].some(g)) return; out.rows++;
      const x = { w, m: g('m'), s: words(g('s')).join(', '), a: words(g('a')).join(', '), e: [g('e'), g('e2')].filter(Boolean).join('\n') }, lv = g('l'), l = lv ? '123'.indexOf((lv.replace(/[১২৩]/g, d => '১২৩'.indexOf(d) + 1).match(/\d+/) || [''])[0] || 'x') + 1 : 0;
      if (!norm(w)) return bad('word'); if (!x.m) return bad('meaning'); if (/[\u0980-\u09ff]/.test(x.m)) return bad('bangla');
      if (x.w.length > 40 || x.m.length > 160 || x.s.length > 200 || x.a.length > 200 || x.e.length > 500) return bad('long'); if (lv && !l) return bad('level');
      const key = norm(w); if (seen.has(key)) return bad('twice'); seen.add(key);
      const id = 's' + hash16(key), h = hash16(JSON.stringify([x, l])), have = S.words.find(y => y.id === id) || same(S.words, w); if (l) x.l = l;
      if (have) { if (have.h && have.h !== h) out.edit.push([have, { ...x, h }]); else out.same++; return; }
      if (gone.some(y => y.id === id && y.h === h)) return out.gone++;
      const who = g('n') ? S.people.find(p => norm(p.name) === norm(g('n'))) : { id: S.me }; if (!who) return bad('name');
      out.add.push({ ...x, id, h, p: who.id });
    });
    return out;
  }
  const sheetId = u => { const m = String(u).match(/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{20,80})/), g = String(u).match(/[#&?]gid=(\d{1,12})/); return m ? m[1] + (g ? '/' + g[1] : '') : null; };
  function scores(S, from) {
    return S.people.map(p => ({ p, q: (S.quizzes || []).filter(q => q.p === p.id && q.date >= from), n: S.words.filter(w => w.p === p.id && wday(w) >= from).length }))
      .filter(x => S.words.some(w => w.p === x.p.id) || S.quizzes.some(q => q.p === x.p.id)).map(x => ({ ...x, sum: sum(x.q.map(q => q.right)) })).sort((a, b) => b.sum - a.sum || b.n - a.n);
  }
  // Everyone keeps the colour they chose. Anyone without one gets the next free colour.
  function colours(people, n) {
    const used = new Set(people.map(p => p.color).filter(c => c >= 0 && c < n)), out = {};
    people.forEach((p, i) => { if (p.color >= 0 && p.color < n) return out[p.id] = p.color; let c = i % n; if (used.has(c)) { const f = [...Array(n).keys()].find(x => !used.has(x)); if (f !== undefined) c = f; } used.add(c); out[p.id] = c; });
    return out;
  }
  return { csv, sheet, sheetId, words, norm, same, answers, check, quiz, wday, next, due, scores, colours, ds, pd, add, diff, bn, num, sum, logsOf, doneLog, isDone, minsOn, isGoing, taskXP, extraXP, streak, xp, level, pct, weekStart, weekMin, late, rank, gap };
})();
if (typeof module !== 'undefined') module.exports = L;
