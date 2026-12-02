// Turns raw syllabus text (from PDF / Word / text) into subjects and topics.
// Pure function, no DOM: parseSyllabus(text, fileName) -> { subjects:[{name,g,topics[]}], stats:{...} }
(function (root) {
  'use strict';

  const KW = /^(paper|part|group|course|section|subject|module|unit|chapter|block)\b\s*[-–:.]?\s*([ivxlcdm]+|\d+|[a-z])?\b[\s\-–:.)]*(.*)$/i;
  const SKIP_HEAD = /^(notes?|instructions?|important|examination scheme|exam(ination)? (scheme|pattern)|references?|reference books?|text ?books?|suggested (readings?|books?)|recommended (readings?|books?)|bibliography|evaluation( scheme)?|marking scheme|marks? (distribution|scheme)|grading( scheme)?|course objectives?|learning outcomes?|prerequisites?)\b/i;
  const NOISE = [
    /^(page\s*)?\d{1,3}(\s*(of|\/)\s*\d{1,3})?$/i,
    /^(total|full|pass)\s*marks?\b/i,
    /^(time|duration)\s*[:\-–]/i,
    /^\d+\s*(marks?|hrs?|hours?|periods?)\b/i,
    /^[^\p{L}]+$/u
  ];

  function clean(s) {
    return String(s || '')
      .replace(/\s+/g, ' ')
      .replace(/\s*[\(\[]\s*\d+(\.\d+)?\s*(hrs?|hours?|marks?|periods?|lectures?|lecture hours?|weightage)\s*[\)\]]\s*$/i, '')
      .replace(/\s*[-–:]\s*\d+(\.\d+)?\s*(hrs?|hours?|marks?)\s*$/i, '')
      .replace(/[\s:;,\-–]+$/, '')
      .replace(/([a-z\u0900-\u097F)])\.$/i, '$1')
      .trim();
  }
  const isHead = (c) => c.kind === 'head';

  function classify(raw) {
    const ex = String(raw).replace(/\t/g, '    ');
    const indent = ex.match(/^ */)[0].length;
    const t = ex.trim();
    let m;
    if ((m = t.match(/^(#{1,6})\s+(.+)$/))) return { sig: 'md' + m[1].length, text: m[2], kind: 'head' };
    if (t.length <= 120 && (m = t.match(KW)) && !(t.length > 60 && /[.]$/.test(t))) return { sig: 'kw:' + m[1].toLowerCase(), text: t, kind: 'head' };
    if ((m = t.match(/^(\d{1,3}(?:\.\d{1,3}){0,4})[.)]?\s+(\S.*)$/))) return { sig: 'n' + m[1].split('.').length, text: t, kind: 'item' };
    if ((m = t.match(/^\(?([ivx]{2,5})[.)]\s+(\S.*)$/))) return { sig: 'roman', text: m[2], kind: 'item' };
    if ((m = t.match(/^\(?([a-z])[.)]\s+(\S.*)$/))) return { sig: 'alpha', text: m[2], kind: 'item' };
    if ((m = t.match(/^([IVX]{1,5})[.)]\s+(\S.*)$/))) return { sig: 'RU', text: m[2], kind: 'head' };
    if ((m = t.match(/^([A-Z])[.)]\s+(\S.*)$/))) return { sig: 'UP', text: m[2], kind: 'head' };
    if ((m = t.match(/^[-–—•*▪◦●■►➢✓·]\s*(\S.*)$/))) return { sig: 'b' + Math.min(3, Math.floor(indent / 2)), text: m[1], kind: 'item' };
    const letters = t.replace(/[^A-Za-z]/g, '');
    if (letters.length >= 3 && t === t.toUpperCase() && t.length <= 80 && !/[.;]$/.test(t)) return { sig: 'caps', text: t, kind: 'head' };
    if ((m = t.match(/^(.{2,90}):$/))) return { sig: 'colon', text: m[1], kind: 'head' };
    return { sig: 'plain', text: t, kind: 'plain' };
  }

  // Lines that repeat near the top/bottom of most pages (letterheads, "Page 3 of 8", titles) are not syllabus content.
  function dropHeadersFooters(pages) {
    if (pages.length < 3) return pages;
    const norm = (l) => l.trim().toLowerCase().replace(/\s+/g, '').replace(/\d+/g, '#');
    const TOP = 8, BOT = 3;
    const edgeOf = (p) => {
      const ne = p.split('\n').map((l, idx) => [l, idx]).filter((x) => x[0].trim());
      return [...ne.slice(0, TOP), ...ne.slice(-BOT)];
    };
    const count = new Map();
    pages.forEach((p) => new Set(edgeOf(p).map((x) => norm(x[0]))).forEach((k) => count.set(k, (count.get(k) || 0) + 1)));
    const need = Math.max(3, Math.ceil(pages.length * 0.5));
    return pages.map((p) => {
      const ls = p.split('\n'), kill = new Set(edgeOf(p).filter((x) => (count.get(norm(x[0])) || 0) >= need).map((x) => x[1]));
      return ls.filter((l, idx) => !kill.has(idx)).join('\n');
    });
  }

  function prepare(text) {
    let pages = String(text || '').replace(/\r/g, '').split('\f');
    pages = dropHeadersFooters(pages);
    const mend = (l) => l.replace(/\u00a0/g, ' ').replace(/\s+$/, '').replace(/\s+(?=[\u0901-\u0903\u093A-\u094D])/g, '').replace(/\u094D\s+(?=[\u0915-\u0939\u0958-\u095F])/g, '\u094D');
    let lines = pages.join('\n').split('\n').map(mend).filter((l) => l.trim());
    lines = lines.filter((l) => !NOISE.some((re) => re.test(l.trim())));
    // "1.1" alone on a line (table-style PDFs) -> join with the next line
    const joined = [];
    for (let i = 0; i < lines.length; i++) {
      if (/^\d{1,3}(\.\d{1,3}){0,4}[.)]?$/.test(lines[i].trim()) && i + 1 < lines.length) {
        joined.push(lines[i].trim() + ' ' + lines[i + 1].trim());
        i++;
      } else joined.push(lines[i]);
    }
    // wrapped lines (PDF) -> join with previous line
    const out = [];
    joined.forEach((ln) => {
      const prev = out[out.length - 1];
      const c = classify(ln);
      if (prev && c.sig === 'plain') {
        const p = prev.trim();
        const startsLower = /^[a-z(]/.test(ln.trim());
        const endsOpen = /[,(\-–]$/.test(p) || /\b(and|or|of|the|to|in|for|with|on|by|a|an)$/i.test(p);
        if ((startsLower && p.length >= 55) || endsOpen) {
          out[out.length - 1] = /[a-z]-$/.test(p) && startsLower ? p.slice(0, -1) + ln.trim() : p + ' ' + ln.trim();
          return;
        }
      }
      out.push(ln);
    });
    return out;
  }

  const label = (n) => clean(n.text);

  function splitLeaf(t) {
    t = clean(t);
    if (!t) return [];
    const semi = t.split(/\s*;\s*/).filter((x) => x.length >= 3);
    if (semi.length >= 2) return semi.map((x, i) => (i ? x.replace(/^\d+(\.\d+)*[.)]?\s+/, '') : x));
    const commas = t.split(/\s*,\s*/);
    if (t.length > 150 && commas.length >= 5 && commas.every((x) => x.length <= 80 && x.length >= 2)) return commas;
    return [t];
  }

  function flat(nodes) {
    const out = [];
    nodes.forEach((n) => {
      if (n.skip) return;
      out.push(label(n));
      flat(n.children).forEach((x) => out.push(x));
    });
    return out.filter(Boolean);
  }

  function limit(s, n) { return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

  function topicsOf(node) {
    const out = [];
    node.children.forEach((c) => {
      if (c.skip) return;
      const kids = c.children.filter((k) => !k.skip);
      if (kids.length) out.push(limit(label(c) + ': ' + flat(kids).join('; '), 240));
      else splitLeaf(c.text).forEach((x) => out.push(limit(x, 240)));
    });
    const seen = new Set();
    return out.filter((x) => { const k = x.toLowerCase(); if (!x || seen.has(k)) return false; seen.add(k); return true; });
  }

  function buildTree(lines) {
    const rootNode = { children: [], text: '', sig: 'root', kind: 'head', depth: -1 };
    const stack = [];
    const skipped = [];
    let skipping = false;
    const cls = lines.map(classify);
    for (let i = 0; i < cls.length; i++) {
      const c = cls[i];
      if (c.sig === 'plain' && c.text.length <= 80 && !/[.,;]$/.test(c.text) && i + 1 < cls.length && cls[i + 1].kind === 'item') {
        c.sig = 'head'; c.kind = 'head';
      }
      const title = clean(c.text);
      if (isHead(c) && SKIP_HEAD.test(title)) { skipping = true; skipped.push(title); continue; }
      if (skipping) {
        if (isHead(c)) skipping = false; else continue;
      }
      let level;
      if (c.sig === 'plain') {
        level = stack.length;
        const parent = stack[level - 1] || rootNode;
        const node = { text: c.text, sig: 'plain', kind: 'plain', children: [], parent };
        parent.children.push(node);
        continue;
      }
      const idx = stack.findIndex((n) => n.sig === c.sig);
      if (idx >= 0) { level = idx; stack.length = idx; }
      else if (isHead(c)) {
        let j = -1;
        for (let k = stack.length - 1; k >= 0; k--) if (isHead(stack[k])) { j = k; break; }
        level = j + 1; stack.length = level;
      } else level = stack.length;
      const parent = stack[level - 1] || rootNode;
      const node = { text: c.text, sig: c.sig, kind: c.kind, children: [], parent };
      parent.children.push(node);
      stack[level] = node;
    }
    return { root: rootNode, skipped };
  }

  function setDepth(n, d) { n.depth = d; n.children.forEach((c) => setDepth(c, d + 1)); }
  const hasKids = (n) => n.children.some((c) => !c.skip);

  function chooseDepth(root) {
    const counts = [];
    (function walk(n) {
      n.children.forEach((c) => {
        if (c.skip || c.sig === 'plain') return;
        if (hasKids(c)) counts[c.depth] = (counts[c.depth] || 0) + 1;
        walk(c);
      });
    })(root);
    if (!counts.length) return -1;
    for (let k = 0; k < counts.length; k++) if ((counts[k] || 0) >= 3) return k;
    let best = 0;
    counts.forEach((v, k) => { if ((v || 0) > (counts[best] || 0)) best = k; });
    return best;
  }

  // ---------- numbered outline (1. Subject / 1.1 Topic / 1.1.1 Detail) ----------
  const DEVA = /[\u0900-\u097F]/;
  const NUM = /^(\d{1,3}(?:\.\d{1,3}){0,3})[.)]?\s+(\S.*)$/;
  const ORD = [[/^(प्रथ|first|1st)/i, 'I'], [/^(द्वि|second|2nd)/i, 'II'], [/^(तृ|third|3rd)/i, 'III'], [/^(चौ|fourth|4th)/i, 'IV']];
  const ROMAN = { '1': 'I', '2': 'II', '3': 'III', '4': 'IV', i: 'I', ii: 'II', iii: 'III', iv: 'IV' };

  // "Paper II", "First Paper", and the Nepali "प्रथम पत्र :" (pdf.js often splits it over two lines).
  function paperMark(a, b) {
    const one = String(a || '').replace(/\s+/g, ''), two = one + String(b || '').replace(/\s+/g, '');
    for (const [txt, used] of [[one, 1], [two, 2]]) {
      let m = txt.match(/^(प्रथ\S*|द्वि\S*|तृ\S*|चौ\S*)पत्र[:：\-–]*/);
      if (m) { const o = ORD.find((x) => x[0].test(m[1])); if (o) return { roman: o[1], used }; }
      m = txt.match(/^(first|second|third|fourth)paper[:：\-–]*/i);
      if (m) { const o = ORD.find((x) => x[0].test(m[1])); if (o) return { roman: o[1], used }; }
      m = txt.match(/^paper[:\-–]?(iv|iii|ii|i|[1-4])(?![a-z])/i);
      if (m) return { roman: ROMAN[m[1].toLowerCase()], used };
    }
    return null;
  }
  function sectionMark(t) {
    const m = t.match(/^section\s*[-–:]?\s*\(?([A-Z]|[IVX]{1,3}|\d)\)?\s*[:\-–.]*\s*(.*)$/i);
    if (!m) return null;
    let title = clean(m[2]).replace(/^[:\-–.\s]+/, '');
    if (/^\(?\d+\s*marks?\)?$/i.test(title) || /^\(?\d+\s*questions?/i.test(title)) title = '';
    return { id: m[1].toUpperCase(), title: limit(title, 70) };
  }
  const isExamNoise = (t) => /^\(?\s*\d+\s*(questions?|marks?)\b/i.test(t) || /\b\d+\s*(questions?\s*[x×*]|marks?\s*[=+])/i.test(t) || /^(mcqs?|subjective|objective)\b.*\d/i.test(t);

  // A plain line right after a numbered item is its wrapped second line (PDFs break long lines anywhere).
  function continues(prev, t) {
    if (!prev || t.length > 160 || /[.।]$/.test(prev)) return false;
    if (isExamNoise(t) || paperMark(t) || sectionMark(t) || NUM.test(t)) return false;
    return true;
  }

  function parseNumbered(lines) {
    let paper = '', section = null, cur = null, last = null;
    const subs = [];
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      const pm = paperMark(t, lines[i + 1]);
      if (pm) { paper = pm.roman; section = null; cur = null; last = null; i += pm.used - 1; continue; }
      const sm = sectionMark(t);
      if (sm) { section = sm; cur = null; last = null; continue; }
      if (t.length <= 60 && SKIP_HEAD.test(t)) { cur = null; last = null; continue; }
      const m = t.match(NUM);
      if (m && !isExamNoise(m[2])) {
        const depth = m[1].split('.').length;
        if (depth === 1) {
          cur = { head: { text: m[2] }, items: [], paper, section };
          subs.push(cur); last = cur.head;
        } else if (cur) {
          const it = { d: depth, text: m[2] };
          cur.items.push(it); last = it;
        } else last = null;
        continue;
      }
      if (last && continues(last.text, t)) last.text += (/[A-Za-z]-$/.test(last.text) ? '' : ' ') + t; else if (!cur) last = null;
    }

    const out = [];
    subs.forEach((s) => {
      if (!s.items.length) return;                       // "1. Some instruction" with no 1.1 below it is not a subject
      const topics = [], stack = [];
      s.items.forEach((it, k) => {
        while (stack.length && stack[stack.length - 1].d >= it.d) stack.pop();
        const parent = stack[stack.length - 1];
        stack.push(it);
        const next = s.items[k + 1];
        if (next && next.d > it.d) return;                // has details below: the details become the topics
        let name = clean(it.text);
        if (parent && name.length < 18) name = clean(parent.text) + ' – ' + name;
        if (name.length >= 2 && !isExamNoise(name)) topics.push(limit(name, 400));
      });
      const seen = new Set();
      const uniq = topics.filter((x) => { const q = x.toLowerCase(); if (seen.has(q)) return false; seen.add(q); return true; });
      const name = limit(clean(s.head.text), 120);
      if (!name || !uniq.length) return;
      const g = [s.paper ? 'Paper ' + s.paper : '', s.section ? 'Section ' + s.section.id + (s.section.title ? ': ' + s.section.title : '') : ''].filter(Boolean).join(' · ');
      out.push({ name, g, topics: uniq.slice(0, 400), nep: DEVA.test(name) });
    });
    return out;
  }

  function parseSyllabus(text, fileName) {
    const lines = prepare(text);
    const stats = { lines: lines.length, skippedSections: [], mode: 'tree' };
    if (!lines.length) return { subjects: [], stats };
    const num = parseNumbered(lines);
    if (num.length >= 2 || (num.length === 1 && num[0].topics.length >= 3)) {
      const groups = new Set(num.map((x) => x.g).filter(Boolean));
      if (groups.size <= 1) num.forEach((x) => { x.g = ''; });
      stats.mode = 'outline'; stats.subjects = num.length; stats.topics = num.reduce((a, x) => a + x.topics.length, 0);
      return { subjects: num, stats };
    }
    const { root: tree, skipped } = buildTree(lines);
    stats.skippedSections = skipped;
    setDepth(tree, -1);
    const k = chooseDepth(tree);
    let subjects = [];

    if (k < 0) {
      // no structure found: one subject, every line a topic
      stats.mode = 'flat';
      const stem = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_\-]+/g, ' ').trim() || 'Syllabus';
      const topics = [];
      (function walk(n) { n.children.forEach((c) => { if (!c.skip) { splitLeaf(c.text).forEach((x) => topics.push(limit(x, 240))); walk(c); } }); })(tree);
      const seen = new Set();
      const uniq = topics.filter((x) => { const q = x.toLowerCase(); if (!x || seen.has(q)) return false; seen.add(q); return true; });
      if (uniq.length) subjects.push({ name: stem, g: '', topics: uniq.slice(0, 600) });
    } else {
      const isSubject = (n) => !n.skip && n.sig !== 'plain' && hasKids(n) &&
        (n.depth === k || (n.depth < k && n.children.every((c) => c.skip || !hasKids(c))));
      (function walk(n) {
        n.children.forEach((c) => {
          if (c.skip) return;
          if (isSubject(c)) {
            let g = '';
            let p = c.parent;
            while (p && p.sig === 'plain') p = p.parent;
            if (p && p.text) g = clean(p.text);
            subjects.push({ name: limit(label(c), 120), g, topics: topicsOf(c) });
          } else walk(c);
        });
      })(tree);
      subjects = subjects.filter((s) => s.name && s.topics.length);
      const groups = new Set(subjects.map((s) => s.g).filter(Boolean));
      if (groups.size <= 1) subjects.forEach((s) => { s.g = ''; });
      const names = new Map();
      subjects.forEach((s) => {
        const q = s.name.toLowerCase();
        const n = (names.get(q) || 0) + 1; names.set(q, n);
        if (n > 1) s.name += ' (' + n + ')';
      });
    }
    stats.subjects = subjects.length;
    stats.topics = subjects.reduce((a, s) => a + s.topics.length, 0);
    return { subjects, stats };
  }

  root.parseSyllabus = parseSyllabus;
  if (typeof module !== 'undefined' && module.exports) module.exports = { parseSyllabus };
})(typeof window !== 'undefined' ? window : globalThis);
