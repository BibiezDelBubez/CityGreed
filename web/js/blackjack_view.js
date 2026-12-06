/* ---------- Blackjack, pagina: carte inserite e consiglio ---------- */
const bj = {up: null, cards: []};   // carta scoperta del banco e tue carte
const cardName = v => v === 1 ? 'A' : String(v);
const MOVE_NAMES = {hit: 'Carta', stand: 'Stai', surrender: 'Arrenditi'};
const cardPad = who => `<div class="pad">${CARD_VALUES.map(v => `<button type="button" class="secondary" data-who="${who}" data-v="${v}">${cardName(v)}</button>`).join('')}</div>`;
const verdict = (text, tone) => `<div class="verdict ${tone}">${text}</div>`;
const handName = a => `${a.score}${a.soft ? ' morbido' : ''}`;

function adviceRows(a) {   // le mosse con il loro valore atteso, la migliore per prima
  const rows = a.options.map(o => ({key: o.key, name: MOVE_NAMES[o.key], ev: o.ev}));
  if (a.insurance) rows.push({key: 'insurance', name: `Assicurazione, poi ${MOVE_NAMES[a.insurance.then].toLowerCase()}`, ev: a.insurance.ev});
  return rows.sort((x, y) => y.ev - x.ev);
}
function adviceTable(rows) {
  return dataTable({rows, cols: [
    {key: 'name', label: 'Mossa', text: true, cell: r => r === rows[0] ? `<b>${r.name} ◀</b>` : r.name},
    {key: 'ev', label: 'Valore atteso', cell: r => signedPercent(r.ev)}]});
}
function adviceHtml(a) {
  if (a.status === 'wait') return note('Scegli la carta scoperta del banco e poi le tue carte (almeno due).');
  if (a.status === 'invalid') return note('Hai inserito più carte uguali di quante ne ha il mazzo (4 per valore, 16 con valore 10): controlla le carte.', true);
  if (a.status === 'bust') return verdict(`Sballato con ${a.score}`, 'bad') + note('La mano è persa. Premi «Nuova mano».');
  if (a.status === 'blackjack') return verdict('Blackjack: non devi scegliere', 'good') + note(`Paga ${comma(D.rules.blackjackPays)}:1, salvo pareggio se il banco pesca un altro 21. Valore atteso ${signedPercent(a.ev)}.`);
  const rows = adviceRows(a), top = rows[0];
  const move = top.key === 'insurance' ? `Compra l'assicurazione, poi ${MOVE_NAMES[a.insurance.then].toLowerCase()}` : top.name;
  const head = a.status === 'forced' ? verdict(`Hai 21: il gioco passa da solo al banco`, 'good') : verdict(move, 'good');
  return head + note(`Hai ${handName(a)} contro ${cardName(bj.up)} del banco.`) + adviceTable(rows);
}
function renderBlackjack() {
  $('#bjMine').innerHTML = bj.cards.map((v, i) => `<button type="button" class="chip" data-rm="${i}" title="Togli questa carta">${cardName(v)}</button>`).join('');
  $$('#bjDealerPad button').forEach(b => b.classList.toggle('contrast', +b.dataset.v === bj.up));
  $('#bjAdvice').innerHTML = adviceHtml(advise(D.rules, bj.up, bj.cards));
}
const BJ_CLICKS = [   // cosa fa ogni pulsante della pagina
  [b => b.dataset.who === 'up', b => bj.up = bj.up === +b.dataset.v ? null : +b.dataset.v],
  [b => b.dataset.who === 'mine', b => bj.cards.push(+b.dataset.v)],
  [b => 'rm' in b.dataset, b => bj.cards.splice(+b.dataset.rm, 1)],
  [b => b.id === 'bjNew', () => { bj.up = null; bj.cards = []; }]];
function bindBlackjack() {
  $('#bjDealerPad').innerHTML = cardPad('up');
  $('#bjMinePad').innerHTML = cardPad('mine');
  $('#bjHelp').innerHTML = blackjackHelp(D.rules);
  $('#blackjack').onclick = e => {
    const b = e.target.closest('button'), click = b && BJ_CLICKS.find(c => c[0](b));
    if (click) { click[1](b); renderBlackjack(); }
  };
}
