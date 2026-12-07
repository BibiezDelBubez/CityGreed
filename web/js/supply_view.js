/* ---------- Rifornimenti, scheda: filtro, righe, pagina ---------- */
const listView = {query: '', sortKey: 'order', dir: -1, open: new Set()};   // come e' mostrata la lista
const SUPPLY_FILTER = {id: '#ddSupplyBz', chosen: new Set(), all: 'Tutti i negozi', apply: () => renderSupply()};
const chosenTypes = () => SUPPLY_FILTER.chosen;
function productDetail(r) {
  const parts = [['magazzini', r.stock.warehouse], ['negozi', r.stock.shop], ['sedi e fabbrica', r.stock.other]].filter(p => p[1] > 0);
  return '<table>' + [...r.byType].sort((a, b) => b[1].est - a[1].est).map(([t, v]) =>
    `<tr><td>${bizLabel(t)}</td><td class="num">${v.shops.size} negozi</td><td class="num">${fmt(v.raw7)}</td><td class="num">${fmt(v.est)}</td></tr>`).join('') + '</table>'
    + `<div class="note">${parts.length ? 'Scorte: ' + parts.map(([k, v]) => `${k} ${fmt(v)}`).join(' · ') : 'Nessuna scorta'}</div>`;
}
function productRows(m) {
  const q = norm(listView.query), by = compareBy(PRODUCT_COLUMNS.find(c => c.key === listView.sortKey), listView.dir);
  return m.rows.filter(r => !q || norm(nm(r.key)).includes(q) || norm(r.key).includes(q))
    .sort((a, b) => by(a, b) || nm(a.key).localeCompare(nm(b.key)));
}
function spaceNote(rows) {   // quanto spazio occupano, in scatole, i prodotti da ordinare
  const total = sum(rows.map(r => boxesOf(r) ?? 0)), unknown = rows.filter(r => boxesOf(r) === null).length;
  return note(`Spazio: <b>${fmt(total)}</b> scatole da ordinare, cioè almeno ${fmt(Math.ceil(total / PALLET_SHELF_BOXES))} scaffali per pallet (${PALLET_SHELF_BOXES} scatole ciascuno) oppure ${fmt(Math.ceil(total / STORAGE_SHELF_BOXES))} scaffali di magazzino (${STORAGE_SHELF_BOXES} scatole ciascuno).`
    + (unknown ? ` ${unknown} prodotti di cui non conosco la scatola non sono contati.` : ''), unknown > 0);
}
function renderSupply() {
  const body = $('#supplyBody');
  if (!state) { body.innerHTML = note('Carica un salvataggio per vedere i consumi dei tuoi negozi.'); return; }
  const m = computeSupply(chosenTypes()), list = productRows(m), short = m.shops.filter(s => s.days < m.length), {imports} = m;
  state.supplyList = list;
  const table = (rows, orderable) => dataTable({cols: productColumns(orderable), rows, sort: {key: listView.sortKey, dir: listView.dir}, open: listView.open, sub: productDetail});
  const ordered = list.filter(r => r.imported), others = list.filter(r => !r.imported);
  let h = m.last - m.week < 6 ? note(`Lo storico è di soli ${m.last - m.week + 1} giorni: le somme sono parziali e la stima poco affidabile.`, true) : '';
  h += note(`<b>${m.shops.length}</b> negozi · ultimi 7 giorni completi: giorni <b>${m.week}–${m.last}</b> · storico disponibile: ${m.history} giorni · ${m.complete} giorni con tutti i negozi aperti usati per la variabilità`);
  h += imports.nextDay === null
    ? note('Nessuna importazione attiva: le scorte sono sottratte per intero, senza il consumo fino alla prossima consegna.', true)
    : note(`Prossima consegna delle importazioni: giorno <b>${imports.nextDay}</b> (tra ${imports.daysTo} giorni). Dalle scorte tolgo il consumo previsto fino ad allora.${chosenTypes().size ? ' Con il filtro per tipo di negozio le scorte dei magazzini non sono contate.' : ''}`);
  if (short.length) h += note(`${short.length} negozi hanno meno di ${m.length} giorni di storico (${short.map(s => esc(s.shop.name)).join(', ')}): per loro la stima usa i giorni che ci sono.`, true);
  h += '<h2>Da importare</h2>' + (ordered.length ? spaceNote(ordered) + table(ordered, true)
    : note('Nessun prodotto da ordinare per questa selezione: i negozi scelti vendono solo servizi (ingressi, biglietti, tariffe) o prodotti senza importazione attiva.'));
  if (others.length) h += `<h2>Senza importazione attiva</h2>${note('Venduti dai tuoi negozi ma senza un ordine di importazione attivo: li fabbrichi tu o li compri all\'ingrosso. Non entrano nel totale da ordinare.')}${table(others, false)}`;
  h += `<h2>Per negozio</h2>${dataTable({cols: shopColumns(m.length), rows: [...m.shops].sort((a, b) => b.est - a.est)})}${explanation(m)}`;
  body.innerHTML = h;
  $$('#supplyBody th[data-sort]').forEach(th => th.onclick = () => {
    const k = th.dataset.sort;
    listView.dir = listView.sortKey === k ? -listView.dir : (k === 'name' ? 1 : -1); listView.sortKey = k;
    renderSupply();
  });
  $$('#supplyBody tr.p').forEach(tr => tr.onclick = () => {
    const k = tr.dataset.k;
    listView.open.has(k) ? listView.open.delete(k) : listView.open.add(k);
    renderSupply();
  });
}
function refreshSupply() {   // dopo aver letto un salvataggio
  filterMenu(SUPPLY_FILTER, state ? byName(new Set(myShops().map(s => s.type))) : [], v => svgIcon(bizIcon(v)));
  renderSupply();
}
function bindSupply() {
  const inputs = {'#supDays': e => supply.days = +e.target.value, '#supBase': e => supply.base = e.target.value,
    '#supMargin': e => supply.margin = Math.max(0, +e.target.value || 0), '#supServices': e => supply.services = e.target.checked,
    '#supStock': e => supply.useStock = e.target.checked, '#supQ': e => listView.query = e.target.value};
  for (const [id, set] of Object.entries(inputs)) $(id).oninput = e => { set(e); renderSupply(); };
  $('#supCopy').onclick = copySupply;
  $('#supCsv').onclick = downloadSupply;
  refreshSupply();
}
