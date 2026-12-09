/* ---------- Prezzi dei rivali, pagina: colonne, filtro, tabella ed esportazione ---------- */
const pricesView = {rival: '', query: '', sortKey: 'rival', dir: 1};
const PRICE_COLUMNS = [
  textColumn('rival', 'Rivale', r => ownerName(r.rival)),
  textColumn('shop', 'Negozio gestito', r => r.shop),
  textColumn('hood', 'Quartiere', r => r.hood),
  textColumn('kind', 'Tipo di attività', r => r.kind),
  textColumn('owner', 'Rivale che possiede l\'edificio', r => ownerName(r.owner)),
  textColumn('good', 'Bene in vendita', r => r.good),
  column('price', 'Prezzo in quel negozio ($)', r => r.price, {format: v => orNotAvailable(v, priceText), csv: r => r.price === null ? '' : priceText(r.price)})];
function priceRows() {
  const q = norm(pricesView.query), by = compareBy(PRICE_COLUMNS.find(c => c.key === pricesView.sortKey), pricesView.dir);
  return rivalPriceRows()
    .filter(r => (!pricesView.rival || r.rival === pricesView.rival) && (!q || norm(r.shop + ' ' + r.kind + ' ' + r.good + ' ' + nm(r.item)).includes(q)))
    .sort((a, b) => by(a, b) || a.shop.localeCompare(b.shop) || a.good.localeCompare(b.good));
}
function renderPrices() {
  const body = $('#pricesBody');
  if (!state) { body.innerHTML = note('Carica un salvataggio per vedere i prezzi dei negozi dei rivali.'); return; }
  const rows = priceRows(), shops = new Set(rows.map(r => r.shop)).size;
  state.priceList = rows;
  body.innerHTML = note(`<b>${rows.length}</b> prezzi in <b>${shops}</b> negozi. Sono i prezzi salvati nel file (giorno <b>${state.day}</b>): cambiano ogni giorno, salva e ricarica per aggiornarli.`)
    + (rows.length ? dataTable({cols: PRICE_COLUMNS, rows, sort: {key: pricesView.sortKey, dir: pricesView.dir}}) : note('Nessun prezzo per questa selezione.', true));
  $$('#pricesBody th[data-sort]').forEach(th => th.onclick = () => {
    const k = th.dataset.sort;
    pricesView.dir = pricesView.sortKey === k ? -pricesView.dir : (k === 'price' ? -1 : 1); pricesView.sortKey = k;
    renderPrices();
  });
}
const exportPrices = () => tableRows(PRICE_COLUMNS, state.priceList);
function bindPrices() {
  $('#prRival').innerHTML = '<option value="">Tutti i rivali</option>' + OWNERS.filter(o => o.key !== 'me').map(o => `<option value="${o.key}">${esc(o.name)}</option>`).join('');
  $('#prRival').onchange = e => { pricesView.rival = e.target.value; renderPrices(); };
  $('#prQ').oninput = e => { pricesView.query = e.target.value; renderPrices(); };
  $('#prCopy').onclick = () => state && copyRows(exportPrices(), $('#prCopy'));
  $('#prCsv').onclick = () => state && saveCsv(exportPrices(), 'prezzi-rivali-giorno-' + state.day + '.csv');
  renderPrices();
}
