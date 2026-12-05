/* ---------- tabelle di confronto ---------- */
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
      const n = all.filter(([b, i]) => b.nb === s.nb && i.mine && isShopType(i.type)).length;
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
