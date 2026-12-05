/* ---------- Rifornimenti, colonne: una sola definizione per tabella, ordinamento, totali ed esportazione ---------- */
const RAW7_LABEL = 'Venduto ultimi 7 giorni', EST_LABEL = 'Stima settimana prossima';   // usate nelle due tabelle e nella spiegazione
const NOT_AVAILABLE = '<span class="note">n.d.</span>';
const orNotAvailable = (v, format) => v === null ? NOT_AVAILABLE : format(v);
const variabilityBadge = cv => {
  if (cv === null) return NOT_AVAILABLE;
  return `<span class="cv ${cv < .12 ? 'ok' : cv < .25 ? 'mid' : 'high'}">${Math.round(cv * 100)}%</span>`;
};
/* opzioni: text (colonna di testo), sum (totale in fondo), orderOnly (solo prodotti da importare), exportOnly (non in tabella),
   format (come si scrive il numero), cell (cella intera), csv (valore esportato) */
const column = (key, label, value, opt = {}) => ({key, label, value, format: fmt, cell: (r, open) => (opt.format || fmt)(value(r), open), ...opt});
const PRODUCT_COLUMNS = [
  column('name',  'Prodotto', r => nm(r.key), {text: true, cell: (r, open) => `${open ? '▾' : '▸'} ${esc(nm(r.key))}`}),
  column('shops', 'Negozi', r => r.shops),
  column('raw7',  RAW7_LABEL, r => r.raw7, {sum: true}),
  column('est',   EST_LABEL, r => r.est, {sum: true}),
  column('delta', 'Stima vs ultimi 7 gg', r => r.delta, {cell: r => deltaText(r.delta), csv: r => percent(r.delta)}),
  column('cv',    'Variabilità', r => r.cv, {cell: r => variabilityBadge(r.cv), csv: r => percent(r.cv)}),
  column('need',  'Fabbisogno', needOf, {sum: true, orderOnly: true}),
  column('stock', 'Scorte oggi', r => r.stock.total, {sum: true}),
  column('order', 'Da ordinare', orderOf, {sum: true, orderOnly: true, format: v => `<b>${fmt(v)}</b>`, csv: orderOf}),
  column('boxSize', 'Pezzi per scatola', boxSizeOf, {format: v => orNotAvailable(v, fmt)}),
  column('boxes', 'Scatole da ordinare', boxesOf, {sum: true, orderOnly: true, format: v => orNotAvailable(v, n => `<b>${fmt(n)}</b>`)}),
  column('code',     'Codice', r => slug(r.key), {exportOnly: true}),
  column('imported', 'Importazione attiva', r => r.imported ? 'sì' : 'no', {exportOnly: true})];
const shopColumns = length => [
  column('name', 'Negozio', s => s.shop.name, {text: true, cell: s => `${esc(s.shop.name)}<br><span class="note">${esc(s.shop.where)}</span>`}),
  column('type', 'Tipo', s => nm(s.shop.type), {text: true, cell: s => bizLabel(s.shop.type)}),
  column('days', 'Giorni di storico', s => s.days, {cell: s => s.days < length ? `<span class="short">${s.days}</span>` : s.days}),
  column('raw7', RAW7_LABEL, s => s.raw7),
  column('est',  EST_LABEL, s => s.est)];
const productColumns = orderable => PRODUCT_COLUMNS.filter(c => !c.exportOnly && (orderable || !c.orderOnly));
