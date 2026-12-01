/* ---------- scheda e tooltip dell'edificio ---------- */
function buildingHtml(b) {
  const i = info(b), size = (b.u ? esc(b.u) + ' m² ' : '') + `(${esc(b.z)})`;
  let h = `<b>${esc(addrName(b))}</b><br>${esc(nm(b.nb))} · ${esc(nm(b.bt))}`
    + `<br><span class="note">Posizione: ${esc(whereIs(b))}</span>`
    + `<br>${size} · traffico ${esc(b.tr)}`;
  if (b.u && b.q !== b.u) h += `<br><span class="note">Totale edificio (dato del gioco): ${esc(b.q)} m²</span>`;
  if (!state) return h;
  h += `<br>Proprietario: <b>${esc(ownerName(i.prop))}</b>`;
  if (i.tenant) h += `<br>In affitto a: <b>${esc(ownerName(i.tenant))}</b>`;
  h += i.type
    ? `<br>Attività: <b>${esc(nm(i.type))}</b>${i.r.BusinessName ? ' “' + esc(i.r.BusinessName) + '”' : ''}<br>Gestita da: <b>${esc(ownerName(i.biz))}</b>`
    : '<br>Nessuna attività';
  if (i.r.AvailableForRent) h += '<br><span style="color:#8fd36a">Disponibile in affitto</span>';
  return h;
}
function showTip(ev, b) {
  const t = $('#tip');
  t.innerHTML = buildingHtml(b);
  t.style.display = 'block';
  t.style.left = Math.min(ev.clientX + 14, innerWidth - 290) + 'px';
  t.style.top = Math.min(ev.clientY + 14, innerHeight - 130) + 'px';
}
function card(b) {
  const c = $('#card');
  c.innerHTML = buildingHtml(b) + '<br><button id="cx" class="secondary">Chiudi</button>';
  c.style.display = 'block';
  $('#cx').onclick = () => { c.style.display = 'none'; highlight(null); };
}
/* tooltip al passaggio e scheda al clic: uguali per le sagome e per i tondi delle attivita' */
function bindInfo(node, b) {
  node.addEventListener('mousemove', ev => showTip(ev, b));
  node.addEventListener('mouseleave', () => $('#tip').style.display = 'none');
  node.addEventListener('click', () => { if (!moved) card(b); });
}

/* ---------- menu a scelta multipla ---------- */
function dropdown(id, items, opt) {
  // items: [{key, label, short, checked, color, mark}]  opt: {empty, all, filter, change, recolor}
  const d = $(id);
  d.innerHTML = '<summary></summary><ul></ul>';
  const summary = d.querySelector('summary'), ul = d.querySelector('ul'), boxes = [];
  const chosen = () => boxes.filter(x => x.box.checked);
  const refreshLabel = () => {
    const on = chosen();
    summary.textContent = !on.length ? opt.empty : (!opt.filter && on.length === boxes.length) ? opt.all
      : on.length <= 2 ? on.map(x => x.label).join(', ') : on.length + ' selezionati';
  };
  const emit = () => { refreshLabel(); opt.change(new Set(chosen().map(x => x.key))); };
  const tools = document.createElement('li');
  tools.className = 'tools';
  for (const [text, value] of opt.filter ? [['Azzera', false]] : [['Tutti', true], ['Nessuno', false]]) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'secondary outline'; btn.textContent = text;
    btn.onclick = () => { boxes.forEach(x => x.box.checked = value); emit(); };
    tools.appendChild(btn);
  }
  ul.appendChild(tools);
  for (const it of items) {
    const li = document.createElement('li');
    li.innerHTML = `<label><input type="checkbox" ${it.checked ? 'checked' : ''}>${it.mark || ''}<span>${esc(it.label)}</span></label>`
      + (it.color ? `<input type="color" value="${it.color}" title="Cambia colore">` : '');
    const box = li.querySelector('input[type=checkbox]');
    box.value = it.key; box.onchange = emit;
    boxes.push({key: it.key, label: it.short || it.label, box});
    if (it.color) li.querySelector('input[type=color]').oninput = e => opt.recolor(it.key, e.target.value);
    ul.appendChild(li);
  }
  refreshLabel();
}
const byName = values => [...values].sort((x, y) => nm(x).localeCompare(nm(y)));

