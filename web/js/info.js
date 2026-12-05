/* ---------- scheda e tooltip dell'edificio ---------- */
const buildingKind = b => `${esc(nm(b.nb))} · ${esc(nm(b.bt))}`;   // quartiere · tipo di immobile
function buildingHtml(b) {
  const i = info(b), size = (b.u ? esc(b.u) + ' m² ' : '') + `(${esc(b.z)})`;
  let h = `<b>${esc(addrName(b))}</b><br>${buildingKind(b)}`
    + `<br><span class="note">Posizione: ${esc(whereIs(b))}</span>`
    + `<br>${size} · traffico ${esc(b.tr)}`;
  if (b.u && b.q !== b.u) h += `<br><span class="note">Totale edificio (dato del gioco): ${esc(b.q)} m²</span>`;
  if (!state) return h;
  h += `<br>Proprietario: <b>${esc(ownerName(i.prop))}</b>`;
  if (i.tenant) h += `<br>In affitto a: <b>${esc(ownerName(i.tenant))}</b>`;
  h += i.type
    ? `<br>Attività: <b>${esc(nm(i.type))}</b>${quotedName(i)}<br>Gestita da: <b>${esc(ownerName(i.biz))}</b>`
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
