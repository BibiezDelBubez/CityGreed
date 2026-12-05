/* ---------- la mappa come disegno SVG: coordinate, tratti, zoom, spostamento, ridisegno ---------- */
const svg = $('#map'), view = {k: 1, x: 0, y: 0};
let moved = false, drag = null, frame = 0, lastDrawnK = 0;
const Y = z => -z;                                   // nord in alto
const path = rings => rings.map(r => 'M' + r.map(p => p[0] + ' ' + Y(p[1])).join('L') + 'Z').join('');
const CRISP = {'vector-effect': 'non-scaling-stroke'};          // tratto sottile a qualsiasi zoom
const ROUND = {'stroke-linecap': 'round', 'stroke-linejoin': 'round'};
const counterScale = () => `scale(${1 / view.k})`;               // annulla lo zoom: i segni restano della stessa grandezza
function applyView() {
  $('#view').setAttribute('transform', `translate(${view.x} ${view.y}) scale(${view.k})`);
  if (highlightRing) highlightRing.setAttribute('transform', counterScale());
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
function draw() { drawZones(); streetLabels(); patterns(); paintBuildings(); }   // ridisegna tutti gli strati
