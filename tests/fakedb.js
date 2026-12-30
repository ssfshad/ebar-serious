// Stands in for Firebase in the screen tests: one phone, example friends, kept in sessionStorage.
(() => {
  let out, D = JSON.parse(sessionStorage.getItem('fake') || 'null');
  const ok = () => { sessionStorage.setItem('fake', JSON.stringify(D)); return Promise.resolve(); };
  const show = () => { const { v, in: _, seenNotice, seenChat, prefs, ...x } = structuredClone(D); for (const k of ['tasks', 'logs', 'starts', 'notices', 'words', 'quizzes']) { if (k === 'words') x.gone = x[k].filter(i => i.x); x[k] = x[k].filter(i => !i.x); } out({ ...x, code: 'abcd2345' }); };
  let n = 0;
  window.DB = {
    start(cb) { out = cb; setTimeout(() => { if (D) { out({ in: true, ready: true, me: 'me' }); show(); } else out({ in: false, ready: true }); }, 30); },
    newId: () => 'x' + Date.now() + n++, room: p => p === 'group' ? p : ['me', p].sort().join('_'), idToken: async () => 'T',
    async login(name, pass, code) { if (pass === 'wrong!') throw { code: 'auth/invalid-credential' }; D = seed(); D.people.find(p => p.id === 'me').name = name; await ok(); out({ in: true, ready: true, me: 'me' }); show(); return code === 'new' ? { made: 'abcd2345' } : {}; },
    async useReset(c, p) { if (!/^[0-9a-f]{32}\./.test(c)) throw { code: 'bad-reset' }; return DB.login('শিহান', p); },
    put(c, id, d) { D[c] = [...D[c].filter(x => x.id !== id), { ...d, id }]; setTimeout(show, 20); return ok(); },
    del(c, d) { return DB.put(c, d.id, { ...d, x: true }); },
    say(room, id, d) { D.chats.push({ ...d, id, room }); setTimeout(show, 20); return ok(); },
    unsay(room, d) { D.chats = D.chats.filter(c => c.id !== d.id); setTimeout(show, 20); return ok(); },
    cards(c) { D.cards = { ...D.cards, ...c }; setTimeout(show, 20); return ok(); }, colour(n) { D.people.find(p => p.id === 'me').color = n; setTimeout(show, 20); return ok(); },
    group(g) { if ('sheet' in g) { D.sheet = g.sheet; setTimeout(show, 20); return ok(); } D.goal = { name: g.goal, end: g.end }; D.weekly = { on: g.weekOn, h: g.weekH }; D.drive = g.drive; setTimeout(show, 20); return ok(); },
    async device(t, p) { window.DEV = [t, p]; }, async makeReset() { return { code: 'c'.repeat(32) + '.' + 'r'.repeat(28), notice: 'n' }; }, async logout() { sessionStorage.clear(); location.reload(); },
    incoming(c, d) { D[c].push(d); show(); }
  };
})();
