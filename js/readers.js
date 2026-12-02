// Reads a syllabus file (PDF, Word .docx, text) in the browser and returns plain text.
async function readSyllabusFile(file) {
  const name = file.name, ext = (name.split('.').pop() || '').toLowerCase();
  if (['txt', 'md', 'csv', 'text'].includes(ext)) return { name, text: await file.text() };
  if (ext === 'docx') return { name, text: await readDocx(file) };
  if (ext === 'pdf') return { name, text: await readPdf(file) };
  if (ext === 'doc') throw new Error('Old .doc files aren’t supported. Save as .docx or PDF.');
  throw new Error('Use a PDF, Word (.docx) or text file.');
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

async function readPdf(file) {
  const lib = await import('../lib/pdf.min.mjs');
  const isExt = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL;
  lib.GlobalWorkerOptions.workerSrc = isExt ? chrome.runtime.getURL('lib/pdf.worker.min.mjs') : new URL('lib/pdf.worker.min.mjs', location.href).href;
  let doc;
  try {
    doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  } catch (e) {
    if (e && e.name === 'PasswordException') throw new Error('This PDF is password protected.');
    throw new Error('Couldn’t open this PDF. Try pasting the text instead.');
  }
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const tc = await (await doc.getPage(n)).getTextContent();
    let s = '', lastY = null;
    for (const it of tc.items) {
      if (!('str' in it)) continue;
      const y = it.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 3) s += '\n';
      else if (s && !/\s$/.test(s) && it.str && !/^\s/.test(it.str)) s += ' ';
      s += it.str;
      if (it.hasEOL) s += '\n';
      lastY = y;
    }
    pages.push(s);
  }
  const text = pages.join('\f');
  if (text.replace(/\s/g, '').length < 20) throw new Error('No readable text in this PDF (it may be a scan). Paste the text instead.');
  return text;
}
