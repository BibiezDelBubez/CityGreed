/* ---------- dal salvataggio letto allo stato dell'applicazione ---------- */
const afterSave = [];   // cosa fa ogni pagina dopo aver letto un salvataggio (lo aggiunge il suo main)
let state = null;   // {regs, rivals, specials, owned, day, imports, unknown}: compilato da save.js
function identifyRivals(states, regs) {
  const rivals = new Map(), specials = {};
  for (const s of states) {
    const keys = listItems(s.sentMessageKeys);
    let who = SPECIAL.find(r => keys.some(k => String(k).includes(r.slug)));
    if (!who) {
      const count = {};
      for (const [id, r] of regs) if (r.businessOwnerRivalId === s.rivalId) { const n = (BUILDING.get(id) || {}).nb; count[n] = (count[n] || 0) + 1; }
      const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
      if (top) who = SPECIAL.find(r => r.nb === top[0]);
    }
    if (who) { rivals.set(s.rivalId, who.key); specials[who.key] = s; }
  }
  return {rivals, specials};
}
function applySave(root) {
  const regs = new Map(listItems(root.BuildingRegistrations).map(r => [addrId(r.StreetName, r.StreetNumber), r]));
  const states = listItems(root.specialRivalStates);
  const {rivals, specials} = identifyRivals(states, regs);
  const owned = new Set();
  for (const e of listItems(root.realEstate)) {
    const a = e && e.address;
    if (a) owned.add(addrId(a.streetName, a.streetNumber));
  }
  state = {regs, rivals, specials, owned, day: root.Day, imports: listItems(root.importPartnerships), unknown: states.length - rivals.size};
  afterSave.forEach(f => f());
}
