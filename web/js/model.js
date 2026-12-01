/* ---------- chi possiede / affitta / gestisce un edificio ---------- */
const ownerKey = id => !id ? null : (state.rivals.get(id) || 'other');

function info(b) {
  const id = addrId(b.s, b.n), r = state && state.regs.get(id);
  if (!r) return {prop: null, tenant: null, biz: null, type: null, mine: false};
  const type = r.businessTypeName && !r.businessTypeName.endsWith('_empty') ? r.businessTypeName : null;
  const owns = state.owned.has(id), rented = !!r.RentedByPlayer, bo = r.businessOwnerRivalId;
  const prop = owns ? 'me' : ownerKey(r.buildingOwnerRivalId);
  const tenant = rented ? (owns ? null : 'me') : (bo && bo !== r.buildingOwnerRivalId ? ownerKey(bo) : null);
  const biz = !type ? null : (bo && !rented ? ownerKey(bo) : (rented || owns ? 'me' : null));
  return {r, type, mine: rented || owns, prop, tenant, biz};
}

/* ---------- filtri (insieme vuoto = nessun filtro) ---------- */
const FILTERS = [
  {id: '#ddNb', key: 'nb', all: 'Tutti i quartieri', value: (b) => b.nb},
  {id: '#ddBt', key: 'bt', all: 'Tutti',             value: (b) => b.bt},
  {id: '#ddBz', key: 'bz', all: 'Tutte',             value: (b, i) => i.type}];
const sel = Object.fromEntries(FILTERS.map(f => [f.key, new Set()]));
const layers = Object.fromEntries(ROLES.map(r => [r.key, true]));

function visible(b) {
  const i = info(b);
  if (FILTERS.some(f => sel[f.key].size && !sel[f.key].has(f.value(b, i)))) return {i, prop: null, tenant: null, biz: null};
  const pick = role => layers[role] && i[role] && shown[i[role]] ? i[role] : null;
  return {i, prop: pick('prop'), tenant: pick('tenant'), biz: pick('biz')};
}

/* ---------- dove si trova: strade e avenue che lo racchiudono ---------- */
const NUMBERED_STREET = /^\d+(st|nd|rd|th) (Avenue|Street)$/;
const NEAR_LABEL = 260;   // m
function whereIs(b) {
  const c = b.c;
  if (!c) return '';
  const nearest = {};
  for (const [name, x, z] of D.labels) {
    if (!NUMBERED_STREET.test(name)) continue;
    const avenue = /Avenue/.test(name), d = avenue ? Math.abs(x - c[0]) : Math.abs(z - c[1]);
    if (d > NEAR_LABEL) continue;
    const k = name + avenue;
    if (!nearest[k] || d < nearest[k].d) nearest[k] = {name, avenue, d, v: avenue ? z : x};
  }
  const around = avenue => {
    const list = Object.values(nearest).filter(o => o.avenue === avenue), at = avenue ? c[1] : c[0];
    const below = list.filter(o => o.v <= at).sort((a, b) => b.v - a.v)[0], above = list.filter(o => o.v > at).sort((a, b) => a.v - b.v)[0];
    const names = [below, above].filter(Boolean).map(o => o.name);
    return names.length === 2 ? 'tra ' + names.join(' e ') : names.length ? 'vicino a ' + names[0] : '';
  };
  return [around(true), around(false)].filter(Boolean).join(' · ');
}
