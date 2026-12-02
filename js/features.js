// PrepExam v1.2 additions: Boy/Girl voice picker for every "Test" button, and the floating mini timer.
(function () {
  // ---------- small toast ----------
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2600);
  }

  // ---------- Boy / Girl voice picker ----------
  const tn = () => { const b = (nextBlock() || {}).r || S.routine[0]; return b ? { name: b.l || sn(b.s), sub: b.s } : { name: sn(S.timer.sub), sub: S.timer.sub }; };
  let vpKind = null, vpSel = '';
  function webSpeak(g, text) { // fallback when the page is opened outside the extension
    try {
      const sy = window.speechSynthesis; if (!sy) return; sy.cancel();
      const u = new SpeechSynthesisUtterance(text), F = /female|zira|hazel|susan|samantha|victoria|karen|google us english/i, M = /\bmale\b|david|mark|george|james|daniel|alex|fred/i;
      const v = sy.getVoices().filter((x) => /^en/i.test(x.lang)).find((x) => (g === 'girl' ? F.test(x.name) : M.test(x.name) && !F.test(x.name)));
      if (v) { u.voice = v; u.pitch = 1; } else u.pitch = g === 'girl' ? 1.3 : 0.7;
      u.rate = 1 + (S.speed || 0) * 0.1; sy.speak(u);
    } catch (e) {}
  }
  function preview(g) {
    if (window.deskReal) { try { desk.runtime.sendMessage({ type: 'test', kind: 'voice', voice: g }); } catch (e) {} }
    else webSpeak(g, g === 'boy' ? "Hi, I'm the boy voice. Time to study!" : "Hi, I'm the girl voice. Time to study!");
  }
  function vpPaint() {
    const d = document.getElementById('voiceDlg'); if (!d) return;
    d.querySelectorAll('.vopt').forEach((b) => b.classList.toggle('on', b.dataset.v === vpSel));
    const s = d.querySelector('.vset'); if (s) s.disabled = !vpSel;
    const n = d.querySelector('.vnow'); if (n) n.textContent = vpSel ? 'Selected: ' + (vpSel === 'boy' ? 'Boy' : 'Girl') + ' voice' : 'Tap a voice to hear it';
  }
  function vpClose() { const d = document.getElementById('voiceDlg'); if (d) d.remove(); vpKind = null; }
  function vpOpen(kind) {
    vpClose(); vpKind = kind || 'water'; vpSel = S.voice || '';
    const d = document.createElement('div'); d.id = 'voiceDlg'; d.className = 'modal top';
    d.innerHTML = `<div class="mcard vcard"><h2>Choose a voice</h2><div class="mu">Tap Boy or Girl to hear it, then press Set.</div>
<div class="vopts"><button class="vopt" data-v="boy" data-oc="vpPick('boy')"><span class="ve">👦</span><b>Boy</b></button><button class="vopt" data-v="girl" data-oc="vpPick('girl')"><span class="ve">👧</span><b>Girl</b></button></div>
<div class="mu vnow" style="margin-bottom:14px"></div><div class="vbtns"><button class="ghost" data-oc="vpCancel()">Cancel</button><button class="p vset" data-oc="vpSet()">Set</button></div></div>`;
    d.addEventListener('mousedown', (e) => { if (e.target === d) vpClose(); });
    document.body.appendChild(d); vpPaint();
  }
  H.vpPick = (g) => { vpSel = g; vpPaint(); preview(g); };
  H.vpCancel = vpClose;
  H.vpSet = () => {
    if (!vpSel) return;
    const g = vpSel, k = vpKind; S.voice = g; save(); vpClose();
    toast('Voice set to ' + (g === 'boy' ? 'Boy' : 'Girl'));
    if (window.deskReal) { try { desk.runtime.sendMessage({ type: 'test', kind: k === 'study' ? undefined : k, voice: g, name: tn().name, sub: tn().sub }); } catch (e) {} }
    else webSpeak(g, k === 'water' ? 'Time to drink water' : k === 'clock' ? "It's " + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Time to study ' + tn().name);
  };
  H.testNative = (k) => vpOpen(k);   // bell "Test voice", water Test, Say-the-time Test
  H.testRem = () => vpOpen('study'); // study reminder Test
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') vpClose(); });

  // ---------- floating mini timer ----------
  let miniHidden = false, pip = null, pipEl = null;
  const C = 2 * Math.PI * 18;
  const build = (el) => {
    el.innerHTML = `<svg class="mt-ring" viewBox="0 0 44 44"><circle class="mt-rb" cx="22" cy="22" r="18"/><circle class="mt-rf" cx="22" cy="22" r="18" stroke-dasharray="${C.toFixed(1)}"/></svg>
<div class="mt-tx" data-mact="open" title="Open the timer"><b class="mt-time">00:00</b><span class="mt-sub"></span></div>
<div class="mt-ctl"><button data-mact="toggle" class="mt-t" title="Pause"></button><button data-mact="pop" class="mt-p" title="Pop out above other tabs and apps">⧉</button><button data-mact="close" class="mt-x" title="Hide (timer keeps running)">✕</button></div>`;
  };
  const el0 = document.createElement('div'); el0.id = 'miniTimer'; el0.className = 'mini'; build(el0); document.body.appendChild(el0);
  const active = () => { const T = S.timer; return !!T.run || (T.left > 0 && T.left < T.total); };
  function fill(el) {
    const T = S.timer, left = T.run ? Math.max(0, Math.ceil((T.end - Date.now()) / 1000)) : T.left;
    const set = (q, v) => { const n = el.querySelector(q); if (n && n.textContent !== v) n.textContent = v; };
    set('.mt-time', fmt(left)); set('.mt-sub', sn(T.sub) + (T.run ? ' · focusing' : ' · paused'));
    const rf = el.querySelector('.mt-rf'); if (rf) rf.style.strokeDashoffset = (C * (1 - (T.total ? left / T.total : 0))).toFixed(1);
    set('.mt-t', T.run ? '⏸' : '▶'); const t = el.querySelector('.mt-t'); if (t) t.title = T.run ? 'Pause' : 'Play';
    el.classList.toggle('paused', !T.run);
  }
  function miniUpdate() {
    const on = active();
    el0.classList.toggle('on', on && cur !== 'timer' && !miniHidden && !pip);
    fill(el0); if (on && pipEl) fill(pipEl);
    if (on) {}
    else if (pip) { try { pip.close(); } catch (e) {} }
  }
  let act = function (a) {
    if (a === 'toggle') { H.startT(); }
    else if (a === 'close') { miniHidden = true; }
    else if (a === 'open') { H.go('timer'); try { window.focus(); } catch (e) {} }
    else if (a === 'pop') { H.popOut(); }
    miniUpdate();
  };
  el0.addEventListener('click', (e) => { const b = e.target.closest('[data-mact]'); if (b) act(b.dataset.mact); });
  H.popOut = async function () {
    if (pip) { try { pip.focus(); } catch (e) {} return; }
    if (!window.documentPictureInPicture) { toast('Pop-out needs a newer Chrome'); return; }
    if (!active()) { toast('Start the timer first, then pop it out'); return; }
    try {
      const w = await documentPictureInPicture.requestWindow({ width: 320, height: 110 });
      pip = w;
      document.querySelectorAll('link[rel=stylesheet]').forEach((l) => { const n = w.document.createElement('link'); n.rel = 'stylesheet'; n.href = l.href; w.document.head.appendChild(n); });
      w.document.documentElement.dataset.theme = S.theme || 'dark';
      w.document.body.style.margin = '0';
      const el = w.document.createElement('div'); el.className = 'mini pipmini on'; build(el); w.document.body.appendChild(el); pipEl = el;
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-mact]'); if (b && b.dataset.mact !== 'pop') act(b.dataset.mact === 'close' ? 'closepip' : b.dataset.mact); });
      w.setInterval(miniUpdate, 500);
      w.addEventListener('pagehide', () => { pip = null; pipEl = null; miniUpdate(); });
      miniUpdate();
    } catch (e) { pip = null; pipEl = null; toast('Could not open the pop-out window'); }
  };
  const _act = act; // closing the pop-out window itself is what the ✕ means there
  act = function (a) { if (a === 'closepip') { try { pip.close(); } catch (e) {} return; } return _act(a); };

  const _render = render;
  render = function () { _render.apply(this, arguments); if (cur === 'timer') miniHidden = false; miniUpdate(); };
  setInterval(miniUpdate, 500);
  miniUpdate();

  // Enter in the "type your own subject" box starts the timer
  document.addEventListener('keydown', (e) => { if (e.target && e.target.id === 'cs' && e.key === 'Enter') { e.preventDefault(); H.startT(); } });

  // Enter in any text field presses that form's Add / Save / Next button
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || !t || t.tagName !== 'INPUT') return;
    if (/^(checkbox|radio|search|button|file|range|submit)$/.test(t.type) || /^(bladd|cs|sq)$/.test(t.id)) return;
    let btn = null;
    if (t.closest('#wiz')) btn = document.querySelector('#wiz .wf button.p');
    else if (!t.closest('.modal')) {
      if (/^(pn|en|ed|et|eg)$/.test(t.id)) btn = document.querySelector('[data-oc="sS()"]');
      else { const row = t.closest('.row'); if (row) btn = row.querySelector('button.p[data-oc]') || [...row.querySelectorAll('button[data-oc]')].find((b) => /^add/.test(b.dataset.oc)); }
    }
    if (btn) { e.preventDefault(); btn.click(); }
  });
})();
