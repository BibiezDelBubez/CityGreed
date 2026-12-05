/* ---------- i controlli della mappa ---------- */
function resetFilters() {
  for (const f of FILTERS) {
    f.chosen.clear();
    $$(f.id + ' input').forEach(i => i.checked = false);
    $(f.id + ' summary').textContent = f.all;
  }
  draw();
}
function buildControls() {
  dropdown('#ddOwners', OWNERS.map(o => ({key: o.key, label: o.name, short: o.key === 'me' ? o.name : o.name.split(' ')[0], checked: shown[o.key], color: color[o.key]})),
    {empty: 'Nessuno', all: 'Tutti', change: s => { for (const o of OWNERS) shown[o.key] = s.has(o.key); draw(); },
     recolor: (k, c) => { color[k] = c; draw(); summary(); }});
  dropdown('#ddLayers', ROLES.map(r => ({key: r.key, label: r.layer, checked: true, mark: `<i class="${r.mark}"></i>`})),
    {empty: 'Niente', all: 'Tutto', change: s => { for (const k in layers) layers[k] = s.has(k); draw(); }});
  filterMenu(FILTERS[0], byName(Object.keys(D.zones)));
  filterMenu(FILTERS[1], byName(new Set(D.buildings.map(b => b.bt))));
  filterMenu(FILTERS[2], []);
  dropdown('#ddZones', Object.keys(D.zones).map(k => ({key: k, label: nm(k), checked: true, color: zoneColor[k]})),
    {empty: 'Nessuna', all: 'Tutte', change: s => { for (const k in zoneOn) zoneOn[k] = s.has(k); drawZones(); },
     recolor: (k, c) => { zoneColor[k] = c; drawZones(); }});
  $('#reset').onclick = resetFilters;
}
function fillFilters() {   // dopo aver letto un salvataggio: tipi di attivita' presenti
  const types = byName(new Set(D.buildings.map(b => info(b).type).filter(Boolean)));
  filterMenu(FILTERS[2], types, v => svgIcon(bizIcon(v)));
  $('#legend').innerHTML = types.map(k => `<div>${svgIcon(bizIcon(k))}<span>${esc(nm(k))}</span></div>`).join('');
}
