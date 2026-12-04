// Reads a syllabus file (PDF, Word .docx, text, or a photo/scan) in the browser and returns plain text.
// opts: { onProgress(message, percent), signal (AbortSignal), forceOcr }
// Pages that have no text, or text with broken letters, are read with OCR (Tesseract.js, bundled, works offline).
async function readSyllabusFile(file, opts) {
  opts = opts || {};
  const name = file.name, ext = (name.split('.').pop() || '').toLowerCase();
  if (['txt', 'md', 'csv', 'text'].includes(ext)) return { name, text: await file.text() };
  if (ext === 'docx') return { name, text: await readDocx(file) };
  if (ext === 'pdf') return readPdf(file, opts);
  if (OCR_IMAGES.includes(ext) || /^image\//.test(file.type || '')) return readImage(file, opts);
  if (ext === 'doc') throw new Error('Old .doc files aren’t supported. Save as .docx or PDF.');
  throw new Error('Use a PDF, Word (.docx), text file, or a photo of the syllabus.');
}

async function inflateRaw(u8) {
  const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function unzipEntry(buf, wanted) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  let i = u8.length - 22;
  while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error('That doesn’t look like a Word file.');
  const count = dv.getUint16(i + 10, true);
  let p = dv.getUint32(i + 16, true);
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const fl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const fname = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + fl));
    if (fname === wanted) {
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      const data = u8.subarray(start, start + csize);
      if (method === 0) return data;
      if (method === 8) return inflateRaw(data);
      throw new Error('Unsupported Word file.');
    }
    p += 46 + fl + el + cl;
  }
  throw new Error('Couldn’t find the text in that Word file.');
}

async function readDocx(file) {
  const xml = new TextDecoder().decode(await unzipEntry(await file.arrayBuffer(), 'word/document.xml'));
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const out = [];
  for (const p of doc.getElementsByTagNameNS(W, 'p')) {
    let txt = '';
    const walk = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType !== 1) continue;
        if (c.localName === 't') txt += c.textContent;
        else if (c.localName === 'tab' || c.localName === 'br') txt += ' ';
        else walk(c);
      }
    };
    walk(p);
    txt = txt.trim();
    if (!txt) continue;
    const ppr = p.getElementsByTagNameNS(W, 'pPr')[0];
    let style = '', ilvl = null;
    if (ppr) {
      const ps = ppr.getElementsByTagNameNS(W, 'pStyle')[0];
      if (ps) style = ps.getAttributeNS(W, 'val') || '';
      const num = ppr.getElementsByTagNameNS(W, 'numPr')[0];
      if (num) {
        const il = num.getElementsByTagNameNS(W, 'ilvl')[0];
        ilvl = il ? parseInt(il.getAttributeNS(W, 'val') || '0', 10) || 0 : 0;
      }
    }
    const m = style.match(/heading\s*(\d)/i);
    if (m) out.push('#'.repeat(+m[1]) + ' ' + txt);
    else if (/^title$/i.test(style)) out.push('# ' + txt);
    else if (ilvl !== null) out.push('  '.repeat(ilvl) + '- ' + txt);
    else out.push(txt);
  }
  return out.join('\n');
}

// ---------------------------------------------------------------- OCR (offline)
const OCR_IMAGES = ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif'];
const extURL = (p) => (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL ? chrome.runtime.getURL(p) : new URL(p, location.href).href);

// OCR is OFF by default (PDF text is used; scanned pages still fall back to OCR). "Always read PDFs with OCR" is opt-in, and the review screen has a "Build with OCR" retry.
function ocrAlways() { try { return localStorage.getItem('prepexam_ocr') === 'always'; } catch (e) { return false; } }

