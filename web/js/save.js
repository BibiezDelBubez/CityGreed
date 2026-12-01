/* ---------- lettore del salvataggio: gzip + formato binario Odin ---------- */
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

async function loadFile(file) {
  const box = $('#info');
  box.className = ''; box.textContent = 'Leggo ' + file.name + '…';
  try {
    const stream = file.stream().pipeThrough(new DecompressionStream('gzip'));
    const root = parseSave(await new Response(stream).arrayBuffer());
    if (!root || !root.BuildingRegistrations) throw new Error('non sembra un salvataggio di Big Ambitions');
    apply(root);
    box.innerHTML = '<b>' + esc(root.SaveGameName || file.name) + '</b> · giorno ' + esc(root.Day) + ' · build ' + esc(root.buildNumberAtLastSave) +
      '<br>Dopo aver salvato in gioco, trascina di nuovo il file.';
  } catch (err) { box.className = 'err'; box.textContent = 'Non riesco a leggere il file: ' + err.message; }
}

/* rivali principali: dal nome nei messaggi, altrimenti dal quartiere in cui hanno piu' attivita' */
function identifyRivals(states, regs) {
  const nbOf = new Map(D.buildings.map(b => [addrId(b.s, b.n), b.nb]));
  const rivals = new Map(), specials = {};
  for (const s of states) {
    const keys = (s.sentMessageKeys && s.sentMessageKeys.$items) || [];
    let who = SPECIAL.find(r => keys.some(k => String(k).includes(r.slug)));
    if (!who) {
      const count = {};
      for (const [id, r] of regs) if (r.businessOwnerRivalId === s.rivalId) { const n = nbOf.get(id); count[n] = (count[n] || 0) + 1; }
      const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
      if (top) who = SPECIAL.find(r => r.nb === top[0]);
    }
    if (who) { rivals.set(s.rivalId, who.key); specials[who.key] = s; }
  }
  return {rivals, specials};
}

function apply(root) {
  const regs = new Map(root.BuildingRegistrations.$items.map(r => [addrId(r.StreetName, r.StreetNumber), r]));
  const states = (root.specialRivalStates && root.specialRivalStates.$items) || [];
  const {rivals, specials} = identifyRivals(states, regs);
  const owned = new Set();
  for (const e of (root.realEstate && root.realEstate.$items) || []) {
    const a = e && e.address;
    if (a) owned.add(addrId(a.streetName, a.streetNumber));
  }
  state = {regs, rivals, specials, owned, unknown: states.length - rivals.size};
  fillFilters(); draw(); summary();
}
