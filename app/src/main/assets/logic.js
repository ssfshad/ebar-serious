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
  const xp = (S, p) => sum(S.tasks.map(t => { const x = taskXP(S, p, t); return x.base + x.early + x.fast; })) + extraXP(S, p) + sum(runs(S, p).out.map(n => Math.floor(n / 7) * 30));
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
  return { ds, pd, add, diff, bn, num, sum, logsOf, doneLog, isDone, minsOn, isGoing, taskXP, extraXP, streak, xp, level, pct, weekStart, weekMin, late, rank, gap };
})();
if (typeof module !== 'undefined') module.exports = L;
