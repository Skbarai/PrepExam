// Top bar, drawer menu, back/forward, notification panel, small handlers.
const LOGO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/></svg>';
let PAUSED = false;

// ---------- handlers ----------
H.setWater = (k, v) => { if ((k === 'from' || k === 'until') && !v) return; S.water[k] = v; save(); topSync(); };
H.setClock = (k, v) => { if ((k === 'qs' || k === 'qe') && !v) return; S.clock[k] = v; save(); };
H.setSpeed = (v) => { S.speed = v; save(); };
H.setExamDate = (v) => { if (!v) return; S.date = v; save(); render(); };
H.testNative = (k) => {
  try { desk.runtime.sendMessage({ type: 'test', kind: k }); } catch (e) {}
  const e = document.getElementById('snd'); if (e) e.textContent = 'Playing…';
  setTimeout(refreshAlertText, 2500);
};
H.bellPause = (on) => { PAUSED = !on; try { desk.storage.local.set({ paused: PAUSED }); } catch (e) {} bellRender(); topSync(); };
H.bellSettings = () => { bellClose(); go('sett'); };

function refreshAlertText() {
  try {
    desk.storage.local.get('sndLog', (r) => {
      const t = (r && r.sndLog) || 'none yet';
      ['snd', 'bAlert'].forEach((id) => { const e = document.getElementById(id); if (e) e.textContent = t; });
    });
  } catch (e) {}
}

// ---------- notification panel ----------
function bellRender() {
  const p = document.getElementById('bellPanel'); if (!p) return;
  const wi = waterInfo(), nb = nextBlock(), dl = daysLeft();
  const row = (icon, title, text) => `<div class="pi"><div class="pic">${ic(icon)}</div><div><b>${title}</b><div class="mu">${text}</div></div></div>`;
  p.innerHTML = `<div class="ph"><b>Reminders</b><label class="sw"><input type="checkbox" ${PAUSED ? '' : 'checked'} data-ch="bellPause(this.checked)"><span>${PAUSED ? 'Paused' : 'On'}</span></label></div>
${row('drop', 'Water', wi ? `${wi.label} · in ${fmtIn(wi.inMin)}` : (S.water.on ? 'Nothing more today' : 'Off'))}
${row('rout', 'Next study block', nb ? `${nb.label} · ${esc(nb.r.l || sn(nb.r.s))} · in ${fmtIn(nb.inMin)}` : 'None left today')}
${row('cal', 'Exam', dl > 0 ? dl + ' days left' : (dl === 0 ? 'Today' : 'Date passed'))}
<div class="pl mu">Last alert: <span id="bAlert">…</span></div>
<div class="row" style="margin:10px 0 0"><button data-oc="testNative('water')">Test voice</button><button data-oc="bellSettings()">Settings</button></div>`;
  refreshAlertText();
}
function bellOpen() { const p = document.getElementById('bellPanel'); bellRender(); p.hidden = false; }
function bellClose() { const p = document.getElementById('bellPanel'); if (p) p.hidden = true; }

// ---------- top bar ----------
function initials(n) { const s = String(n || '').trim().split(/\s+/).filter(Boolean); return s.length ? (s.length > 1 ? s[0][0] + s[1][0] : s[0].slice(0, 2)).toUpperCase() : '?'; }
function topSync() {
  const tn = document.getElementById('tnav');
  if (tn) tn.innerHTML = [['today', 'Home'], ['timer', 'Timer'], ['syl', 'Syllabus'], ['rout', 'Routine'], ['block', 'Block sites']].map((t) => `<button class="${t[0] === cur ? 'on' : ''}" title="${t[1]}" aria-label="${t[1]}" data-t="${t[0]}">${ic(t[0])}<span class="nl">${t[1]}</span></button>`).join('');
  const nm = (S.profile.name || '').trim();
  const un = document.getElementById('uName'), av = document.getElementById('avInit');
  if (un) un.textContent = nm || 'You';
  if (av) av.textContent = initials(nm);
  cdTick();
}
(function () {
  const _r = render;
  render = function () { _r.apply(this, arguments); topSync(); };
  const tn = document.getElementById('tnav');
  if (tn) tn.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.t); });
  const chip = document.querySelector('.uchip'); if (chip) chip.addEventListener('click', () => go('sett'));
  const bell = document.getElementById('bellBtn');
  if (bell) bell.addEventListener('click', (e) => { e.stopPropagation(); const p = document.getElementById('bellPanel'); p.hidden ? bellOpen() : bellClose(); });
  document.addEventListener('click', (e) => { const p = document.getElementById('bellPanel'); if (p && !p.hidden && !p.contains(e.target) && !e.target.closest('#bellBtn')) bellClose(); });
  try {
    desk.storage.local.get('paused', (r) => { PAUSED = !!(r && r.paused); topSync(); });
    desk.storage.onChanged.addListener((c) => {
      if (c.paused) { PAUSED = !!c.paused.newValue; topSync(); }
      if (c.sndLog) refreshAlertText();
    });
  } catch (e) {}
  setInterval(topSync, 20000);
  topSync();
})();

