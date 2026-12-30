// Example friends and tasks for the demo. Dates follow today's date.
function seed() {
  const T = L.ds(new Date()), at = (n, h, m) => { const d = L.pd(L.add(T, -n)); d.setHours(h, m); return Math.min(+d, Date.now() - 6e4); };
  const names = [['r', 'রাফি'], ['n', 'নাদিয়া'], ['me', 'শিহান'], ['t', 'তানভীর'], ['i', 'ইমরান']];
  const D = 'https://drive.google.com/', W = 'https://www.ielts.org/', V = 'https://www.youtube.com/';
  const tasks = [
    ['IELTS পরীক্ষার ধরন', V, 2, -12], ['Vocabulary list 1', D, 1, -11], ['Reading Passage 1, 2', D, 3, -8], ['Speaking Part 1', V, 1, -4 + 4],
    ['Listening Section 1', W, 2, 0], ['Reading Passage 3', D, 1, 0], ['Listening Section 2', W, 2, 1], ['Reading practice test', D, 3, 2],
    ['Vocabulary list 2', D, 1, 3], ['Listening Section 3', W, 2, 4], ['Writing Task 1', D, 2, 5], ['Speaking Part 2', V, 1, 6]
  ].map(([name, link, h, due], i) => ({ id: 'T' + (i + 1), name, link, h, due: L.add(T, due), note: '', by: ['r', 'n', 'me'][i % 3], at: at(15, 9, i) }));
  tasks[10].note = 'আগে নমুনা উত্তরটা পড়ে নিও।';
  const logs = [], K = {
    T3: 'আগে প্রশ্ন, তারপর প্যাসেজ পড়লে সময় বাঁচে।', T7: 'ফর্ম পূরণে বানান ঠিক না হলে নম্বর নেই।', T8: '৪০-এ ২৯। True/False-এ বেশি ভুল।',
    T9: '৪০টা শব্দ, ৬টা এখনো ভুল হয়।', T10: 'Map প্রশ্নে আগে দিক চিহ্ন দেখে নিতে হয়।', T11: 'গ্রাফের বড় পরিবর্তনটা আগে লিখতে হয়, সব সংখ্যা লাগে না।'
  };
  const add = (p, rows) => rows.forEach(([n, t, min, done], i) => logs.push({ id: 'l' + p + i, p, task: t ? 'T' + t : null, min, date: L.add(T, -n), at: at(n, 20, i), key: K['T' + t] || '', stuck: '', done: !!done }));
  add('r', [[13, 1, 110, 1], [12, 2, 60, 1], [11, 3, 90], [10, 3, 80, 1], [9, 4, 60, 1], [8, 5, 60], [7, 5, 60, 1], [6, 6, 60, 1], [5, 7, 110, 1], [4, 8, 90], [3, 8, 85, 1], [2, 9, 60, 1], [1, 10, 100, 1], [0, 11, 90]]);
  add('n', [[13, 1, 120, 1], [12, 2, 50, 1], [10, 3, 180, 1], [8, 4, 60, 1], [7, 5, 120, 1], [6, 6, 60, 1], [4, 7, 120, 1], [3, 8, 170, 1], [1, 9, 60, 1], [0, 10, 65]]);
  add('me', [[13, 1, 120, 1], [11, 2, 60, 1], [9, 3, 180, 1], [6, 4, 60, 1], [5, 5, 120, 1], [3, 8, 180, 1], [1, 6, 60, 1]]);
  add('t', [[12, 1, 120, 1], [11, 2, 60, 1], [9, 3, 180, 1], [5, 4, 60, 1], [3, 5, 120, 1], [1, 7, 125, 1]]);
  add('i', [[13, 1, 120, 1], [11, 2, 60, 1], [6, 5, 120, 1], [4, 4, 60, 1]]);
  const words = [], quizzes = [], X = [['inevitable', 'certain to happen', 'unavoidable', 'avoidable'], ['ubiquitous', 'found everywhere', 'omnipresent, pervasive', 'rare'], ['meticulous', 'very careful about small details', 'thorough, painstaking', 'careless'], ['lucid', 'clear and easy to understand', 'clear', 'confusing'], ['mitigate', 'to make something less serious', 'alleviate, lessen', 'aggravate'], ['scarce', 'hard to find', 'rare', 'abundant, plentiful'], ['resilient', 'able to recover quickly', 'tough', 'fragile'], ['diminish', 'to become smaller', 'decrease', 'increase'], ['candid', 'honest and direct', 'frank', 'secretive'], ['obsolete', 'no longer used', 'outdated', 'current'], ['reluctant', 'not willing to do something', 'unwilling', 'eager'], ['enhance', 'to make something better', 'improve', 'worsen']];
  const N = { me: [5, 5, 3, 6, 5, 0, 7, 5, 5, 4, 5, 6, 5, 3], r: [5, 4, 5, 5, 0, 5, 6, 5, 3, 5, 5, 5, 4, 5] }; let wi = 0;
  for (let i = 0; i < 14; i++) for (const p of ['me', 'r']) for (let k = 0; k < N[p][i]; k++, wi++) { const x = X[wi % 12], c = Math.floor((125 - wi) / 12); words.push({ id: 'W' + wi, p, w: c ? x[0] + '-' + c : x[0], m: x[1] + (c ? ' ' + c : ''), s: x[2], a: wi % 3 ? x[3] : '', e: wi % 2 ? '' : 'An example with ' + x[0] + '.', at: at(13 - i, 10, k) }); }
  for (const [p, l] of [['r', [7, 9, 8, 8, 9]], ['me', [null, 6, 9, 8, 7]]]) l.forEach((r, n) => r === null || quizzes.push({ id: p + '_' + L.add(T, -n), p, date: L.add(T, -n), n: 10, right: r, at: at(n, 21, 0), q: [...Array(10).keys()].map(i => `W${n * 10 + i}:m:${i < r ? 1 : 0}`) }));
  const y = new Date().getFullYear(), june = `${y}-06-30`, end = june > L.add(T, 30) ? june : `${y + 1}-06-30`;
  return {
    v: 1, in: false, me: 'me', people: names.map(([id, name], c) => ({ id, name, c })),
    goal: { name: 'IELTS', end }, weekly: { on: false, h: 15 }, drive: D, tasks, logs, starts: [{ p: 'r', task: 'T11', at: at(0, 9, 0) }],
    notices: [
      { id: 'n4', p: 'r', at: at(0, 10, 5), text: '@শিহান Listening Section 2 কাল শেষ দিন। আটকে গেলে আমাকে জানাও।' },
      { id: 'n3', p: 'n', at: at(1, 21, 0), text: '@সবাই শুক্রবার রাত ৯টায় একসাথে Speaking অনুশীলন।' },
      { id: 'n2', p: 't', at: at(4, 18, 30), text: 'ড্রাইভে IELTS / Reading ফোল্ডারে নতুন ৩টা টেস্ট রেখেছি।' }],
    chats: [
      { id: 'c1', room: 'group', p: 'n', at: at(1, 21, 12), text: 'Section 3-এর ম্যাপ প্রশ্নটা কেউ পেরেছ?' },
      { id: 'c2', room: 'group', p: 'r', at: at(1, 21, 15), text: 'হ্যাঁ, আগে দরজাটা কোথায় সেটা দেখে নাও। বাকিটা সহজ।' },
      { id: 'c3', room: 'r', p: 'r', at: at(1, 21, 41), text: 'পড়তে বসো!', poke: true }],
    words, quizzes, cards: {}, seenNotice: 0, seenChat: { group: 0 }, prefs: { poke: 0, msg: 0, mention: 0, task: 0, notice: 0, due: 0, done: 1, log: 1 }
  };
}
