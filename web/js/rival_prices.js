/* ---------- Prezzi dei rivali, dati: cosa vende ogni negozio dei rivali e a che prezzo (letto dal salvataggio) ---------- */
/* Beni in vendita di un negozio: l'elenco `cachedAvailableProducts` del gioco, ciascuno con il prezzo salvato in `retailPrices`
   (prezzo null se manca). Se l'elenco e' vuoto valgono tutti i prezzi salvati. */
function shopGoods(r) {
  const prices = new Map(listItems(r.retailPrices).map(p => [p.itemName, p.price]));
  const sold = listItems(r.cachedAvailableProducts);
  return (sold.length ? sold : [...prices.keys()]).map(item => ({item, price: prices.has(item) ? prices.get(item) : null}));
}
/* Una riga per bene di ogni negozio gestito da un rivale: {rival, shop, hood, kind, owner, item, good, price}. */
function rivalPriceRows() {
  const rows = [];
  for (const [id, r] of state.regs) {
    const i = regInfo(id, r);
    if (!isShopType(i.type) || !i.biz || i.biz === 'me') continue;
    const b = BUILDING.get(id), shop = (r.BusinessName ? r.BusinessName + ' — ' : '') + (b ? addrName(b) : id);
    for (const g of shopGoods(r)) rows.push({rival: i.biz, shop, hood: b ? nm(b.nb) : '', kind: nameEn(i.type), owner: i.prop, item: g.item, good: nameEn(g.item), price: g.price});
  }
  return rows;
}
