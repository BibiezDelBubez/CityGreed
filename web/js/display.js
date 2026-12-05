/* ---------- scelte di visualizzazione: chi, cosa, filtri, colori (insieme vuoto = nessun filtro) ---------- */
const FILTERS = [
  {id: '#ddNb', chosen: new Set(), all: 'Tutti i quartieri', value: (b) => b.nb,     apply: () => draw()},
  {id: '#ddBt', chosen: new Set(), all: 'Tutti',             value: (b) => b.bt,     apply: () => draw()},
  {id: '#ddBz', chosen: new Set(), all: 'Tutte',             value: (b, i) => i.type, apply: () => draw()}];
const layers = Object.fromEntries(ROLES.map(r => [r.key, true]));
const shown = Object.fromEntries(OWNERS.map(o => [o.key, !o.off]));
const color = Object.fromEntries(OWNERS.map(o => [o.key, o.color]));
const zoneColor = Object.fromEntries(Object.entries(D.zones).map(([k, v]) => [k, v.color]));
const zoneOn = Object.fromEntries(Object.keys(D.zones).map(k => [k, true]));
function visible(b) {
  const i = info(b);
  if (FILTERS.some(f => f.chosen.size && !f.chosen.has(f.value(b, i)))) return {i, prop: null, tenant: null, biz: null};
  const pick = role => layers[role] && i[role] && shown[i[role]] ? i[role] : null;
  return {i, prop: pick('prop'), tenant: pick('tenant'), biz: pick('biz')};
}
