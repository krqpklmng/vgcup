/* Reads one sheet of an .xlsx file in the browser, no library: an .xlsx is a zip of XML files.
   shortcut: cell text only (dates come out as numbers, no zip64 or passwords), enough for a Google Sheets / Excel list. */

async function unzip(buf) {
  const v = new DataView(buf), dec = new TextDecoder();
  let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('This is not an .xlsx file.');
  const files = {};
  for (let n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); n--;) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), len = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true);
    const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true);
    files[dec.decode(new Uint8Array(buf, p + 46, len))] = { method, data: new Uint8Array(buf, start, size) };
    p += 46 + len + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async name => {
    const f = files[name];
    if (!f) return null;
    const s = new Blob([f.data]).stream();
    const xml = await new Response(f.method ? s.pipeThrough(new DecompressionStream('deflate-raw')) : s).text();
    return new DOMParser().parseFromString(xml, 'application/xml');
  };
}

const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)];
const text = node => all(node, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

/** file: File/Blob. Returns the named sheet (the first sheet when no name is given) as rows of cell texts; blank rows keep their place. */
export async function readSheet(file, sheetName) {
  const xml = await unzip(await file.arrayBuffer());
  const book = await xml('xl/workbook.xml'), rels = await xml('xl/_rels/workbook.xml.rels');
  if (!book || !rels) throw new Error('This is not an .xlsx file.');
  const sheet = sheetName == null ? all(book, 'sheet')[0] : all(book, 'sheet').find(s => s.getAttribute('name') === sheetName);
  if (!sheet) throw new Error(`The file has no sheet named “${sheetName}”.`);
  const rid = [...sheet.attributes].find(a => a.localName === 'id' && a.prefix).value;
  const target = all(rels, 'Relationship').find(r => r.getAttribute('Id') === rid).getAttribute('Target');
  const doc = await xml(target.startsWith('/') ? target.slice(1) : 'xl/' + target), ss = await xml('xl/sharedStrings.xml');
  const strings = ss ? all(ss, 'si').map(text) : [], rows = [];
  for (const r of all(doc, 'row')) {
    const out = rows[r.getAttribute('r') - 1] = [];
    for (const c of all(r, 'c')) {
      const col = [...c.getAttribute('r').replace(/\d/g, '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const v = all(c, 'v')[0]?.textContent ?? '', t = c.getAttribute('t');
      out[col] = t === 's' ? strings[v] : t === 'inlineStr' ? text(c) : v;
    }
  }
  return Array.from(rows, r => r || []);
}
