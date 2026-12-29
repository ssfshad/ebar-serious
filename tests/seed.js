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
    seenNotice: 0, seenChat: { group: 0 }, prefs: { poke: 0, msg: 0, mention: 0, task: 0, notice: 0, due: 0, done: 1, log: 1 }
  };
}
