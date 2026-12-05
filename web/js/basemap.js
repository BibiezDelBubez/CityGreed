/* ---------- sfondo della mappa: terra, strade, nomi, quartieri ---------- */
function drawBase() {
  const g = $('#gbg');
  for (const k of BACKGROUND_ORDER)
    el('path', {d: (D.bg[k] || []).map(path).join(' '), fill: STYLE.background[k], 'fill-rule': 'evenodd'}, g);
  const labels = el('g', {id: 'gstreets'}, g);
  for (const [name, x, z, angle, secondary] of D.labels) {
    const t = el('text', {x, y: Y(z), class: 'sl', 'data-sec': secondary, 'dominant-baseline': 'central'}, labels);
    t.textContent = name.toUpperCase();
    t.setAttribute('transform', `rotate(${angle} ${x} ${Y(z)})`);
  }
}
function streetLabels() {
  const k = view.k, size = Math.min(8, 11 / k);
  for (const s of $$('#gstreets text')) {
    s.setAttribute('font-size', size);
    s.style.display = (k < .55 || (s.dataset.sec === '1' && k < 1.15)) ? 'none' : '';
  }
}
function drawZones() {
  const g = $('#gzone'), t = $('#gt'), k = view.k;
  g.textContent = ''; t.textContent = '';
  for (const [nb, z] of Object.entries(D.zones)) {
    const [x0, z0, x1, z1] = z.box;
    if (zoneOn[nb]) el('rect', {x: x0, y: Y(z1), width: x1 - x0, height: z1 - z0, fill: zoneColor[nb], 'fill-opacity': .16, stroke: zoneColor[nb], 'stroke-width': 2.5, ...CRISP}, g);
    if (k >= 1.3) continue;
    const cx = nb.endsWith('thehamptons') ? -3000 : (x0 + x1) / 2, cy = Y(z1) + 22 / k, f = Math.min(1, Math.max(.62, k / .8));
    const label = (text, y, size) => { const e = el('text', {x: cx, y, class: 'zl', 'font-size': size * f / k, 'stroke-width': 3 / k}, t); e.textContent = text; return e; };
    label(nm(nb), cy, 14);
    const rival = SPECIAL.find(s => s.nb === nb);
    if (rival) label(rival.name, cy + 15 * f / k, 11).style.fill = color[rival.key];
  }
}
