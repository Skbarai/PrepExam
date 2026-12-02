// Exam motivation quotes. One is shown per hour (changes on the clock hour).
const QUOTES = [
  { t: 'The expert in anything was once a beginner.', a: 'Helen Hayes' },
  { t: 'Success is the sum of small efforts, repeated day in and day out.', a: 'Robert Collier' },
  { t: 'Don’t watch the clock; do what it does. Keep going.', a: 'Sam Levenson' },
  { t: 'You don’t have to be great to start, but you have to start to be great.', a: 'Zig Ziglar' },
  { t: 'Discipline is the bridge between goals and accomplishment.', a: 'Jim Rohn' },
  { t: 'Fall seven times, stand up eight.', a: 'Japanese proverb' },
  { t: 'Hard work beats talent when talent doesn’t work hard.', a: 'Tim Notke' },
  { t: 'Believe you can and you’re halfway there.', a: 'Theodore Roosevelt' },
  { t: 'Small daily improvements lead to stunning results.', a: '' },
  { t: 'Study now. Celebrate later.', a: '' },
  { t: 'One more topic today is one less worry on exam day.', a: '' },
  { t: 'Your future self is watching. Make them proud.', a: '' },
  { t: 'Progress, not perfection.', a: '' },
  { t: 'Tired? Rest, then continue. Never quit.', a: '' },
  { t: 'The exam is one day. The effort is every day.', a: '' },
  { t: 'Focus on the next 25 minutes. That’s all.', a: '' },
  { t: 'Every revision makes the answer easier to recall.', a: '' },
  { t: 'Be so prepared that luck has nothing to do.', a: '' }
];
function quoteIdx() {
  const d = new Date();
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 36e5) % QUOTES.length;
}
let _qi = -1;
function quoteCard() {
  _qi = quoteIdx();
  const q = QUOTES[_qi];
  return `<div class="c qt"><div class="qi">“</div><div class="qb"><div class="qtx" id="qtx">${esc(q.t)}</div><div class="qau" id="qau">${esc(q.a ? '— ' + q.a : '')}</div></div><div class="qtag">Quote of the hour</div></div>`;
}
function quoteTick() {
  const e = document.getElementById('qtx');
  if (!e) return;
  const i = quoteIdx();
  if (i === _qi) return;
  _qi = i;
  const q = QUOTES[i], a = document.getElementById('qau'), box = e.parentElement;
  box.classList.add('swap');
  setTimeout(() => { e.textContent = q.t; if (a) a.textContent = q.a ? '— ' + q.a : ''; box.classList.remove('swap'); }, 350);
}
