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
function closeDropdownsOnOutsideClick() {
  document.addEventListener('click', e => $$('details.dropdown[open]').forEach(d => { if (!d.contains(e.target)) d.removeAttribute('open'); }));
}
const byName = values => [...values].sort((x, y) => nm(x).localeCompare(nm(y)));
function filterMenu(filter, values, mark) {
  const chosen = filter.chosen;
  for (const v of [...chosen]) if (!values.includes(v)) chosen.delete(v);
  dropdown(filter.id, values.map(v => ({key: v, label: nm(v), checked: chosen.has(v), mark: mark ? mark(v) : ''})),
    {empty: filter.all, filter: true, change: s => { filter.chosen = s; filter.apply(); }});
}
