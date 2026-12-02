// First-run setup: 3 short pages. The X (top right) closes it; everything can be changed later in Settings.
let WIZ = null;
const wv = (id) => { const e = document.getElementById(id); return e ? e.value : ''; };
const wc = (id) => { const e = document.getElementById(id); return !!(e && e.checked); };

function wizOpen(step) { WIZ = { step: step || 1 }; wizRender(); }

function wizRender() {
  const w = document.getElementById('wiz'); if (!w) return;
  if (!WIZ) { w.hidden = true; w.innerHTML = ''; return; }
  const st = WIZ.step, last = st === 3;
  const dots = [1, 2, 3].map((n) => `<i class="${n <= st ? 'on' : ''}"></i>`).join('');
  let head = '', body = '';
  if (st === 1) {
    head = '<h2>Welcome to PrepExam</h2><div class="mu">Add your details to get started.</div>';
    body = `<label class="wl">Your name<input id="wn" value="${esc(S.profile.name)}" placeholder="Your name"></label>
<label class="wl">Exam name<input id="we" value="${esc(S.exam)}" placeholder="Exam name"></label>
<div class="row wr"><label class="wl">Exam date<input type="date" id="wd" value="${S.date}"></label><label class="wl">Time<input type="time" id="wt" value="${S.time}"></label><label class="wl">Daily goal (h)<input type="number" id="wg" min="1" max="16" value="${S.goal}"></label></div>`;
  } else if (st === 2) {
    const eo = [0.5, 1, 1.5, 2, 3, 4].map((v) => `<option value="${v}" ${+S.water.every === v ? 'selected' : ''}>${v === 1 ? '1 hour' : v + ' hours'}</option>`).join('');
    head = '<h2>Reminders</h2><div class="mu">Spoken alerts. They play while Chrome is running.</div>';
    body = `<label class="tg"><input type="checkbox" id="ww" ${S.water.on ? 'checked' : ''}> 💧 Remind me to drink water</label>
<div class="row wr"><label class="wl">Every<select id="wwe">${eo}</select></label><label class="wl">From<input type="time" id="wwf" value="${S.water.from}"></label><label class="wl">Until<input type="time" id="wwu" value="${S.water.until}"></label></div>
<label class="tg"><input type="checkbox" id="wcl" ${S.clock.on ? 'checked' : ''}> 🕒 Say the time every hour</label>
<label class="tg"><input type="checkbox" id="wr" ${S.rem.speak ? 'checked' : ''}> 📚 Speak at each study block</label>`;
  } else {
    const subs = S.subs.filter((x) => !x.x), tp = subs.reduce((a, s) => a + s.topics.length, 0);
    head = '<h2>Your syllabus</h2><div class="mu">Upload it. We’ll build the subjects and topics.</div>';
    body = `${tp ? `<div class="wok">✓ ${subs.length} subjects · ${tp} topics added</div>` : ''}
<div class="eact"><button class="p big" data-oc="impPick()">⬆ Upload file</button><button data-oc="impPaste()">Paste text</button></div>
<div class="mu" style="text-align:center">PDF, Word or text. You can edit it later in Syllabus.</div>`;
  }
  w.hidden = false;
  w.innerHTML = `<div class="wcard"><button class="x wx" aria-label="Close" title="Close" data-oc="wizCancel()">✕</button>
<div class="wlogo">${LOGO}</div><div class="dots">${dots}</div>${head}<div class="wbody">${body}</div>
<div class="wf">${st > 1 ? '<button data-oc="wizBack()">Back</button>' : '<span></span>'}<div class="row" style="margin:0"><button data-oc="wizSkip()">Skip</button><button class="p" data-oc="wizNext()">${last ? 'Finish' : 'Next'}</button></div></div></div>`;
}

function wizSave() {
  const st = WIZ.step;
  if (st === 1) {
    S.profile.name = wv('wn').trim(); S.exam = wv('we').trim();
    if (wv('wd')) S.date = wv('wd'); if (wv('wt')) S.time = wv('wt');
    S.goal = Math.max(1, Math.min(16, +wv('wg') || S.goal));
  } else if (st === 2) {
    S.water.on = wc('ww'); S.water.every = +wv('wwe') || 2;
    S.water.from = wv('wwf') || '08:00';
    const u = wv('wwu') || '22:00'; S.water.until = u > S.water.from ? u : '22:00';
    S.clock.on = wc('wcl'); S.rem.speak = wc('wr');
  }
  save();
}
function wizFinish(done) { S.setup = done ? 'done' : (S.setup || 'skipped'); WIZ = null; save(); wizRender(); render(); if (done) go('today'); }
H.wizOpen = wizOpen;
H.wizNext = () => { wizSave(); if (WIZ.step >= 3) wizFinish(true); else { WIZ.step++; wizRender(); } };
H.wizSkip = () => { if (WIZ.step >= 3) wizFinish(true); else { WIZ.step++; wizRender(); } };
H.wizBack = () => { if (WIZ.step > 1) { WIZ.step--; wizRender(); } };
H.wizCancel = () => wizFinish(false);

if (!S.setup) wizOpen(1);