function filterMenu(filter, values, mark) {
  const chosen = sel[filter.key];
  for (const v of [...chosen]) if (!values.includes(v)) chosen.delete(v);
  dropdown(filter.id, values.map(v => ({key: v, label: nm(v), checked: chosen.has(v), mark: mark ? mark(v) : ''})),
    {empty: filter.all, filter: true, change: s => { sel[filter.key] = s; draw(); }});
}
function resetFilters() {
  for (const f of FILTERS) {
    sel[f.key].clear();
    $$(f.id + ' input').forEach(i => i.checked = false);
    $(f.id + ' summary').textContent = f.all;
  }
  draw();
}
function buildControls() {
  $('#symbols').innerHTML = Object.entries(IC.svg).map(([n, s]) => `<symbol id="i_${n}" viewBox="0 0 24 24">${s}</symbol>`).join('');
  $$('svg[data-ic]').forEach(s => { s.setAttribute('viewBox', '0 0 24 24'); s.innerHTML = IC.svg[s.dataset.ic]; });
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

/* ---------- tabelle di confronto ---------- */
const NOT_COUNTED_AS_SHOP = ['headquarters', 'warehouse', 'factory'];   // deduzione dal salvataggio, non dato del gioco
function summary() {
  if (!state) return;
  const all = D.buildings.map(b => [b, info(b)]);
  const head = '<tr><th></th>' + SPECIAL.map(s => `<th><span class="dot" style="background:${color[s.key]}"></span>${esc(s.name.split(' ')[0])}</th>`).join('') + '</tr>';
  const count = test => SPECIAL.map(s => all.filter(([b, i]) => test(b, i, s)).length);
  const role = (name, where = () => true) => count((b, i, s) => i[name] === s.key && where(b, i));
  const row = (label, vals) => `<tr><td>${esc(label)}</td>${vals.map(v => `<td>${v || '·'}</td>`).join('')}</tr>`;
  const table = (title, body) => `<h2>${title}</h2><table>${head}${body}</table>`;
  const distinct = f => [...new Set(all.map(f).filter(Boolean))];
  const flag = field => SPECIAL.map(s => state.specials[s.key] ? (state.specials[s.key][field] ? 'SÌ' : 'no') : '?');
  const mineCount = test => all.filter(([, i]) => test(i)).length;
  let h = state.unknown > 0 ? `<div class="err">${state.unknown} rivali principali non identificati.</div>` : '';

  h += table('Stato',
    row('Rivalità attiva', flag('isActive')) + row('Sconfitto', flag('isDefeated')) +
    row('Immobili di proprietà', role('prop')) + row('Locali in affitto', role('tenant')) + row('Attività in totale', role('biz')) +
    row('… in palazzo suo', count((b, i, s) => i.biz === s.key && i.prop === s.key)) +
    row('… in affitto', count((b, i, s) => i.biz === s.key && i.tenant === s.key)));
  h += `<div class="note">Tu: ${mineCount(i => i.prop === 'me')} immobili di proprietà, ${mineCount(i => i.tenant === 'me')} locali in affitto.</div>`;
  h += table('Nel quartiere del rivale',
    row('Sue attività', count((b, i, s) => i.biz === s.key && b.nb === s.nb)) +
    row('Sue proprietà', count((b, i, s) => i.prop === s.key && b.nb === s.nb)) +
    row('Suoi affitti', count((b, i, s) => i.tenant === s.key && b.nb === s.nb)) +
    row('Tue attività', SPECIAL.map(s => {
      const n = all.filter(([b, i]) => b.nb === s.nb && i.mine && i.type && !NOT_COUNTED_AS_SHOP.includes(bizKey(i.type))).length;
      return n > 2 ? `<span class="over2">${n}</span>` : n;
    })));
  h += '<div class="note">“Tue attività” esclude sedi, magazzini e fabbriche. La soglia di 2 viene dalla community; l’esclusione è una deduzione dal tuo salvataggio.</div>';
  h += table('Tuoi affitti nei suoi immobili',
    row('Con attività', count((b, i, s) => i.mine && i.prop === s.key && i.type)) +
    row('Senza attività', count((b, i, s) => i.mine && i.prop === s.key && !i.type)));

  const neighbourhoods = Object.keys(D.zones);
  for (const r of ROLES)
    h += table(r.plural + ' per quartiere', neighbourhoods.map(n => row(nm(n), role(r.key, b => b.nb === n))).join(''));
  const isRival = key => SPECIAL.some(s => s.key === key);
  for (const r of ROLES.slice(0, 2))
    h += table(r.plural + ' per tipo di immobile',
      distinct(([b, i]) => isRival(i[r.key]) && b.bt).map(t => row(nm(t), role(r.key, b => b.bt === t))).join(''));
  const shopTypes = distinct(([, i]) => isRival(i.biz) && i.type);
  const total = t => role('biz', (b, i) => i.type === t).reduce((a, c) => a + c, 0);
  h += table('Attività per tipo', shopTypes.sort((a, b) => total(b) - total(a)).map(t => row(nm(t), role('biz', (b, i) => i.type === t))).join(''));

  const unseen = D.buildings.filter(b => !b.c && (i => isRival(i.prop) || isRival(i.biz))(info(b)));
  if (unseen.length) h += '<div class="note">Contati ma non disegnati (posizione non trovata): ' + unseen.map(b => esc(addrName(b))).join(', ') + '.</div>';
  const known = new Set(D.buildings.map(b => addrId(b.s, b.n))), extra = [...state.regs.keys()].filter(k => !known.has(k)).length;
  if (extra) h += `<div class="err">${extra} indirizzi del salvataggio non esistono nei dati mappa: il gioco è stato aggiornato.</div>`;
  const box = $('#sum');
  box.className = ''; box.innerHTML = h;
}