// Why a page should be read with OCR instead of its own text ('' = the text is fine).
function pageNeedsOcr(s) {
  const letters = (s.match(/[A-Za-z\u0900-\u097F]/g) || []).length;
  if (letters < 25) return 'no-text';                                             // scanned page / picture
  const toks = s.split(/\s+/).filter(Boolean);
  const weird = toks.filter((w) => w.length >= 2 && /[A-Za-z][\]\[|;\\^{}÷@#$%][A-Za-z]/.test(w)).length;
  if (weird >= 8 && weird / toks.length >= 0.05) return 'old-font';               // legacy Nepali fonts (Preeti etc.): "k|yd kq"
  const deva = toks.filter((w) => /[\u0900-\u097F]/.test(w));
  const bad = deva.filter((w) => /\u093e\u093e|\u093f\u093f|\u0941\u0941|\u0947\u0947/.test(w)).length;
  if (bad >= 2 && bad / Math.max(1, deva.length) >= 0.01) return 'broken-nepali'; // wrong matras: "लललिटेड"
  return '';
}

const SHORT_OK = /^(a|an|as|at|be|by|do|go|he|if|in|is|it|me|my|no|of|on|or|so|to|up|us|we|and|the|for|not|are|but|can|all|any|may|per|via|use|set|map|key|its|one|two|six|ten|ip|os|db|ui|ai|ml|it|ict|lan|wan|sql|gps|ram|rom|cpu|api|tcp|udp|dns|osi|xml|html|css|php|cad|erp|iot|b2b)$/i;
function ocrTidy(t) {
  let lines = String(t || '').replace(/\u00a0/g, ' ').replace(/[|¦]+/g, ' ').replace(/_{2,}/g, ' ').replace(/[ \t]+/g, ' ')
    .split('\n').map((l) => l.trim()).filter(Boolean);
  // The English+Nepali reader invents Devanagari "letters" out of specks and borders. If the page is clearly English, drop them.
  const all = lines.join('\n'), lat = (all.match(/[A-Za-z]/g) || []).length, dev = (all.match(/[\u0900-\u097F]/g) || []).length;
  const englishPage = lat >= 40 && dev <= lat * 0.4;
  const HEAD = /^(\d{1,3}(\.\d{1,3}){0,4}[.)]?\s|(unit|paper|part|section|chapter|module|group)\b)/i;
  lines = lines.map((l) => {
    if (englishPage) l = l.replace(/[\u0900-\u097F\u200c\u200d]+/g, ' ').replace(/\s+/g, ' ').trim();
    l = l.replace(/^[\s\-–—~.,;:'"“”‘’`\/\\_*>»«]+(?=\S)/, (m) => m);          // keep for the check below
    const stripped = l.replace(/^[\s\-–—~.,;:'"“”‘’`\/\\_*>»«]+/, '').replace(/^[^\sA-Za-z0-9(\u0900-\u097F]{1,2}\s+(?=\d)/, '');
    if (HEAD.test(stripped)) l = stripped;                                           // "- 1.2 Boolean" -> "1.2 Boolean"
    l = l.replace(/(\s+[._~—'"“”‘’`*^|:;!?,\-]{1,3})+(\s+[A-Za-z]{1,3})*\s*$/, '');  // ". . ag" noise at the end of a line
    if (l.length > 40) {                                                              // "UNIT 1: Geo… of N UNIT 1: Geography…" (a skewed bar read twice)
      const pre = l.replace(/^[^A-Za-z0-9\u0900-\u097F]+/, '').slice(0, 14), at = pre.length >= 12 ? l.indexOf(pre, l.indexOf(pre) + pre.length) : -1;
      if (at > 0) l = l.slice(at);
    }
    const tk = l.split(' '); let k = tk.length;                                       // "Section (A): 50 Marks BL ge ar"
    while (k > 2 && /^[A-Za-z]{1,3}$/.test(tk[k - 1]) && !SHORT_OK.test(tk[k - 1])) k--;
    if (tk.length - k >= 2) l = tk.slice(0, k).join(' ');
    return l.trim();
  });
  return lines.filter((l) => {
    if (!l) return false;
    const toks = l.split(/\s+/), big = toks.some((w) => (w.match(/[A-Za-z0-9\u0900-\u097F]/g) || []).length >= 4);
    if (!big && toks.length >= 2 && toks.join('').length < toks.length * 2.2 + 3 && !HEAD.test(l)) return false;   // "Se , , ee" speckle lines
    return /[A-Za-z0-9\u0900-\u097F]/.test(l);
  }).join('\n');
}

async function createOcr(logger) {
  const mod = await import('../lib/tesseract/tesseract.esm.min.js');
  const T = mod.default || mod;
  return T.createWorker('eng+nep', 1, {
    workerPath: extURL('lib/tesseract/worker.min.js'),
    corePath: extURL('lib/tesseract/tesseract-core-simd-lstm.wasm.js'),
    langPath: extURL('lib/tesseract/lang'),
    workerBlobURL: false, gzip: true, cacheMethod: 'none', logger
  });
}

// White text on a dark bar (very common for headings) is skipped by OCR. Find wide dark bands and invert only that rectangle.
function fixDarkBands(c) {
  try {
    const ctx = c.getContext('2d'), W = c.width, H = c.height;
    const img = ctx.getImageData(0, 0, W, H), d = img.data, step = Math.max(1, Math.floor(W / 400));
    const lum = (i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    const row = new Uint8Array(H), x0 = new Int32Array(H).fill(W), x1 = new Int32Array(H).fill(-1);
    for (let y = 0; y < H; y++) {
      let dk = 0, n = 0;
      for (let x = 0; x < W; x += step) { n++; if (lum((y * W + x) * 4) < 110) { dk++; if (x < x0[y]) x0[y] = x; if (x > x1[y]) x1[y] = x; } }
      row[y] = dk / n >= 0.35 ? 1 : 0;                              // dark over a wide stretch of the row
    }
    for (let y = 0; y < H;) {
      if (!row[y]) { y++; continue; }
      let e = y, gap = 0;                                           // allow small gaps (letters of the text inside the bar)
      while (e < H && (row[e] || gap < 4)) { gap = row[e] ? 0 : gap + 1; e++; }
      e -= gap;
      if (e - y >= 18 && e - y <= H * 0.2) {
        let xa = W, xb = 0;
        for (let r = y; r < e; r++) { if (x0[r] < xa) xa = x0[r]; if (x1[r] > xb) xb = x1[r]; }
        for (let r = y; r < e; r++) for (let x = xa; x <= xb; x++) { const i = (r * W + x) * 4, v = 255 - lum(i) < 110 ? 0 : 255; d[i] = d[i + 1] = d[i + 2] = v; }   // light text on dark -> black on white
      }
      y = e + gap + 1;
    }
    ctx.putImageData(img, 0, 0);
  } catch (e) { /* ignore: OCR still runs on the original */ }
  return c;
}

// Straighten a slightly tilted scan (up to about 3 degrees): the right angle makes the rows of text line up sharply.
function deskew(c) {
  try {
    const k = Math.min(1, 700 / c.width), w = Math.max(1, Math.round(c.width * k)), h = Math.max(1, Math.round(c.height * k));
    const sm = document.createElement('canvas'); sm.width = w; sm.height = h;
    const sx = sm.getContext('2d'); sx.fillStyle = '#fff'; sx.fillRect(0, 0, w, h); sx.drawImage(c, 0, 0, w, h);
    const d = sx.getImageData(0, 0, w, h).data, xs = [], ys = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11 < 150) { xs.push(x); ys.push(y); } }
    if (xs.length < 200) return c;
    let best = 0, bestScore = -1, zeroScore = 0;
    for (let a = -3; a <= 3.001; a += 0.25) {
      const sn = Math.sin(a * Math.PI / 180), bins = new Float32Array(h + w + 8), off = w + 4;
      for (let i = 0; i < xs.length; i++) bins[Math.round(ys[i] + xs[i] * sn) + off]++;
      let sc = 0; for (let i = 1; i < bins.length; i++) { const df = bins[i] - bins[i - 1]; sc += df * df; }
      if (Math.abs(a) < 1e-6) zeroScore = sc;
      if (sc > bestScore) { bestScore = sc; best = a; }
    }
    if (Math.abs(best) < 0.2 || bestScore < zeroScore * 1.03) return c;        // already straight (or no clear winner)
    const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
    const ox = o.getContext('2d'); ox.fillStyle = '#fff'; ox.fillRect(0, 0, o.width, o.height);
    ox.translate(o.width / 2, o.height / 2); ox.rotate(best * Math.PI / 180); ox.drawImage(c, -c.width / 2, -c.height / 2);
    c.width = c.height = 0;
    return o;
  } catch (e) { return c; }
}

async function renderPdfPage(doc, n) {
  const page = await doc.getPage(n);
  const w1 = page.getViewport({ scale: 1 }).width;
  const vp = page.getViewport({ scale: Math.min(4, Math.max(2, 2400 / w1)) });     // about 2400 px wide reads best
  const c = document.createElement('canvas');
  c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: vp }).promise;
  return fixDarkBands(deskew(c));
}

// canvases: array of () => Promise<canvas>. Returns an array of texts (same order).
async function runOcr(makers, opts) {
  const raw = opts.onProgress || (() => {});
  let lastMsg = '', lastPct = -1;
  const report = (msg, pct) => { if (msg === lastMsg && pct === lastPct) return; lastMsg = msg; lastPct = pct; raw(msg, pct); };
  let idx = 0;
  report('Loading the text reader…', 0);
  const worker = await createOcr((m) => {
    if (m && m.status === 'recognizing text') report('Reading page ' + (idx + 1) + ' of ' + makers.length + ' with OCR…', Math.round(((idx + m.progress) / makers.length) * 100));
  });
  const out = [];
  try {
    for (; idx < makers.length; idx++) {
      if (opts.signal && opts.signal.aborted) throw new Error('Cancelled.');
      report('Reading page ' + (idx + 1) + ' of ' + makers.length + ' with OCR…', Math.round((idx / makers.length) * 100));
      const canvas = await makers[idx]();
      const aborted = new Promise((_, rej) => { if (opts.signal) opts.signal.addEventListener('abort', () => { try { worker.terminate(); } catch (e) { /* ignore */ } rej(new Error('Cancelled.')); }, { once: true }); });
      const r = await Promise.race([worker.recognize(canvas), aborted]);
      out.push(ocrTidy(r.data.text));
      canvas.width = canvas.height = 0;                                           // free memory
    }
  } finally {
    try { await worker.terminate(); } catch (e) { /* ignore */ }
  }
  return out;
}

async function readImage(file, opts) {
  const bmp = await createImageBitmap(file);
  const make = async () => {
    const k = bmp.width < 1600 ? 1800 / bmp.width : bmp.width > 3200 ? 3000 / bmp.width : 1;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    return fixDarkBands(deskew(c));
  };
  let texts;
  try { texts = await runOcr([make], opts); }
  catch (e) {
    if (e && e.message === 'Cancelled.') throw e;
    throw new Error('Couldn’t read the text in this picture (' + ((e && e.message) || 'OCR failed') + '). Paste the text instead.');
  }
  if (texts[0].replace(/\s/g, '').length < 20) throw new Error('No text found in this picture. Try a sharper photo or paste the text.');
  return { name: file.name, text: texts[0] + '\f', note: 'Read from a picture with OCR. Check the topics for small spelling mistakes.' };
}

async function readPdf(file, opts) {
  opts = opts || {};
  const always = !!opts.forceOcr || ocrAlways();
  const lib = await import('../lib/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = extURL('lib/pdf.worker.min.mjs');
  let doc;
  try {
    doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  } catch (e) {
    if (e && e.name === 'PasswordException') throw new Error('This PDF is password protected.');
    throw new Error('Couldn’t open this PDF. Try pasting the text instead.');
  }
  const pages = [], need = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent();
    let s = '', lastY = null, lastX = null, lastH = 0;
    for (const it of tc.items) {
      if (!('str' in it)) continue;
      const y = it.transform[5], x = it.transform[4], h = Math.abs(it.transform[3]) || it.height || 10;
      if (lastY !== null && Math.abs(y - lastY) > Math.max(2, Math.min(h, lastH || h) * 0.45)) s += '\n';
      else if (s && !/\s$/.test(s) && it.str && !/^\s/.test(it.str)) {
        const gap = lastX !== null ? x - lastX : 0;                    // wide gap on one line = table column
        s += gap > h * 2.5 ? '   ' : ' ';
      }
      s += it.str;
      if (it.hasEOL) s += '\n';
      lastY = y; lastH = h; lastX = x + (it.width || 0);
    }
    pages.push(s);
    // A page with clean Latin text is read from the PDF itself (exact). OCR stays for scans, broken fonts and Nepali pages.
    const clean = !pageNeedsOcr(s) && !/[\u0900-\u097F]/.test(s);
    if (opts.forceOcr || (always ? !clean : pageNeedsOcr(s))) need.push(n - 1);
  }

  let note = '';
  if (need.length) {
    try {
      const texts = await runOcr(need.map((i) => () => renderPdfPage(doc, i + 1)), opts);
      need.forEach((i, k) => { if (texts[k].replace(/\s/g, '').length >= 10) pages[i] = texts[k]; });
      note = (opts.forceOcr && need.length === pages.length) ? 'Every page was read with OCR. Check the topics for small spelling mistakes.' : need.length === pages.length ? 'Read with OCR (the PDF had no usable text). Check the topics for small spelling mistakes.'
        : 'Pages ' + need.map((i) => i + 1).join(', ') + ' were read with OCR because their text was missing or broken. Check those topics for small spelling mistakes.';
    } catch (e) {
      if (e && e.message === 'Cancelled.') throw e;
      note = 'OCR could not start (' + ((e && e.message) || 'unknown error') + '), so the PDF’s own text is used. Some letters may be wrong.';
    }
  }
  const text = pages.join('\f') + '\f';   // page breaks tell the parser this came from a PDF (wrapped lines, repeating headers)
  if (text.replace(/\s/g, '').length < 20) throw new Error('No readable text found in this PDF. Paste the text instead.');
  return { name: file.name, text, note };
}
