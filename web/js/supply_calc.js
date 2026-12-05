/* ---------- Rifornimenti, calcolo: quanto consumano i miei negozi e quanto ordinare (nessun HTML qui) ---------- */
/* Ingressi, biglietti e tariffe sono servizi. «cupofcoffee» finisce in «fee» ma e' una tazza di caffe'. */
const SERVICE = /(covercharge|ticket)$|(?<!of)fee$/;
const HALF_LIFE = 7;                            // giorni dopo i quali un dato pesa la meta'
const supply = {days: 14, base: 'robust', margin: 10, services: false, useStock: true};   // parametri scelti dall'utente
function computeSupply(types) {
  const all = myShops(), last = state.day - 1, oldest = all.length ? Math.min(...all.flatMap(s => [...s.days.keys()])) : last;
  const first = Math.max(last - supply.days + 1, oldest), week = Math.max(last - 6, oldest);
  const goods = k => supply.services || !SERVICE.test(k);

  const totals = new Map();   // il peso dei giorni si stima su tutti i miei negozi e sulla sola merce
  for (const s of all) for (const [d, sold] of s.days)
    totals.set(d, (totals.get(d) || 0) + sum([...sold].filter(([k]) => !SERVICE.test(k)).map(([, v]) => v)));
  const factor = weekdayFactors(totals);

  const shops = all.filter(s => !types.size || types.has(s.type));
  const window = Array.from({length: last - first + 1}, (_, i) => first + i);
  const complete = window.filter(d => shops.every(s => s.days.has(d)));   // giorni in cui tutti i negozi scelti c'erano
  const rows = new Map(), shopRows = [];

  for (const s of shops) {
    const mine = {shop: s, raw7: 0, est: 0, days: window.filter(d => s.days.has(d)).length};
    const items = new Set(window.flatMap(d => [...(s.days.get(d) || new Map()).keys()]).filter(goods));
    for (const k of items) {
      const points = [];
      let raw7 = 0;
      for (const d of window) {
        const sold = s.days.get(d);
        if (!sold) continue;
        const v = sold.get(k) || 0;
        points.push({day: d, v: v / factor[d % CYCLE]});
        if (d >= week) raw7 += v;
      }
      const {weekly, clipped} = weeklyEstimate(points, last, HALF_LIFE);
      const row = rows.get(k) || {key: k, raw7: 0, est: 0, clipped: 0, byType: new Map(), chain: new Map()};
      row.raw7 += raw7; row.est += weekly; row.clipped += clipped;
      const t = row.byType.get(s.type) || {shops: new Set(), raw7: 0, est: 0};
      t.shops.add(s.id); t.raw7 += raw7; t.est += weekly;
      row.byType.set(s.type, t);
      for (const p of points) if (complete.includes(p.day)) row.chain.set(p.day, (row.chain.get(p.day) || 0) + p.v);
      rows.set(k, row);
      mine.raw7 += raw7; mine.est += weekly;
    }
    shopRows.push(mine);
  }
  const stock = stockMap(types), imports = importInfo(), noStock = emptyStock();
  const list = [...rows.values()].map(r => ({
    ...r, shops: new Set([...r.byType.values()].flatMap(t => [...t.shops])).size,
    delta: r.raw7 > 0 ? r.est / r.raw7 - 1 : null,
    cv: variability(complete.map(d => r.chain.get(d) || 0)),
    stock: stock.get(r.key) || noStock, imported: imports.items.has(r.key), wait: imports.daysTo || 0}));
  return {rows: list, shops: shopRows, factor, complete: complete.length, first, last, week, length: window.length, imports,
          history: all.length ? Math.max(...all.map(s => s.days.size)) : 0};
}
/* Fabbisogno = consumo atteso + margine. Da ordinare = fabbisogno meno le scorte che resteranno alla prossima consegna
   (scorte di oggi meno il consumo dei giorni che mancano). */
const baseOf = r => supply.base === 'robust' ? r.est : r.raw7;
const needOf = r => Math.ceil(baseOf(r) * (1 + supply.margin / 100));
const orderOf = r => supply.useStock ? Math.max(0, needOf(r) - Math.ceil(Math.max(0, r.stock.total - baseOf(r) / CYCLE * r.wait))) : needOf(r);
/* Scatole: il gioco ordina e conserva a scatole intere. Pezzi per scatola da data/box_sizes.json (D.boxes); capienza degli scaffali dai testi di aiuto del gioco. */
const PALLET_SHELF_BOXES = 60, STORAGE_SHELF_BOXES = 16;
const boxSizeOf = r => D.boxes[slug(r.key)] ?? null;
const boxesOf = r => boxSizeOf(r) ? Math.ceil(orderOf(r) / boxSizeOf(r)) : null;   // null = misura della scatola sconosciuta
