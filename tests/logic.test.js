const L=require('../app/src/main/assets/logic.js'),a=require('assert');global.L=L;
const S=()=>({people:[{id:'a'},{id:'b'}],starts:[],logs:[],tasks:[{id:'1',h:2,due:'2027-01-05'},{id:'2',h:.5,due:null}]});
let n=0;const lg=(p,task,min,date,x={})=>({id:++n,p,task,min,date,key:'',done:false,...x});
let s=S();s.logs=[lg('a','1',60,'2027-01-01'),lg('a','1',30,'2027-01-02',{done:true,key:'k'})];
a.deepEqual(L.taskXP(s,'a',s.tasks[0]),{base:20,early:4,fast:4});a.equal(L.xp(s,'a'),28);a.equal(L.pct(s,'a'),50);
s.logs[1].key='';a.equal(L.taskXP(s,'a',s.tasks[0]).fast,0,'no key points, no speed bonus');
s.logs[1].key='k';s.logs[1].min=60;a.equal(L.taskXP(s,'a',s.tasks[0]).fast,0,'exactly on estimate');
s.logs[1].date='2027-01-05';a.equal(L.taskXP(s,'a',s.tasks[0]).early,4);s.logs[1].date='2027-01-06';a.equal(L.taskXP(s,'a',s.tasks[0]).early,0);
s.logs.push(lg('a','2',30,'2027-01-06',{done:true}));a.equal(L.taskXP(s,'a',s.tasks[1]).base,10,'minimum');a.equal(L.taskXP(s,'a',s.tasks[1]).early,0);
let g=L.gap(s,'b');a.equal(g.p.id,'a');a.equal(g.h,2.5);a.equal(L.gap(s,'a'),null);
s=S();s.logs=[lg('a',null,29,'2027-01-01')];a.equal(L.xp(s,'a'),0);s.logs.push(lg('a',null,31,'2027-01-01'));a.equal(L.xp(s,'a'),10);s.logs.push(lg('a',null,600,'2027-01-01'));a.equal(L.xp(s,'a'),20,'daily cap');
s=S();for(let i=0;i<14;i++)s.logs.push(lg('a','1',10,L.add('2026-12-25',i)));a.equal(L.xp(s,'a'),60);a.equal(L.streak(s,'a','2027-01-08'),14);a.equal(L.streak(s,'a','2027-01-09'),0);
a.equal(L.weekStart('2026-12-30'),'2026-12-26');a.equal(L.weekStart('2026-12-26'),'2026-12-26');a.equal(L.weekStart('2027-01-01'),'2026-12-26');
a.equal(L.num('১.৫'),1.5);a.equal(L.num('2'),2);a(isNaN(L.num('abc')));a(isNaN(L.num('')));a.equal(L.level(0),1);a.equal(L.level(100),2);
eval(require('fs').readFileSync(__dirname+'/seed.js','utf8')+';globalThis.seed=seed');const T=L.ds(new Date());
const d=seed();for(const p of L.rank(d))console.log(p.name,L.pct(d,p.id)+'%',L.xp(d,p.id)+'xp','lv'+L.level(L.xp(d,p.id)),L.weekMin(d,p.id,T)+'m','late',L.late(d,p.id,T).length,'streak',L.streak(d,p.id,T));
const q=L.gap(d,'me');console.log('gap',q.p.name,q.tasks.length,q.h);console.log('ALL OK');
// ---- vocabulary
{
  const day0 = '2027-01-01', at = (n, h = 9) => { const d = L.pd(L.add(day0, n)); d.setHours(h); return +d; }, W = [], add = (w, x) => W.push({ id: 'w' + W.length, p: 'a', w, m: 'meaning of ' + w, s: '', a: '', e: '', at: at(0), ...x });
  a.deepEqual(L.words(' alleviate, lessen ;ease,, '), ['alleviate', 'lessen', 'ease']);
  add('mitigate', { m: 'to make something less serious', s: 'alleviate, lessen' }); add('lessen', { m: 'to become smaller', a: 'increase' }); add('Well-known', { m: 'famous' }); add('scarce', { m: 'hard to find', a: 'abundant' }); add('to-do', { m: 'to have work left' });
  a(L.check(W, W[0], 's', ' LESSEN. ')); a(!L.check(W, W[0], 's', 'lesson')); a(!L.check(W, W[0], 's', '')); a(L.check(W, W[1], 's', 'mitigate'), 'saved the other way round'); a(!L.check(W, W[0], 'a', 'increase'));
  a.equal(L.same(W, 'well known').id, 'w2'); a.equal(L.same(W, 'well known', 'w2'), undefined);
  a.deepEqual(L.quiz(W, [], day0), [], 'words of today wait until tomorrow');
  for (const q of L.quiz(W, [], L.add(day0, 1))) if (q.o) { a.equal(new Set(q.o).size, q.o.length); a(q.o.includes(q.ok)); if (q.id === 'w0') a(!q.o.includes('to become smaller'), 'a synonym is no wrong choice'); }
  // 60 days, 10 new words a day: wrong words come back much sooner, right ones seldom the day after
  const V = [], past = []; let back = 0; const gaps = { 0: [], 1: [] }; const seen = {};
  for (let n = 0; n < 60; n++) {
    for (let i = 0; i < 10; i++) V.push({ id: `v${n}_${i}`, p: 'ab'[i % 2], w: `word${n}x${i}`, m: `${i % 3 ? 'to ' : ''}m${n}x${i}`, s: i % 2 ? `syn${n}x${i}` : '', a: '', at: at(n) });
    const d = L.add(day0, n), q = L.quiz(V, past, d); if (!n) { a.equal(q.length, 0); continue; }
    a.equal(q.length, 10); a.equal(new Set(q.map(x => x.id)).size, 10); a.deepEqual(q, L.quiz([...V].reverse(), [...past].reverse(), d), 'same for everyone');
    for (const x of q) { if (seen[x.id]) { back++; gaps[seen[x.id][2]].push(n - seen[x.id][0]); const w = V.find(v => v.id === x.id); if (w.s) a.notEqual(x.k, seen[x.id][1], 'same kind again'); } seen[x.id] = [n, x.k, L.quiz && x.id.charCodeAt(x.id.length - 1) % 4 ? 1 : 0]; }
    past.push({ p: 'a', date: d, q: q.map(x => `${x.id}:${x.k}:${seen[x.id][2]}`) });
  }
  const mean = l => L.sum(l) / l.length; a(mean(gaps[0]) * 2 < mean(gaps[1]), 'wrong ones first'); a(gaps[1].filter(g => g === 1).length < 10, 'right yesterday');
  a(back > 100, 'old words come back: ' + back);
  // few words: repeats are unavoidable, but the longest unseen come first
  const F = V.slice(0, 15), h = []; let two; for (let n = 1; n < 6; n++) { const d = L.add(day0, n), q = L.quiz(F, h, d).map(x => x.id); a.equal(q.length, 10); if (n === 2) a(F.filter(w => !two.includes(w.id)).every(w => q.includes(w.id)), 'unasked first'); two = q; h.push({ date: d, q: q.map(i => i + ':m:1') }); }
  let c = null; const wait = []; for (let i = 0; i < 7; i++) { c = L.next(c, true, day0); wait.push(L.diff(day0, c[1])); } a.deepEqual(wait, [3, 7, 14, 30, 60, 60, 60]); a.deepEqual(L.next([4, day0], false, day0), [0, L.add(day0, 1)]);
  a.deepEqual(L.due(W, { w0: [0, L.add(day0, 1)], w1: [2, day0] }, day0).map(w => w.id), ['w1', 'w2', 'w3', 'w4']);
  a.deepEqual(L.colours([{ id: 'a' }, { id: 'b', color: 0 }, { id: 'c' }, { id: 'd' }], 10), { a: 1, b: 0, c: 2, d: 3 });
  const s2 = { ...S(), words: W, quizzes: [{ p: 'b', date: day0, n: 10, right: 7, q: [] }] }; a.equal(L.xp(s2, 'b'), 7); a.deepEqual(L.scores(s2, day0).map(x => [x.p.id, x.sum, x.n]), [['b', 7, 0], ['a', 0, 5]]); a.deepEqual(L.scores({ ...s2, words: [] }, day0).map(x => x.p.id), ['b']);
  console.log('vocabulary OK, words that came back:', back, 'after days: wrong', mean(gaps[0]).toFixed(1), 'right', mean(gaps[1]).toFixed(1));
}
// ---- Google Sheet
{
  const H = 'Word,Meaning,Synonym,Antonym,Example 1,Example 2,Level,Name\n', st = { me: 'a', people: [{ id: 'a', name: 'শিহান' }, { id: 'b', name: 'Rafi' }], words: [{ id: 'x1', p: 'b', w: 'Lucid', m: 'clear', s: '', a: '', e: '', at: 1 }] }, go = (t, s = st, g) => L.sheet(H + t, s, g);
  a.deepEqual(L.csv('\ufeffa,"b, ""c""",\r\n"two\nlines", d ,e'), [['a', 'b, "c"', ''], ['two\nlines', 'd', 'e']]);
  const p = go('essential,completely necessary,"necessary; vital",optional,Water is essential.,"Yes, it is.",Level 1, rafi \nlucid,clear,,,,,,\n,,,,,,2,Rafi\nreduce,to make less,,,,,৩,\n,no word,,,,,,\nbenefit,,,,,,,\nancient,পুরোনো,,,,,,\nESSENTIAL,again,,,,,,\navoid,to stay away,,,,,7,\nobtain,to get,,,,,,Karim\n' + 'x'.repeat(41) + ',long,,,,,,');
  a.deepEqual(p.add.map(({ w, m, s, a, e, l, p }) => [w, m, s, a, e, l, p]), [['essential', 'completely necessary', 'necessary, vital', 'optional', 'Water is essential.\nYes, it is.', 1, 'b'], ['reduce', 'to make less', '', '', '', 3, 'a']]);
  a(p.add.every(w => /^s[0-9a-f]{16}$/.test(w.id) && /^[0-9a-f]{16}$/.test(w.h))); a.equal(p.same, 1); a.equal(p.rows, 10); a.deepEqual(p.bad.map(b => [b.row, b.why]), [[6, 'word'], [7, 'meaning'], [8, 'bangla'], [9, 'twice'], [10, 'level'], [11, 'name'], [12, 'long']]);
  const one = 'essential,completely necessary,,,,,1,Rafi', w = { ...go(one).add[0], at: 5 }, s2 = { ...st, me: 'b', words: [w] };
  a.equal(go(one, s2).same, 1); a.equal(go(one, { ...s2, words: [{ ...w, m: 'fixed in the app' }] }).same, 1, 'an edit in the app stays'); const e = go('Essential,fully necessary,,,,,,Rafi', s2).edit; a.equal(e.length, 1); a.equal(e[0][1].m, 'fully necessary'); a(!('l' in e[0][1]));
  a.equal(go(one, { ...st, words: [] }, [{ ...w, x: true }]).gone, 1, 'deleted stays deleted'); a.equal(go('essential,new meaning,,,,,1,Rafi', { ...st, words: [] }, [{ ...w, x: true }]).add.length, 1, 'unless its row changes');
  a.deepEqual(L.sheet('Name , MEANING, words\nRafi,clear,plain', st).add.map(x => [x.w, x.m, x.p]), [['plain', 'clear', 'b']], 'any order'); a.equal(L.sheet('foo,bar\n1,2', st).head, false); a.equal(L.sheet('', st).head, false); a.equal(go('').rows, 0);
  a.equal(L.sheetId('https://docs.google.com/spreadsheets/d/1AbC_-defGHIjklMNOpqrsTUV/edit?gid=12#gid=12'), '1AbC_-defGHIjklMNOpqrsTUV/12'); a.equal(L.sheetId('https://docs.google.com/spreadsheets/d/1AbC_-defGHIjklMNOpqrsTUV/edit?usp=sharing'), '1AbC_-defGHIjklMNOpqrsTUV'); for (const u of ['https://docs.google.com/document/d/1AbC_-defGHIjklMNOpqrsTUV/edit', 'https://docs.google.com/spreadsheets/d/e/2PACX-1/pubhtml', 'hello', '']) a.equal(L.sheetId(u), null);
  a.equal(go('w,m,,,,,,রাফি', { ...st, people: [{ id: 'a', name: 'রাফা' }, { id: 'b', name: 'রাফি' }] }).add[0].p, 'b', 'names that differ in one vowel sign');
  console.log('sheet OK');
}
{ // every version is described in the README before it can be released
  const fs = require('fs'), path = require('path'), at = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), v = at('app/build.gradle').match(/versionName '([^']+)'/)[1];
  a.ok(at('README.md').includes(`\n**v${v}**\n`), `README.md: add v${v} under "What's new"`); console.log('README OK');
}