// ---------- drawer, home link, ripple ----------
(function () {
  const side = document.getElementById('side'), scrim = document.getElementById('scrim'), burger = document.getElementById('burger'), main = document.getElementById('main');
  const setOpen = (o) => { side.classList.toggle('open', o); scrim.classList.toggle('on', o); burger.classList.toggle('x', o); burger.setAttribute('aria-expanded', String(o)); };
  burger.addEventListener('click', () => setOpen(!side.classList.contains('open')));
  scrim.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { setOpen(false); bellClose(); } });
  document.getElementById('nav').addEventListener('click', (e) => { if (e.target.closest('button')) setOpen(false); });
  document.querySelectorAll('.brandlink').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); setOpen(false); go('today'); scrollTo({ top: 0, behavior: 'smooth' }); }));
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
    s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.appendChild(s); setTimeout(() => s.remove(), 750);
  });
  setTimeout(() => main.classList.remove('enter'), 1300);
})();

// ---------- back / forward: the browser's own session history ----------
// Every page change is saved as a real history entry (#today, #timer:abc ...), so Chrome's built-in
// Back/Forward (Alt+←, Alt+→, mouse side buttons, long-press menu) work, and a reload returns to the same page.
(function () {
  const _go = go, nav = window.navigation;
  const hashOf = (t, s) => '#' + t + (s ? ':' + s : '');
  const fromHash = () => { const m = location.hash.match(/^#(\w+)(?::(\w+))?$/); return m && V[m[1]] ? { t: m[1], s: m[2] || null } : null; };
  const bBtn = document.getElementById('navBack'), fBtn = document.getElementById('navFwd');
  const sync = () => {
    if (bBtn) bBtn.disabled = nav ? !nav.canGoBack : false;
    if (fBtn) fBtn.disabled = nav ? !nav.canGoForward : false;
  };
  let popping = false;
  go = function (t, s) {
    if (!popping) {
      const st = history.state || {};
      if (!(st.t === t && (s == null || st.s === s))) history.pushState({ t, s: s == null ? null : s }, '', hashOf(t, s));
    }
    _go.apply(this, arguments); sync();
  };
  H.go = go;
  window.addEventListener('popstate', (e) => {
    const st = (e.state && V[e.state.t] && e.state) || fromHash(); if (!st) return;
    popping = true; try { _go(st.t, st.s || undefined); } finally { popping = false; }
    scrollTo({ top: 0 }); sync();
  });
  if (bBtn) bBtn.addEventListener('click', () => history.back());
  if (fBtn) fBtn.addEventListener('click', () => history.forward());
  if (nav && nav.addEventListener) nav.addEventListener('currententrychange', sync);
  // restore the page we were on (reload, or a link like app.html#timer:abc)
  const start = fromHash() || { t: cur, s: null };
  history.replaceState({ t: start.t, s: start.s }, '', hashOf(start.t, start.s));
  if (start.t !== cur || start.s) { popping = true; try { _go(start.t, start.s || undefined); } finally { popping = false; } }
  sync();
})();
