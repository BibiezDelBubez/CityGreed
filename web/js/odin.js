/* ---------- lettore del salvataggio: gzip + formato binario Odin ---------- */
/* Gli elenchi del salvataggio sono nodi {$items: [...]}; un campo assente vale un elenco vuoto. */
const listItems = node => (node && node.$items) || [];

function parseSave(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), types = {};
  let p = 0;
  const utf16 = new TextDecoder('utf-16le');
  const byte = () => u8[p++];
  const int = () => { const v = dv.getInt32(p, true); p += 4; return v; };
  const skip = n => { p += n; };
  const READ = {   // codice base della voce -> [lettura, byte]
    15: () => dv.getInt8(p), 19: () => dv.getInt16(p, true), 21: () => dv.getUint16(p, true),
    25: () => dv.getUint32(p, true), 27: () => Number(dv.getBigInt64(p, true)),
    29: () => Number(dv.getBigUint64(p, true)), 31: () => dv.getFloat32(p, true), 33: () => dv.getFloat64(p, true)};
  const SIZE = {15: 1, 19: 2, 21: 2, 25: 4, 27: 8, 29: 8, 31: 4, 33: 8};
  function str() {
    const wide = byte(), n = int();
    if (wide > 1 || n < 0) throw new Error('formato non riconosciuto');
    let s = '';
    if (wide === 1) { s = utf16.decode(u8.subarray(p, p + 2 * n)); skip(2 * n); }
    else { for (let i = 0; i < n; i++) s += String.fromCharCode(u8[p + i]); skip(n); }
    return s;
  }
  function type() {
    const e = byte();
    if (e === 47) { const i = int(); return types[i] = str(); }
    if (e === 48) return types[int()];
    if (e === 46) return null;
    throw new Error('tipo sconosciuto');
  }
  function entry() {
    const e = byte();
    if (e === 5 || e === 7 || e === 49) return [e, null, null];
    if (e === 6) { skip(8); return [e, null, null]; }
    if (e === 8) { const n = int(), size = int(); skip(n * size); return [e, null, null]; }
    const named = e % 2 === 1, name = named ? str() : null, base = named ? e : e - 1;
    let v;
    if (base === 1 || base === 3) { type(); if (base === 1) skip(4); v = body(); }
    else if (base === 9 || base === 11 || base === 23) v = int();
    else if (base === 13 || base === 35 || base === 41) { skip(16); v = null; }
    else if (base === 17) v = byte();
    else if (READ[base]) { v = READ[base](); skip(SIZE[base]); }
    else if (base === 37) { skip(2); v = null; }
    else if (base === 39) v = str();
    else if (base === 43) v = !!byte();
    else if (base === 45) v = null;
    else throw new Error('voce sconosciuta ' + e + ' alla posizione ' + p);
    return [e, name, v];
  }
  function body() {
    const node = {};
    for (;;) {
      if (p >= u8.length) throw new Error('file troncato');
      const [e, name, v] = entry();
      if (e === 5) return node;
      if (e === 6) {
        const items = [];
        for (;;) { const [e2, , v2] = entry(); if (e2 === 7) break; items.push(v2); }
        node.$items = items;
      } else if (e !== 8 && name !== null) node[name] = v;
    }
  }
  return entry()[2];
}
