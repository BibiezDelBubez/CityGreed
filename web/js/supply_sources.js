/* ---------- Rifornimenti, dati: cosa leggere dal salvataggio (negozi con lo storico, scorte, importazioni) ---------- */
/* Scorte: quantita' dentro ogni edificio mio (scaffali, magazzini, sedi, fabbrica). Con un filtro per tipo contano solo i negozi
   scelti: le scorte dei magazzini non si possono attribuire a un tipo di negozio. */
const emptyStock = () => ({total: 0, warehouse: 0, shop: 0, other: 0});   // scorte per luogo: magazzini, negozi, il resto
function myShops() {
  const shops = [];
  for (const {id, r, type} of myBuildings()) {
    if (!isShopType(type)) continue;
    const days = new Map();
    for (const e of listItems(r.orderHistory)) {
      if (e.dayNumber >= state.day) continue;   // il giorno in corso e' incompleto
      const sold = new Map();
      for (const it of listItems(e.itemSales)) sold.set(it.itemName, (sold.get(it.itemName) || 0) + it.amountSold);
      days.set(e.dayNumber, sold);
    }
    const b = BUILDING.get(id);
    if (days.size) shops.push({id, type, days, name: r.BusinessName || (b ? addrName(b) : id), where: b ? addrName(b) : id});
  }
  return shops;
}
function stockMap(types) {
  const stock = new Map();
  for (const {r, type} of myBuildings()) {
    if (types.size && !types.has(type)) continue;
    const kind = type.endsWith('_warehouse') ? 'warehouse' : isShopType(type) ? 'shop' : 'other';
    for (const entry of listItems(r.itemInstances))
      for (const c of listItems(entry.$v && entry.$v.cargoInstances)) {
        const s = stock.get(c.itemName) || emptyStock();
        s.total += c.amount; s[kind] += c.amount;
        stock.set(c.itemName, s);
      }
  }
  return stock;
}
/* Importazioni: prodotti con un ordine attivo e giorno della prossima consegna. */
function importInfo() {
  const items = new Set();
  let next = null;
  for (const p of state.imports) {
    if (!p.isActive) continue;
    if (p.nextDeliveryDay >= state.day) next = next === null ? p.nextDeliveryDay : Math.min(next, p.nextDeliveryDay);
    for (const pr of listItems(p.products)) if (pr.amount > 0) items.add(pr.itemName);
  }
  return {items, nextDay: next, daysTo: next === null ? null : next - state.day};
}
