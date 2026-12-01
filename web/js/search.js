/* ---------- ricerca di un indirizzo ---------- */
const MAX_HITS = 8;
function searchHits(words) {
  const num = words.find(w => /^\d+$/.test(w)), hits = [];
  for (const b of D.buildings) {
    const i = info(b), text = norm([addrName(b), i.r && i.r.BusinessName, nm(b.bt), i.type && nm(i.type)].filter(Boolean).join(' '));
    if (words.every(w => text.includes(w))) hits.push([num && String(b.n) === num ? 0 : 1, b]);
  }
  return hits.sort((a, b) => a[0] - b[0] || addrName(a[1]).localeCompare(addrName(b[1]), 'en', {numeric: true})).map(h => h[1]);
}
function resultItem(html, onclick, building) {
  const li = document.createElement('li');
  li.innerHTML = html;
  if (onclick) li.onclick = onclick; else li.style.cursor = 'default';
  li._b = building;
  return li;
}
function search() {
  const words = norm($('#q').value).split(/\s+/).filter(Boolean), box = $('#found');
  if (!words.length) { box.hidden = true; return; }
  const hits = searchHits(words);
  box.textContent = '';
  if (!hits.length) box.appendChild(resultItem('Nessun indirizzo trovato'));
  for (const b of hits.slice(0, MAX_HITS)) {
    const i = info(b), biz = i.type ? ' · ' + esc(nm(i.type)) + (i.r.BusinessName ? ' “' + esc(i.r.BusinessName) + '”' : '') : '';
    const li = resultItem(`<b>${esc(addrName(b))}</b><small>${esc(nm(b.nb))} · ${esc(nm(b.bt))}${biz}</small>`, () => { box.hidden = true; showBuilding(b); }, b);
    if (!b.c) li.className = 'nopos';
    box.appendChild(li);
  }
  if (hits.length > MAX_HITS) box.appendChild(resultItem(`<small>altri ${hits.length - MAX_HITS} risultati: scrivi di più</small>`));
  box.hidden = false;
}
function bindSearch() {
  const q = $('#q'), box = $('#found');
  q.addEventListener('input', search);
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const li = [...box.children].find(x => x._b); if (li) { box.hidden = true; showBuilding(li._b); } }
    if (e.key === 'Escape') { q.value = ''; box.hidden = true; highlight(null); }
  });
  document.addEventListener('click', e => { if (!e.target.closest('#q,#found')) box.hidden = true; });
}
