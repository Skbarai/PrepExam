// PrepExam background worker: alarms + voice + notifications. Runs even when the app tab is closed.
const APP = () => chrome.runtime.getURL('app.html');
const KEYS = ['rtn', 'rem', 'water', 'clock', 'speed', 'paused', 'examDate', 'examTime', 'examName', 'doneToday', 'voice'];
const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const tmin = (s) => { const p = String(s || '').split(':'), h = +p[0], m = +p[1]; return isNaN(h) ? NaN : h * 60 + (isNaN(m) ? 0 : m); };
const fmtT = (t) => { const h = Math.floor(t / 60) % 24, m = t % 60; return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const store = () => chrome.storage.local.get(KEYS);

// ---------- badge ----------
async function badge() {
  const { examDate, examTime, examName } = await chrome.storage.local.get(['examDate', 'examTime', 'examName']);
  const ms = examDate ? new Date(examDate + 'T' + (examTime || '00:00') + ':00') - Date.now() : 0;
  let text = '';
  if (ms > 0) { const h = ms / 36e5; text = h >= 24 ? String(Math.ceil(h / 24)) : Math.max(1, Math.ceil(h)) + 'h'; }
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: '#7c3aed' });
  chrome.action.setTitle({ title: text ? `${text.endsWith('h') ? text + ' to' : text + ' days to'} ${examName || 'your exam'} — open PrepExam` : 'Open PrepExam' });
}

// ---------- when is the next reminder? ----------
function nextAt(t, lead) { const [h, m] = t.split(':').map(Number), d = new Date(); d.setHours(h, m - lead, 0, 0); if (d.getTime() <= Date.now() + 30000) d.setDate(d.getDate() + 1); return d.getTime(); }
function waterTimes(w) {
  let st = tmin(w.from), en = tmin(w.until);
  if (isNaN(st)) st = 480; if (isNaN(en) || en <= st) en = 1439;
  const step = Math.max(15, Math.round((+w.every || 1) * 60)), a = [];
  for (let t = st; t <= en; t += step) a.push(t);
  return a;
}
function nextWaterAt(w, from) {
  const arr = waterTimes(w), now = from.getHours() * 60 + from.getMinutes();
  let t = arr.find((x) => x > now); const d = new Date(from);
  if (t == null) { if (!arr.length) return null; d.setDate(d.getDate() + 1); t = arr[0]; }
  d.setHours(Math.floor(t / 60), t % 60, 0, 0); return d.getTime();
}
function inQuiet(c, mod) {
  if (!c.quiet) return false;
  let s = tmin(c.qs), e = tmin(c.qe); if (isNaN(s)) s = 1320; if (isNaN(e)) e = 420;
  if (s === e) return false; return s < e ? (mod >= s && mod < e) : (mod >= s || mod < e);
}
function nextClockAt(c, from) {
  const every = Math.max(1, +c.every || 60), d = new Date(from); d.setSeconds(0, 0);
  for (let i = 1; i <= 1440 * 2; i++) {
    d.setMinutes(d.getMinutes() + 1);
    const mod = d.getHours() * 60 + d.getMinutes();
    if (mod % every === 0 && !inQuiet(c, mod)) return d.getTime();
  }
  return null;
}

