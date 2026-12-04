// Turns raw syllabus text (from PDF / Word / text) into subjects and topics.
// Pure function, no DOM: parseSyllabus(text, fileName) -> { subjects:[{name,g,topics[],nep}], stats:{...} }
//
// How it works (works for any layout, not one fixed format):
//  1. prepare():  drop page headers/footers and exam-scheme noise, repair wrapped lines.
//  2. classify(): give every line a marker type and a level (rank):
//        Paper > Part > Section (context only)  >  Unit/Chapter/Module  >  # headings  >  CAPS / "Label:" / plain headings
//        >  1.  >  1.1  >  1.1.1  (decimal depth)  >  a) / i) / bullets (relative to what is above them)
//  3. buildTree(): nest lines by rank, so a missing level (e.g. "UNIT 1" followed directly by "1.1") still works.
//  4. pick the level that holds the subjects (the highest level with several branches), then collect topics.
//  5. If nothing structured is found, fall back to "one topic per line".
(function (root) {
  'use strict';

  const DEVA = /[\u0900-\u097F]/;
  const NEP_DIGITS = '०१२३४५६७८९';
  const asciiDigits = (s) => s.replace(/[०-९]/g, (d) => String(NEP_DIGITS.indexOf(d)));

  // ---------------------------------------------------------------- word lists
  const SKIP_EN = /^(notes?|instructions?( to candidates?)?|important( notes?)?|examination scheme|exam(ination)? (scheme|pattern)|references?|reference books?|text ?books?|suggested (readings?|books?)|recommended (readings?|books?)|bibliography|evaluation( scheme)?|marking scheme|marks? (distribution|scheme)|grading( scheme)?|course objectives?|learning outcomes?|prerequisites?|table of (contents|specification)|consolidated\b.*\btable|syllabus (summary|mapping)|topic mapping|.*\b(mapping|summary|weightage|specification|distribution) table)$/i;
  const SKIP_NE = /^(द्रष्टव्य|नोट|सन्दर्भ सामग्री|सन्दर्भ|पाठ्यपुस्तक|परीक्षा योजना|परीक्षा प्रणाली)$/;
  const skipHead = (t) => { const x = String(t).replace(/\s*\([^)]*\)\s*$/, '').replace(/[\s:\-–]+$/, '').trim(); return SKIP_EN.test(x) || SKIP_NE.test(x); };

  const NOISE = [
    /^(page\s*)?\d{1,3}(\s*(of|\/)\s*\d{1,3})?$/i,
    /^page\s*\d+/i,
    /^(total|full|pass)\s*marks?\b/i,
    /^(time|duration)\s*[:\-–]/i,
    /^\d+\s*(marks?|hrs?|hours?|periods?|minutes?)\b/i,
    /^[^\p{L}\p{N}]+$/u
  ];
  // Exam-scheme lines such as "MCQs (50 Questions × 1 Mark = 50 Marks)" or "(2 Questions × 5 Marks + ...)"
  const isExamNoise = (t) => t.length <= 140 && (
    /^\(?\s*\d+\s*(questions?|marks?)\b/i.test(t) ||
    /^\(.*\d+\s*(questions?|marks?)\b.*\)$/i.test(t) ||
    (/^(mcqs?|subjective|objective|written|long answer|short answer)\b/i.test(t) && /\d/.test(t) && /(marks?|questions?)/i.test(t))
  );

  const ORD = [[/^(प्रथ|first|1st)/i, 'I'], [/^(द्वि|second|2nd)/i, 'II'], [/^(तृ|third|3rd)/i, 'III'], [/^(चौ|fourth|4th)/i, 'IV']];
  const ROMAN = { '1': 'I', '2': 'II', '3': 'III', '4': 'IV', i: 'I', ii: 'II', iii: 'III', iv: 'IV' };

  // ---------------------------------------------------------------- text helpers
  const MARKS_WORD = /(marks?|hrs?|hours?|periods?|lectures?|questions?|weightage|credits?|%|points?|pts)/i;
  function clean(s) {
    let t = String(s || '').replace(/\s+/g, ' ').trim();
    for (let k = 0; k < 2; k++) {                       // "(25 ×1 Mark = 25 Marks)", "(4 hrs)", "[Marks: 10]"
      const m = t.match(/\s*[(\[]([^()\[\]]*)[)\]]\s*$/);
      if (m && /\d/.test(m[1]) && MARKS_WORD.test(m[1])) t = t.slice(0, m.index).trim(); else break;
    }
    return t
      .replace(/\s*[-–:]\s*\d+(\.\d+)?\s*(%|hrs?|hours?|marks?)\s*$/i, '')
      .replace(/[\s:;,\-–]+$/, '')
      .replace(/([a-z\u0900-\u097F)])\.$/i, '$1')
      .trim();
  }
  const limit = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  const letters = (s) => (s.match(/[A-Za-z\u0900-\u097F]/g) || []).length;

  function splitTop(t, re) {                              // split on commas/semicolons that are not inside brackets
    const out = []; let depth = 0, cur = '';
    for (const ch of t) {
      if ('([{'.includes(ch)) depth++;
      else if (')]}'.includes(ch)) depth = Math.max(0, depth - 1);
      if (depth === 0 && re.test(ch)) { out.push(cur); cur = ''; } else cur += ch;
    }
    out.push(cur);
    return out.map((x) => x.trim()).filter(Boolean);
  }

  function splitLeaf(t) {                                 // for plain lines: "a; b; c" or a very long "a, b, c, d, e" list
    t = clean(t);
    if (!t) return [];
    const semi = splitTop(t, /;/).filter((x) => x.length >= 3);
    if (semi.length >= 2) return semi.map((x, i) => (i ? x.replace(/^\d+(\.\d+)*[.)]?\s+/, '') : x));
    const commas = splitTop(t, /,/);
    if (t.length > 150 && commas.length >= 5 && commas.every((x) => x.length <= 80 && x.length >= 2)) return commas;
    return [t];
  }

  // ---------------------------------------------------------------- line classification
  const KW_RE = /^(paper|part|section|group|unit|chapter|module|block|lesson|पत्र|भाग|खण्ड|समूह|एकाइ|इकाई|परिच्छेद|अध्याय)(?![A-Za-z\u0900-\u097F])\s*[-–:.]?\s*\(?(\d{1,3}(?:\.\d{1,3})*|[ivxlcd]{1,6}|[a-z]|[\u0915-\u0939]{1,2})\)?(?![a-z\u0900-\u097F])\s*([:\-–.]*)\s*(.*)$/i;
  const KW_CTX = { paper: [1, 'Paper'], पत्र: [1, 'Paper'], part: [2, 'Part'], भाग: [2, 'Part'], section: [3, 'Section'], group: [3, 'Group'], खण्ड: [3, 'Section'], समूह: [3, 'Group'] };
  const DEC_RE = /^(\d{1,3}(?:\.\d{1,3}){0,4})(\.|\))?\s+(\S.*)$/;
  const LABEL_RE = /^([^:]{2,70}?)\s*:\s*(\S.*)$/;
  const OPEN_END = /(,|\(|\/|&|\band|\bor|\bof|\bthe|\bto|\bin|\bfor|\bwith|\bon|\bby|\ba|\ban|[-–])$/i;

  function ordinalPaper(t) {                               // "प्रथम पत्र :", "First Paper", "(Paper II)", "Paper-2"
    const one = t.replace(/\s+/g, '');
    let m = one.match(/^(प्रथ\S*|द्वि\S*|तृ\S*|चौ\S*)पत्र[:：\-–]*/);
    if (m) { const o = ORD.find((x) => x[0].test(m[1])); if (o) return o[1]; }
    m = one.match(/^(first|second|third|fourth)paper[:：\-–]*/i);
    if (m) { const o = ORD.find((x) => x[0].test(m[1])); if (o) return o[1]; }
    if (t.length <= 100 && !/page\s*\d|\d+\s*of\s*\d+/i.test(t) && !/^\d/.test(t)) {
      m = t.match(/\bpaper\s*[-–:]?\s*\(?(iv|iii|ii|i|[1-4])\)?(?![a-z])/i);
      if (m) return ROMAN[m[1].toLowerCase()];
    }
    return null;
  }

  function cleanTitle(s) {
    let t = clean(s).replace(/\s+(module|unit|chapter|part|section)\s*[\dIVX.]+$/i, '').trim();
    if (t.length > 30) {                                  // a heading bar read twice by OCR: "Public Pol… 4: Public Policy & Fundamentals"
      const at = t.indexOf(t.slice(0, 10), 10);
      if (at > 0) t = t.slice(at).trim();
    }
    return t;
  }

  function classify(raw) {
    const ex = String(raw).replace(/\t/g, '    ');
    const indent = ex.match(/^ */)[0].length;
    const t = ex.trim();
    const a = asciiDigits(t);                              // same length as t, so prefixes line up
    let m;
    const base = { indent, raw: t };

    if ((m = t.match(/^(#{1,6})\s+(.+)$/))) return { ...base, kind: 'md', rank: 5 + m[1].length, strong: true, text: m[2].replace(/^\d+(\.\d+)*[.)]?\s+/, '') };

    const pap = ordinalPaper(t);
    if (pap) return { ...base, kind: 'kw', ctx: true, ctxName: 'Paper', id: pap, rank: 1, strong: true, text: '' };

    if (t.length <= 120 && (m = a.match(KW_RE)) && !(t.length > 60 && /[.]$/.test(t))) {
      const word = m[1].toLowerCase(), sep = m[3], rest = t.slice(t.length - m[4].length).replace(/^[\s:\-–.]+/, '').trim();
      const ok = !rest || sep || /^[A-Z\u0900-\u097F0-9(]/.test(rest);
      if (ok) {
        const id = m[2].toUpperCase().replace(/^ID$/, 'II');
        if (KW_CTX[word]) {
          const [rank, nm] = KW_CTX[word];
          return { ...base, kind: 'kw', ctx: true, ctxName: nm, id, rank, strong: true, text: cleanTitle(rest) };
        }
        const title = cleanTitle(rest);
        const nm = word[0].toUpperCase() + word.slice(1);
        return { ...base, kind: 'kw', ctxName: nm, id, rank: 5, strong: true, text: title || (/^[a-z]+$/.test(word) ? nm + ' ' + id : id) };
      }
    }
    if ((m = t.match(/^(subject|course)\s*(title|name)?\s*[:\-–]\s*(\S.*)$/i)) && t.length <= 120) {
      return { ...base, kind: 'kw', ctxName: 'Subject', id: '', rank: 5, strong: true, text: cleanTitle(m[3]) };
    }

    if ((m = a.match(DEC_RE))) {
      const depth = m[1].split('.').length, rest = t.slice(t.length - m[3].length).replace(/^[—–\-|•*·]+\s*/, '');
      const dotted = m[2] || depth > 1;
      if ((dotted || /^[A-Z]/.test(rest)) && !isExamNoise(rest)) return { ...base, kind: 'dec', rank: 10 + depth, strong: true, depth, num: m[1], text: rest };
    }
    if ((m = t.match(/^\((\d{1,3})\)\s+(\S.*)$/))) return { ...base, kind: 'paren', sig: 'paren', rank: null, text: m[2] };
    if ((m = t.match(/^\(?([ivx]{2,5})[.)]\s+(\S.*)$/))) return { ...base, kind: 'roman', sig: 'roman', rank: null, text: m[2] };
    if ((m = t.match(/^\(?([a-z])[.)]\s+(\S.*)$/))) return { ...base, kind: 'alpha', sig: 'alpha', rank: null, text: m[2] };
    if ((m = t.match(/^([IVX]{2,5})[.)]\s+(\S.*)$/))) return { ...base, kind: 'RU', rank: 8, text: m[2] };
    if ((m = t.match(/^([A-Z])[.)]\s+(\S.*)$/))) return { ...base, kind: 'UP', rank: 8, text: m[2] };
    if ((m = t.match(/^([-–—])\s+(\S.*)$/)) || (m = t.match(/^[•*▪◦●■►➢✓·]\s*(\S.*)$/))) {
      const txt = m[2] || m[1];
      return { ...base, kind: 'bullet', sig: 'b' + Math.min(3, Math.floor(indent / 2)), rank: null, text: txt };
    }
    if (letters(t) >= 4 && /[A-Z]/.test(t) && t === t.toUpperCase() && t.length <= 80 && !/[.;]$/.test(t) && (/\s/.test(t) || (t.length >= 7 && !/[\/&]/.test(t)))) return { ...base, kind: 'caps', rank: 8, text: t };
    if ((m = t.match(/^(.{2,90}):$/))) return { ...base, kind: 'colon', rank: 8, text: m[1] };

    const out = { ...base, kind: 'plain', text: t };
    const lm = t.match(LABEL_RE);
    if (lm && lm[1].split(/\s+/).length <= 9 && /^[A-Za-z\u0900-\u097F]/.test(lm[1]) && (lm[1].match(/\(/g) || []).length === (lm[1].match(/\)/g) || []).length) out.label = true;
    return out;
  }

  // ---------------------------------------------------------------- cleaning the raw text
  // Lines that repeat near the top/bottom of most pages (letterheads, "Page 3 of 8", running titles) are not syllabus content.
  // Matching is fuzzy so that the same header read slightly differently (OCR vs PDF text) is still recognised.
  const grams = (str) => {
    const x = str.toLowerCase().replace(/\s+/g, '').replace(/\d+/g, '#');
    const m = new Map();
    for (let i = 0; i < x.length - 1; i++) { const k = x.slice(i, i + 2); m.set(k, (m.get(k) || 0) + 1); }
    return { x, m, n: Math.max(0, x.length - 1) };
  };
  const dice = (a, b) => {
    if (a.x === b.x) return 1;
    if (a.n < 4 || b.n < 4) return 0;
    let inter = 0;
    a.m.forEach((v, k) => { const w = b.m.get(k); if (w) inter += Math.min(v, w); });
    return (2 * inter) / (a.n + b.n);
  };
  function dropHeadersFooters(pages) {
    if (pages.length < 3) return pages;
    const TOP = 8, BOT = 3;
    const edges = pages.map((p) => {
      const ne = p.split('\n').map((l, idx) => [l, idx]).filter((x) => x[0].trim());
      return [...ne.slice(0, TOP), ...ne.slice(-BOT)].map((x) => ({ idx: x[1], g: grams(x[0]) }));
    });
    const need = Math.max(3, Math.ceil(pages.length * 0.5));
    const fuzzy = pages.length <= 80;
    return pages.map((p, pi) => {
      const kill = new Set();
      edges[pi].forEach((e) => {
        let support = 1;
        for (let q = 0; q < pages.length; q++) {
          if (q === pi) continue;
          if (edges[q].some((o) => (fuzzy ? dice(e.g, o.g) >= 0.85 : e.g.x === o.g.x))) support++;
        }
        if (support >= need) kill.add(e.idx);
      });
      return p.split('\n').filter((l, idx) => !kill.has(idx)).join('\n');
    });
  }

  // OCR reads bullet dots as "e", "o", "¢", "©", "०" (Devanagari zero), "«" ... and ligatures as one glyph.
  // Turn those into a real bullet, but only when the same mistake repeats (so ordinary text is never touched).
  const SYM_BULLET = /^[¢©®«»°•●○◦▪■□◆◇❖►➢➤✓✔·*+~<>००]\s*(?=\S)/;
  const LET_BULLET = /^[eoc]\s+(?=[A-Z\u0900-\u097F(])/;
  function fixBullets(lines) {
    let sym = 0, let_ = 0;
    lines.forEach((l) => { const t = l.trim(); if (SYM_BULLET.test(t) && !/^[*+<>~]\s*\d/.test(t)) sym++; else if (LET_BULLET.test(t)) let_++; });
    const useLet = let_ >= 3, useSym = sym >= 1;
    if (!useLet && !useSym) return lines;
    return lines.map((l) => {
      const t = l.trim(), ind = l.slice(0, l.length - l.trimStart().length);
      if (useSym && SYM_BULLET.test(t)) return ind + '• ' + t.replace(SYM_BULLET, '');
      if (useLet && LET_BULLET.test(t)) return ind + '• ' + t.replace(LET_BULLET, '');
      return l;
    });
  }
  // Table-style syllabi: "S.N. | Topic | Marks" rows -> "1. Topic". "१, सामान्य" (comma instead of a dot) -> "१. सामान्य".
  function fixTables(lines) {
    const asc = (t) => asciiDigits(t.trim());
    let out = lines.slice();
    const dotted = out.filter((l) => /^\d{1,2}\.\s+\S/.test(asc(l))).length;
    if (dotted >= 2) out = out.map((l) => /^\d{1,2},\s+[A-Z\u0900-\u097F]/.test(asc(l)) ? l.replace(/^(\s*\S+?),\s+/, '$1. ') : l);
    const hi = out.findIndex((l) => /^(s\.?\s?n\.?|sn|sr\.?\s?no\.?|no\.?|क्र\.?\s?सं\.?)\s+(topics?|subjects?|chapters?|units?|title|contents?|description|particulars)\b/i.test(l.trim()));
    if (hi < 0) return out;
    const rows = [];
    for (let i = hi + 1; i < out.length; i++) { const m = asc(out[i]).match(/^(\d{1,3})[.)]?\s{1,}([A-Za-z\u0900-\u097F(].*?)(\s+\d{1,3}(\.\d+)?(\s*(marks?|hrs?|hours?|%))?)*\s*$/i); if (m) rows.push(i); }
    if (rows.length < 3) return out;
    rows.forEach((i) => { const m = asc(out[i]).match(/^(\d{1,3})[.)]?\s+(.*?)(\s+\d{1,3}(\.\d+)?(\s*(marks?|hrs?|hours?|%))?)*\s*$/i); if (m && m[2]) out[i] = m[1] + '. ' + m[2].replace(/\s{2,}/g, ' '); });
    out.splice(hi, 1);
    if (hi <= 3 && hi > 0 && out.slice(0, hi).every((l) => l.trim().length <= 60)) out.splice(0, hi);   // title lines above the table
    return out;
  }
  const LIGS = { '\ufb01': 'fi', '\ufb02': 'fl', '\ufb00': 'ff', '\ufb03': 'ffi', '\ufb04': 'ffl', '\u2022': '•' };

  function prepare(text) {
    let pages = String(text || '').replace(/\r/g, '').replace(/[\ufb00-\ufb04]/g, (c) => LIGS[c]).split('\f');
    const wrapMode = pages.length > 1;                      // PDFs arrive with page breaks; their long lines were wrapped
    while (pages.length > 1 && !pages[pages.length - 1].trim()) pages.pop();
    pages = dropHeadersFooters(pages);
    const mend = (l) => l.replace(/\u00a0/g, ' ').replace(/\s+$/, '').replace(/\s+(?=[\u0901-\u0903\u093A-\u094D])/g, '').replace(/\u094D\s+(?=[\u0915-\u0939\u0958-\u095F])/g, '\u094D');
    let lines = fixTables(fixBullets(pages.join('\n').split('\n').map(mend).filter((l) => l.trim())));
    lines = lines.filter((l) => { const t = l.trim(); return !NOISE.some((re) => re.test(t)) && !isExamNoise(t); });

    // "1.1" alone on a line (table-style PDFs), or a Nepali ordinal split from "पत्र" -> join with the next line
    const joined = [];
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim(), nx = i + 1 < lines.length ? lines[i + 1].trim() : '';
      if (/^\d{1,3}(\.\d{1,3}){0,4}[.)]?$/.test(asciiDigits(t)) && nx && !/^\d{1,3}(\.\d{1,3}){0,4}[.)]?(\s|$)/.test(asciiDigits(nx))) { joined.push(t + ' ' + nx); i++; }
      else if (/^(प्रथम|द्वितीय|तृतीय|चौथो)$/.test(t) && /^पत्र/.test(nx)) { joined.push(t + ' ' + nx); i++; }
      else joined.push(lines[i]);
    }

    let last = null;                                         // last dotted number seen, e.g. [7, 3]
    for (let i = 0; i < joined.length; i++) {
      const a = asciiDigits(joined[i].trim());
      let m = a.match(/^(\d{1,3}(?:\.\d{1,3})+)[.)]?\s+\S/);
      if (m) { last = m[1].split('.').map(Number); continue; }
      m = a.match(/^(\d{2,4})\s+([A-Z\u0900-\u097F(].*)$/);
      if (m && last && !isExamNoise(m[2])) {
        const L = last.length, want = [];
        want.push(last.slice(0, L - 1).concat(last[L - 1] + 1));              // next sibling   7.3 -> 7.4
        want.push(last.concat(1));                                             // first child    7.3 -> 7.3.1
        if (L >= 3) want.push(last.slice(0, L - 2).concat(last[L - 2] + 1, 1)); // next parent  7.1.4 -> 7.2.1
        if (L >= 2) want.push(last.slice(0, L - 2).concat(last[L - 2] + 1));   // 7.1.4 -> 7.2
        const hit = want.find((w) => w.join('') === m[1]);
        if (hit) {
          const off = joined[i].length - joined[i].trimStart().length;
          joined[i] = joined[i].slice(0, off) + hit.join('.') + ' ' + m[2];
          last = hit;
        }
      }
    }

    const cl = joined.map(classify);
    const strongCount = cl.filter((c) => c.strong).length;
    const structured = strongCount >= 3;
    const lens = cl.filter((c) => c.kind !== 'caps').map((c) => c.raw.length).sort((x, y) => x - y);
    const W = lens.length ? lens[Math.floor(lens.length * 0.9)] : 0;

    // wrapped lines (PDF) -> join with previous line
    const out = [];
    for (let i = 0; i < joined.length; i++) {
      const ln = joined[i].trim(), c = cl[i], prev = out[out.length - 1];
      if (prev && (c.kind === 'plain' || c.kind === 'caps')) {
        const p = prev.text, pc = prev.c;
        const startsLower = /^[a-z(]/.test(ln);
        const open = OPEN_END.test(p);
        let join = false;
        if (c.kind === 'plain') {
          if (open && pc.kind !== 'caps') join = true;
          else if (startsLower && p.length >= 45 && !/[.;।]$/.test(p)) join = true;
          else if (wrapMode && structured && W >= 40 && p.length >= W * 0.82 && !/[.;:।?]$/.test(p) && !c.label && pc.kind !== 'caps' && !pc.ctx && ln.length <= 220) join = true;
          else if (open) join = true;
        }
        if (c.kind === 'caps' && open && !pc.ctx && pc.kind !== 'caps' && pc.kind !== 'colon' && ln.length <= 60) join = true;
        if (pc.ctx && (open || /^(and|or|&)\b/i.test(ln)) && ln.length <= 90 && c.kind !== 'md') join = true;   // wrapped "SECTION (C): A, B\nAND C"
        if (join) {
          prev.text = /[A-Za-z]-$/.test(p) ? p + ln : p + ' ' + ln;
          prev.c = classify(prev.text);
          continue;
        }
      }
      out.push({ text: joined[i], c });
    }
    return { lines: out.map((o) => o.text), structured };
  }

  // ---------------------------------------------------------------- tree
  function buildTree(cls) {
    const rootNode = { kind: 'root', rank: -1, children: [], text: '' };
    const stack = [rootNode];
    const skipped = [];
    let skipRank = null;
    const top = () => stack[stack.length - 1];

    // plain line that is clearly a heading: short, no sentence punctuation, directly followed by list items
    const ITEMISH = new Set(['dec', 'paren', 'roman', 'alpha', 'bullet']);
    const HEAD_PREV_OK = new Set(['bullet', 'alpha', 'roman', 'paren', 'md', 'caps', 'colon', 'UP', 'RU']);
    for (let i = 0; i < cls.length; i++) {
      const c = cls[i], prev = cls[i - 1], next = cls[i + 1];
      if (c.kind !== 'plain' || c.label || c.text.length > 80 || /[.,;]$/.test(c.text) || !next) continue;
      if (next.kind === 'plain' && next.indent >= c.indent + 2) { c.kind = 'phead'; c.rank = 8; c.text = c.raw; continue; }
      if (!ITEMISH.has(next.kind)) continue;
      if (!prev || HEAD_PREV_OK.has(prev.kind) || (prev.kind === 'kw' && prev.ctx) || prev.kind === 'phead') { c.kind = 'phead'; c.rank = 8; c.text = c.raw; }
    }

    const seenKw = new Set();
    for (let i = 0; i < cls.length; i++) {
      let c = cls[i];
      if (c.kind === 'kw' && c.ctx) seenKw.clear();
      else if (c.kind === 'kw' && c.id) {
        const key = c.ctxName + ':' + c.id;
        if (seenKw.has(key)) c = { ...c, kind: 'plain', text: c.raw, rank: undefined, strong: false };
        else seenKw.add(key);
      }
      if (c.kind === 'plain') {
        const t = clean(c.text);
        if (skipRank === null && t.length <= 40 && !c.label && skipHead(t)) { skipped.push(t); skipRank = 8; continue; }
        if (skipRank !== null) continue;
        top().children.push({ ...c, children: [], parent: top() });
        continue;
      }
      let rank = c.rank;
      if (rank == null) {                                   // a), i), bullets: relative to what is above them
        const same = stack.find((n) => n.sig === c.sig);
        rank = same ? same.rank : (top().rank < 0 ? 9 : top().rank + 0.5);
      }
      const title = clean(c.text);
      if (c.kind !== 'bullet' && title.length <= 70 && skipHead(title)) { skipped.push(title); skipRank = rank; continue; }
      if (skipRank !== null) {
        if (c.rank != null && c.rank <= skipRank) skipRank = null; else continue;
      }
      while (stack.length > 1 && top().rank >= rank) stack.pop();
      const node = { ...c, rank, children: [], parent: top() };
      top().children.push(node);
      stack.push(node);
    }
    return { root: rootNode, skipped };
  }

  const structKids = (n) => n.children.filter((k) => k.kind !== 'plain');
  const plainKids = (n) => n.children.filter((k) => k.kind === 'plain');
  const nameOf = (n) => limit(clean(n.text), 120);
  const sentenceLike = (n) => (/[.]$/.test(n.text.trim()) && n.text.length > 60) || clean(n.text).length > 110 || letters(n.text) < 2;
  const isBranch = (n) => (structKids(n).length > 0 || plainKids(n).length >= 2) && !sentenceLike(n);

  function chooseRank(root) {
    const stats = new Map();                                // rank -> {n, strong}
    const ctxStats = new Map();
    (function walk(n) {
      n.children.forEach((c) => {
        if (c.kind !== 'plain') {
          if (isBranch(c)) {
            const m = c.ctx ? ctxStats : stats;
            const s = m.get(c.rank) || { n: 0, strong: !!c.strong };
            s.n++; m.set(c.rank, s);
          }
          walk(c);
        }
      });
    })(root);
    const pick = (m) => {
      const ranks = [...m.keys()].sort((x, y) => x - y);
      for (const strong of [true, false]) {
        const r = ranks.find((k) => m.get(k).strong === strong && m.get(k).n >= 3);
        if (r != null) return r;
      }
      let best = null;
      ranks.forEach((k) => { if (!m.get(k).strong && m.get(k).n < 2) return; if (best == null || m.get(k).n > m.get(best).n || (m.get(k).n === m.get(best).n && m.get(k).strong && !m.get(best).strong)) best = k; });
      return best;
    };
    const r = pick(stats);
    if (r != null) return { rank: r, ctxOnly: false };
    const rc = pick(ctxStats);
    return rc != null ? { rank: rc, ctxOnly: true } : null;
  }

  // ---------------------------------------------------------------- topics
  function ctxLabel(n) {
    const w = (n.text || '').match(/^\(?(\d+)\s*%\)?$/);
    if (n.ctxName === 'Paper') return 'Paper ' + n.id;
    let s = n.ctxName + ' ' + n.id;
    if (w) return s + ' (' + w[1] + '%)';
    const title = clean(n.text);
    return title && !/^\(?\d+\s*(marks?|questions?)/i.test(title) ? s + ': ' + limit(title, 70) : s;
  }

  function groupOf(node) {
    const parts = [];
    for (let p = node.parent; p && p.kind !== 'root'; p = p.parent) {
      if (p.kind === 'plain') continue;
      parts.unshift(p.kind === 'kw' && p.ctx ? ctxLabel(p) : limit(clean(p.text), 60));
    }
    return parts.filter(Boolean).filter((x, i, arr) => x !== arr[i - 1]).join(' · ');
  }

  function topicsOf(S) {
    const out = [];
    const push = (t) => { t = limit(clean(t), 400); if (t.length >= 2 && !isExamNoise(t)) out.push(t); };

    function leafWithText(n, pk, parent) {
      const head = clean(n.text);
      const labelled = pk.some((p) => p.label);
      if (!labelled) {                                      // "Logical Reasoning" + "Verbal Ability, Series, Analogies, ..." -> one topic per item
        const d = pk.map((p) => p.text.trim().replace(/[.;]$/, ',')).join(' ').replace(/,\s*$/, '');
        const parts = splitTop(d, /[,;]/);
        if (head.length <= 45 && parts.length >= 5 && parts.every((x) => x.length <= 50)) { parts.forEach((x) => push(head + ' – ' + x)); return; }
        if (pk.length === 1) { push(head + ': ' + d); return; }
      }
      pk.forEach((p) => {                                   // several lines under one heading: each line is a topic
        let t = clean(p.text);
        if (head && !p.label && t.length < 18) t = head + ' – ' + t;
        push(t);
      });
    }

    function walk(nodes, parent) {
      nodes.forEach((n) => {
        const sk = structKids(n), pk = plainKids(n);
        if (sk.length) {
          pk.filter((p) => p.label).forEach((p) => push(p.text));
          walk(sk, n);
        } else if (pk.length) leafWithText(n, pk, parent);
        else {
          let name = clean(n.text);
          if (parent && parent !== S && name.length < 18) name = clean(parent.text) + ' – ' + name;
          push(name);
        }
      });
    }
    const sk = structKids(S);
    if (sk.length) { plainKids(S).filter((p) => p.label).forEach((p) => push(p.text)); walk(sk, S); }
    else plainKids(S).forEach((p) => splitLeaf(p.text).forEach(push));

    const seen = new Set();
    return out.filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 400);
  }

  // ---------------------------------------------------------------- main
  function parseSyllabus(text, fileName) {
    const prep = prepare(text);
    const lines = prep.lines;
    const stats = { lines: lines.length, skippedSections: [], mode: 'outline' };
    if (!lines.length) return { subjects: [], stats };

    const cls = lines.map(classify);
    const { root: tree, skipped } = buildTree(cls);
    stats.skippedSections = skipped;
    const pickRes = chooseRank(tree);
    let subjects = [];

    if (pickRes) {
      stats.mode = (function () { let strong = false; (function w(n) { n.children.forEach((c) => { if (c.rank === pickRes.rank && c.strong) strong = true; w(c); }); })(tree); return strong ? 'outline' : 'headings'; })();
      (function walk(n) {
        n.children.forEach((c) => {
          if (c.kind === 'plain') return;
          if (c.rank === pickRes.rank && (!c.ctx || pickRes.ctxOnly) && isBranch(c)) {
            subjects.push({ name: nameOf(c), g: groupOf(c), topics: topicsOf(c), nep: DEVA.test(c.text) });
          } else walk(c);
        });
      })(tree);
      subjects = subjects.filter((s) => s.name && s.topics.length);
    }

    if (!subjects.length) {                                 // "Subject: topic; topic; topic" on every line
      const labelled = cls.filter((c) => c.kind === 'plain' && c.label);
      const listy = labelled.filter((c) => { const mm = c.text.match(LABEL_RE); return mm && (/;/.test(mm[2]) || (mm[2].match(/,/g) || []).length >= 2); });
      if (listy.length >= 2 && listy.length >= labelled.length * 0.6) {
        stats.mode = 'labels';
        listy.forEach((c) => {
          const mm = c.text.match(LABEL_RE);
          const topics = splitTop(mm[2], /[;,]/).map((x) => limit(clean(x), 400)).filter((x) => x.length >= 2);
          if (topics.length) subjects.push({ name: limit(clean(mm[1]), 120), g: '', topics, nep: DEVA.test(mm[1]) });
        });
      }
    }
    if (!subjects.length) {                                 // no structure found: one subject, every line a topic
      stats.mode = 'flat';
      const stem = String(fileName || '').replace(/\.[^.]+$/, '').replace(/[_\-]+/g, ' ').trim() || 'Syllabus';
      const topics = [];
      cls.forEach((c) => {
        if (c.ctx && !c.text) return;
        const t = c.kind === 'plain' ? c.text : c.text;
        if (skipHead(clean(t))) return;
        splitLeaf(t).forEach((x) => topics.push(limit(x, 400)));
      });
      const seen = new Set();
      const uniq = topics.filter((x) => { const q = x.toLowerCase(); if (!x || seen.has(q)) return false; seen.add(q); return true; });
      if (uniq.length) subjects.push({ name: stem, g: '', topics: uniq.slice(0, 600), nep: false });
    } else {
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
  if (typeof module !== 'undefined' && module.exports) module.exports = { parseSyllabus, _prepare: prepare, _classify: classify };
})(typeof window !== 'undefined' ? window : globalThis);
