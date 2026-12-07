/* ---------- chi possiede / affitta / gestisce un edificio ---------- */
const ownerKey = id => !id ? null : (state.rivals.get(id) || 'other');
const ownerName = key => !key ? '—' : key === 'me' ? 'Tu' : key === 'other' ? 'Altro rivale' : OWNERS.find(o => o.key === key).name;
const typeOf = r => r.businessTypeName && !r.businessTypeName.endsWith('_empty') ? r.businessTypeName : null;
const isMine = (id, r) => !!r.RentedByPlayer || state.owned.has(id);
function* myBuildings() {   // {id, r, type}: edifici miei con un'attivita'
  for (const [id, r] of state.regs) { const type = typeOf(r); if (type && isMine(id, r)) yield {id, r, type}; }
}
const businessName = i => (i.r && i.r.BusinessName) || '';
const quotedName = i => businessName(i) ? ' “' + esc(businessName(i)) + '”' : '';   // nome dell'attivita' tra virgolette, o niente
function info(b) {
  const id = addrId(b.s, b.n), r = state && state.regs.get(id);
  return r ? regInfo(id, r) : {prop: null, tenant: null, biz: null, type: null, mine: false};
}
function regInfo(id, r) {   // chi possiede il palazzo, chi ci ha il locale, chi gestisce l'attivita'
  const type = typeOf(r);
  const owns = state.owned.has(id), rented = !!r.RentedByPlayer, bo = r.businessOwnerRivalId;
  const prop = owns ? 'me' : ownerKey(r.buildingOwnerRivalId);
  const tenant = rented ? (owns ? null : 'me') : (bo && bo !== r.buildingOwnerRivalId ? ownerKey(bo) : null);
  const biz = !type ? null : (bo && !rented ? ownerKey(bo) : (rented || owns ? 'me' : null));
  return {r, type, mine: isMine(id, r), prop, tenant, biz};
}