async function schedule() {
  const s = await store();
  for (const a of await chrome.alarms.getAll()) if (/^(r\||w$|c$)/.test(a.name)) await chrome.alarms.clear(a.name);
  if (s.paused) return;
  const rem = s.rem || {}, from = new Date(Date.now() + 30000);
  if (rem.on !== false) (s.rtn || []).forEach((r) => { if (r.t) chrome.alarms.create('r|' + r.id, { when: nextAt(r.t, rem.lead || 0) }); });
  if (s.water && s.water.on) { const t = nextWaterAt(s.water, from); if (t) chrome.alarms.create('w', { when: t }); }
  if (s.clock && s.clock.on) { const t = nextClockAt(s.clock, from); if (t) chrome.alarms.create('c', { when: t }); }
}
// ---------- website blocker ----------
// Two layers so every site is caught: declarativeNetRequest rules (network level) and a tab guard
// (covers already-open tabs, single-page-app navigation, service workers and back/forward cache).
const ALIAS = { 'youtube.com': ['youtu.be', 'youtube-nocookie.com'], 'linkedin.com': ['lnkd.in'], 'facebook.com': ['fb.com', 'fb.me'], 'twitter.com': ['x.com', 't.co'], 'x.com': ['twitter.com', 't.co'], 'instagram.com': ['instagr.am'] };
function expandSites(list) { const out = new Set(); (list || []).forEach((d) => { out.add(d); (ALIAS[d] || []).forEach((a) => out.add(a)); }); return [...out]; }
async function getSites() { const { blockList } = await chrome.storage.local.get('blockList'); return expandSites(blockList); }
function isBlockedUrl(url, sites) {
  try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) return false; const h = u.hostname.toLowerCase().replace(/\.$/, ''); return sites.some((d) => h === d || h.endsWith('.' + d)); } catch (e) { return false; }
}
function guardTab(tabId, url, sites) {
  if (!url || !isBlockedUrl(url, sites)) return;
  let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch (e) {}
  chrome.tabs.update(tabId, { url: chrome.runtime.getURL('blocked.html') + '?site=' + encodeURIComponent(host) }).catch(() => {});
}
async function sweepTabs() {
  try { const sites = await getSites(); if (!sites.length) return; const tabs = await chrome.tabs.query({}); tabs.forEach((t) => guardTab(t.id, t.url || t.pendingUrl, sites)); } catch (e) {}
}
async function applyBlock() {
  try {
    const sites = await getSites();
    const old = await chrome.declarativeNetRequest.getDynamicRules();
    const rule = (d, i) => ({ id: i + 1, priority: 1, action: { type: 'block' }, condition: { requestDomains: [d], resourceTypes: ['main_frame', 'sub_frame'] } });
    try {
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map((r) => r.id), addRules: sites.map(rule) });
    } catch (e) {
      // one bad entry must not disable the rest: clear, then add each site on its own
      await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map((r) => r.id) });
      for (let i = 0; i < sites.length; i++) { try { await chrome.declarativeNetRequest.updateDynamicRules({ addRules: [rule(sites[i], i)] }); } catch (e2) {} }
    }
    await sweepTabs();
  } catch (e) {}
}
chrome.tabs.onUpdated.addListener(async (id, ch, tab) => { if (!ch.url && ch.status !== 'loading') return; try { guardTab(id, ch.url || tab.url, await getSites()); } catch (e) {} });
chrome.tabs.onCreated.addListener(async (tab) => { try { guardTab(tab.id, tab.url || tab.pendingUrl, await getSites()); } catch (e) {} });
function setup() { chrome.alarms.create('guard', { periodInMinutes: 30 }); badge(); schedule(); applyBlock(); }

