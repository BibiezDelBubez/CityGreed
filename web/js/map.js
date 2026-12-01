/* ---------- vista: zoom e spostamento ---------- */
const svg = $('#map'), view = {k: 1, x: 0, y: 0};
let moved = false, drag = null, frame = 0, lastDrawnK = 0, highlightRing = null;
const SHAPES = [];   // [edificio, sagoma, righe-affitto]

function applyView() {
  $('#view').setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k})`);
  if (highlightRing) highlightRing.setAttribute('transform', `scale(${1 / view.k})`);
  streetLabels();
  if (Math.abs(Math.log(view.k / (lastDrawnK || 1e-9))) > .08 && !frame)
    frame = requestAnimationFrame(() => { frame = 0; lastDrawnK = view.k; draw(); });
}
function fit(x0, z0, x1, z1) {
  const w = svg.clientWidth, h = svg.clientHeight;
  view.k = Math.min(w / (x1 - x0), h / (z1 - z0)) * .95;
  view.x = w / 2 - view.k * (x0 + x1) / 2;
  view.y = h / 2 - view.k * Y((z0 + z1) / 2);
  lastDrawnK = 0;
  applyView();
}
function bindPanning() {
  $$('#zoom button').forEach(b => b.onclick = () => fit(...AREAS[b.dataset.z]));
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const r = svg.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    const k = Math.max(.12, Math.min(12, view.k * Math.exp(-e.deltaY * .0015))), f = k / view.k;
    view.x = mx - (mx - view.x) * f; view.y = my - (my - view.y) * f; view.k = k;
    applyView();
  }, {passive: false});
  svg.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, vx: view.x, vy: view.y}; moved = false; });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; svg.classList.add('drag'); }
    if (moved) { view.x = drag.vx + dx; view.y = drag.vy + dy; applyView(); }
  });
  addEventListener('pointerup', () => { drag = null; svg.classList.remove('drag'); });
}

/* ---------- sfondo, quartieri, nomi delle strade ---------- */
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
const zoneColor = Object.fromEntries(Object.entries(D.zones).map(([k, v]) => [k, v.color]));
const zoneOn = Object.fromEntries(Object.keys(D.zones).map(k => [k, true]));
function drawZones() {
  const g = $('#gzone'), t = $('#gt'), k = view.k;
  g.textContent = ''; t.textContent = '';
  for (const [nb, z] of Object.entries(D.zones)) {
    const [x0, z0, x1, z1] = z.box;
    if (zoneOn[nb]) el('rect', {x: x0, y: Y(z1), width: x1 - x0, height: z1 - z0, fill: zoneColor[nb], 'fill-opacity': .16, stroke: zoneColor[nb], 'stroke-width': 2.5, 'vector-effect': 'non-scaling-stroke'}, g);
    if (k >= 1.3) continue;
    const cx = nb.endsWith('thehamptons') ? -3000 : (x0 + x1) / 2, cy = Y(z1) + 22 / k, f = Math.min(1, Math.max(.62, k / .8));
    const label = (text, y, size) => { const e = el('text', {x: cx, y, class: 'zl', 'font-size': size * f / k, 'stroke-width': 3 / k}, t); e.textContent = text; return e; };
    label(nm(nb), cy, 14);
    const rival = SPECIAL.find(s => s.nb === nb);
    if (rival) label(rival.name, cy + 15 * f / k, 11).style.fill = color[rival.key];
  }
}
function patterns() {
  const d = $('#defs');
  d.textContent = '';
  for (const o of OWNERS) {
    const p = el('pattern', {id: 'h_' + o.key, patternUnits: 'userSpaceOnUse', width: 6, height: 6, patternTransform: `scale(${1 / view.k}) rotate(45)`}, d);
    el('rect', {width: 3, height: 6, fill: color[o.key]}, p);
  }
}

/* ---------- edifici e segnaposto ---------- */
const ink = hex => { const n = parseInt(hex.slice(1), 16), lum = .299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255); return lum > 140 ? '#10131a' : '#ffffff'; };

function buildShapes() {
  const g = $('#gb');
  for (const b of D.buildings) {
    if (!b.c) continue;
    const shape = el('path', {d: path(b.p), fill: STYLE.building, stroke: STYLE.outline, 'stroke-width': .7, 'vector-effect': 'non-scaling-stroke'}, g);
    bindInfo(shape, b);
    SHAPES.push([b, shape, el('path', {d: path(b.p), fill: 'none', 'pointer-events': 'none'}, g)]);
  }
}
function markerPosition(b, radius) {
  let [px, pz] = b.c;
  if (b.m) {
    const dx = b.m[0] - px, dz = b.m[1] - pz, d = Math.hypot(dx, dz);
    if (d > 0) { const s = Math.min(1, (radius + .5) / d); px += dx * s; pz += dz * s; }
  }
  return [px, pz];
}
function draw() {
  drawZones(); streetLabels(); patterns();
  const markers = $('#gm'), k = view.k, r = Math.max(3.4, Math.min(8, 4.6 / k));
  markers.textContent = '';
  for (const [b, shape, stripes] of SHAPES) {
    const v = visible(b);
    shape.setAttribute('fill', v.prop ? color[v.prop] : STYLE.building);
    shape.setAttribute('stroke', v.tenant ? color[v.tenant] : STYLE.outline);
    shape.setAttribute('stroke-width', v.tenant ? 1.5 : .7);
    stripes.setAttribute('fill', v.tenant ? `url(#h_${v.tenant})` : 'none');
    if (!v.biz || !v.i.type) continue;
    const [px, pz] = markerPosition(b, r);
    const m = el('g', {transform: `translate(${px} ${Y(pz)})`}, markers);
    bindInfo(m, b);
    el('circle', {r, fill: color[v.biz], stroke: '#000', 'stroke-width': r * .18}, m);
    if (k * r >= 7) {
      const s = r * 1.35;
      el('use', {href: '#i_' + bizIcon(v.i.type), x: -s / 2, y: -s / 2, width: s, height: s, fill: 'none', stroke: ink(color[v.biz]), 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'}, m);
    }
  }
}

/* ---------- evidenziazione di un edificio ---------- */
function highlight(b) {
  const g = $('#gh');
  g.textContent = ''; highlightRing = null;
  if (!b || !b.c) return;
  el('path', {d: path(b.p), fill: 'none', stroke: STYLE.highlight, 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round'}, g);
  const c = b.m || b.c, at = el('g', {transform: `translate(${c[0]} ${Y(c[1])})`}, g);
  highlightRing = el('g', {}, at);
  el('circle', {class: 'ring', r: 26, fill: 'none', stroke: STYLE.highlight, 'stroke-width': 3}, highlightRing);
  highlightRing.setAttribute('transform', `scale(${1 / view.k})`);
}
function showBuilding(b) {
  highlight(b); card(b);
  if (!b.c) return;
  const xs = b.p.flat().map(p => p[0]), zs = b.p.flat().map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const h = Math.max(70, (Math.max(...xs) - Math.min(...xs)) / 2 + 35, (Math.max(...zs) - Math.min(...zs)) / 2 + 35);
  fit(cx - h, cz - h, cx + h, cz + h);
}
