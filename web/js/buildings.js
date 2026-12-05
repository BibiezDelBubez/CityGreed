/* ---------- edifici e segnaposto sulla mappa, evidenziazione ---------- */
function mountSymbols() {   // i segnaposto sulla mappa usano le icone come simboli riutilizzabili
  $('#symbols').innerHTML = Object.entries(IC.svg).map(([n, s]) => `<symbol id="i_${n}" viewBox="0 0 24 24">${s}</symbol>`).join('');
}
const SHAPES = [];   // [edificio, sagoma, righe-affitto]
let highlightRing = null;   // anello pulsante attorno all'edificio evidenziato
const HIGHLIGHT = {fill: 'none', stroke: STYLE.highlight, 'stroke-width': 3};
const ink = hex => { const n = parseInt(hex.slice(1), 16), lum = .299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255); return lum > 140 ? '#10131a' : '#ffffff'; };
function patterns() {
  const d = $('#defs');
  d.textContent = '';
  for (const o of OWNERS) {
    const p = el('pattern', {id: 'h_' + o.key, patternUnits: 'userSpaceOnUse', width: 6, height: 6, patternTransform: `${counterScale()} rotate(45)`}, d);
    el('rect', {width: 3, height: 6, fill: color[o.key]}, p);
  }
}
function buildShapes() {
  const g = $('#gb');
  for (const b of D.buildings) {
    if (!b.c) continue;
    const shape = el('path', {d: path(b.p), fill: STYLE.building, stroke: STYLE.outline, 'stroke-width': .7, ...CRISP}, g);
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
function paintBuildings() {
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
      el('use', {href: '#i_' + bizIcon(v.i.type), x: -s / 2, y: -s / 2, width: s, height: s, fill: 'none', stroke: ink(color[v.biz]), 'stroke-width': 2.2, ...ROUND}, m);
    }
  }
}
function highlight(b) {
  const g = $('#gh');
  g.textContent = ''; highlightRing = null;
  if (!b || !b.c) return;
  el('path', {d: path(b.p), ...HIGHLIGHT, ...CRISP, ...ROUND}, g);
  const c = b.m || b.c, at = el('g', {transform: `translate(${c[0]} ${Y(c[1])})`}, g);
  highlightRing = el('g', {}, at);
  el('circle', {class: 'ring', r: 26, ...HIGHLIGHT}, highlightRing);
  highlightRing.setAttribute('transform', counterScale());
}
function showBuilding(b) {
  highlight(b); card(b);
  if (!b.c) return;
  const xs = b.p.flat().map(p => p[0]), zs = b.p.flat().map(p => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const h = Math.max(70, (Math.max(...xs) - Math.min(...xs)) / 2 + 35, (Math.max(...zs) - Math.min(...zs)) / 2 + 35);
  fit(cx - h, cz - h, cx + h, cz + h);
}