// ---------- sound, voice, notifications ----------
const log = (s) => chrome.storage.local.set({ sndLog: new Date().toLocaleTimeString() + ' · ' + s });
async function ensureOffscreen() {
  if (chrome.offscreen.hasDocument) { if (await chrome.offscreen.hasDocument()) return; }
  else if (chrome.runtime.getContexts) { if ((await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length) return; }
  try { await chrome.offscreen.createDocument({ url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK'], justification: 'Play the reminder chime.' }); }
  catch (e) { if (!/single|already|exist/i.test(String(e))) throw e; }
}
const ask = (msg) => new Promise((res) => { try { chrome.runtime.sendMessage(msg, (r) => { void chrome.runtime.lastError; res(r); }); } catch (e) { res(); } });
async function chime() {
  try {
    await ensureOffscreen();
    for (let i = 0; i < 10; i++) { const r = await ask({ type: 'chime' }); if (r && r.ok) return { ok: true }; if (r && r.err) return { ok: false, err: r.err }; await new Promise((z) => setTimeout(z, 250)); }
    return { ok: false, err: 'audio page did not respond' };
  } catch (e) { return { ok: false, err: String((e && e.message) || e) }; }
}
// Boy / Girl voice: pick an installed voice whose name or gender matches; otherwise shift the pitch.
const FEM = /female|woman|zira|hazel|susan|linda|heera|catherine|aria|jenny|sara|samantha|victoria|karen|moira|tessa|fiona|veena|allison|ava|kate|kalpana|swara|lekha|priya|serena|emma|libby|sonia|natasha|clara|nancy|michelle|google us english/i;
const MAL = /\bmale\b|david|mark|george|richard|ravi|james|daniel|alex|fred|guy|ryan|brian|eric|davis|tom|oliver|hemant|madhur/i;
const getVoices = () => new Promise((res) => { try { chrome.tts.getVoices((v) => { void chrome.runtime.lastError; res(v || []); }); } catch (e) { res([]); } });
const DEV = /[\u0900-\u097F]/;
async function pickVoice(g, dev) {
  const all = await getVoices();
  // Devanagari (Nepali/Hindi): prefer a Nepali voice, else a Hindi one (it reads the same script)
  let vs = dev ? all.filter((v) => /^ne/i.test(v.lang || '')) : [];
  if (dev && !vs.length) vs = all.filter((v) => /^hi/i.test(v.lang || ''));
  if (!dev) vs = all.filter((v) => !v.lang || /^en/i.test(v.lang));
  const isF = (v) => v.gender === 'female' || (!v.gender && FEM.test(v.voiceName || ''));
  const isM = (v) => v.gender === 'male' || (!v.gender && MAL.test(v.voiceName || '') && !FEM.test(v.voiceName || ''));
  const v = vs.find(g === 'girl' ? isF : isM);
  const pick = v || (dev ? vs[0] : null);
  return pick ? { voiceName: pick.voiceName, lang: pick.lang, pitch: v ? 1 : (g === 'girl' ? 1.3 : 0.7) } : { pitch: g === 'girl' ? 1.3 : 0.7 };
}
async function speak(text, speed, voice, fresh) {
  const rate = Math.max(0.5, Math.min(2, 1 + (+speed || 0) * 0.1));
  // split into English and Devanagari runs so each is read by a voice that can pronounce it
  const parts = String(text).match(/[\u0900-\u097F][\u0900-\u097F\s.,!?-]*|[^\u0900-\u097F]+/g) || [text];
  try { if (fresh) chrome.tts.stop(); } catch (e) {}
  for (const part of parts) {
    if (!part.trim()) continue;
    const dev = DEV.test(part), o = { rate, enqueue: true };
    if (dev) o.lang = 'ne-NP';
    if (voice === 'boy' || voice === 'girl') Object.assign(o, await pickVoice(voice, dev));
    else if (dev) { const h = (await getVoices()).find((v) => /^(ne|hi)/i.test(v.lang || '')); if (h) { o.voiceName = h.voiceName; o.lang = h.lang; } }
    if (dev && !o.voiceName) log('no Hindi/Nepali voice installed, so the Nepali text could not be spoken (add Hindi voice in system speech settings)');
    try { chrome.tts.speak(part.trim(), o, () => void chrome.runtime.lastError); } catch (e) {}
  }
}
function popup(text, sub) {
  try { chrome.windows.create({ url: chrome.runtime.getURL('alert.html') + '?t=' + encodeURIComponent(text) + (sub ? '&s=' + encodeURIComponent(sub) : ''), type: 'popup', width: 460, height: 320, focused: true }); } catch (e) {}
}
const note = (id, title, message, silent) => chrome.notifications.create(id, { type: 'basic', iconUrl: 'icons/icon128.png', title, message, priority: 1, silent: !!silent });

function waterAlert(s) {
  note('w|' + Date.now(), 'Time to drink water', 'Take a few sips. Stay hydrated.', true);
  speak('Time to drink water', s.speed, s.voice); log('water reminder');
}
function clockSpeak(s) {
  const d = new Date(), h = d.getHours() % 12 || 12, m = d.getMinutes(), ap = d.getHours() < 12 ? 'AM' : 'PM';
  speak(m === 0 ? `It's ${h} ${ap}` : `It's ${h}:${String(m).padStart(2, '0')} ${ap}`, s.speed, s.voice); log('time announced');
}
async function remind(r, lead, speakOn, speed, voice) {
  const title = lead ? `Starting in ${lead} min: ${r.name}` : `Time to study: ${r.name}`;
  note('r|' + r.id, title, `${r.t} · ${r.m} min block. Click to open the timer.`, false);
  const text = lead ? `Starting in ${lead} minutes: ${r.name}` : `Time to study ${r.name}`;
  const c = await chime();
  if (speakOn !== false) setTimeout(() => speak(text, speed, voice), c.ok ? 1400 : 0);
  if (c.ok) log('study reminder' + (speakOn !== false ? ' + voice' : ''));
  else { log('chime blocked (' + c.err + ') → showed a window'); popup(text, r.s); }
}

// ---------- open the app ----------
async function openApp(sub) {
  const url = APP();
  // Reuse an already open PrepExam tab: select it and bring its window to the front (in any window, even a minimised one).
  try {
    const tabs = (await chrome.tabs.query({})).filter((t) => ((t.url || t.pendingUrl || '').split('#')[0]) === url);
    if (tabs.length) {
      const t = tabs.find((x) => x.active) || tabs[0];
      await chrome.tabs.update(t.id, { active: true });
      try { await chrome.windows.update(t.windowId, { focused: true, drawAttention: false, state: (await chrome.windows.get(t.windowId)).state === 'minimized' ? 'normal' : undefined }); } catch (e) {}
      if (sub) chrome.runtime.sendMessage({ type: 'goto', sub }).catch(() => {});
      return;
    }
  } catch (e) { /* fall through to the older way */ }
  let c;
  try { c = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).find((x) => x.url.startsWith(url)); } catch (e) {}
  if (c) { try { await c.focus(); } catch (e) {} if (sub) chrome.runtime.sendMessage({ type: 'goto', sub }).catch(() => {}); return; }
  chrome.tabs.create({ url: url + (sub ? '#timer:' + sub : '') });
}

// ---------- events ----------
chrome.runtime.onInstalled.addListener((d) => { setup(); if (d.reason === 'install') chrome.tabs.create({ url: APP() }); });
chrome.runtime.onStartup.addListener(setup);
chrome.alarms.onAlarm.addListener(async (a) => {
  if (a.name === 'guard') { badge(); schedule(); return; }
  const s = await store(), late = Date.now() - a.scheduledTime;
  if (a.name === 'w') { await schedule(); if (!s.paused && s.water && s.water.on && late < 5 * 60000) waterAlert(s); return; }
  if (a.name === 'c') { await schedule(); if (!s.paused && s.clock && s.clock.on && late < 3 * 60000) clockSpeak(s); return; }
  if (!a.name.startsWith('r|')) return;
  const id = a.name.slice(2), rem = s.rem || {};
  await schedule();
  const r = (s.rtn || []).find((x) => x.id === id);
  if (!r || s.paused || rem.on === false || late > 30 * 60000) return;
  if (s.doneToday && s.doneToday.d === ymd(new Date()) && s.doneToday.ids.includes(id)) return;
  remind(r, rem.lead || 0, rem.speak, s.speed, s.voice);
});
chrome.storage.onChanged.addListener((ch) => {
  if (ch.examDate || ch.examTime || ch.examName) badge();
  if (ch.rtn || ch.rem || ch.water || ch.clock || ch.paused) schedule();
  if (ch.blockOn || ch.blockList) applyBlock();
});
chrome.notifications.onClicked.addListener(async (id) => {
  chrome.notifications.clear(id);
  if (!id.startsWith('r|')) return openApp();
  const { rtn = [] } = await chrome.storage.local.get('rtn');
  const r = rtn.find((x) => x.id === id.slice(2)); openApp(r && r.s);
});
chrome.runtime.onMessage.addListener((m) => {
  if (!m || !m.type) return;
  if (m.type === 'test') {
    store().then((s) => {
      if (m.voice === 'boy' || m.voice === 'girl') s.voice = m.voice;
      if (m.kind === 'voice') speak(m.voice === 'boy' ? "Hi, I'm the boy voice. Time to study!" : "Hi, I'm the girl voice. Time to study!", s.speed, m.voice, true);
      else if (m.kind === 'water') waterAlert(s);
      else if (m.kind === 'clock') clockSpeak(s);
      else remind({ id: 'test', t: 'now', m: 0, name: m.name || 'your subject', s: m.sub }, 0, true, s.speed, s.voice);
    });
  }
  if (m.type === 'open') openApp(m.sub);
});
chrome.action.onClicked.addListener(() => openApp());
