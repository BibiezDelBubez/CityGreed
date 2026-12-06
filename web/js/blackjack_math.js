/* ---------- Blackjack: calcolo esatto (senza DOM) ----------
   Le carte sono valori da 1 a 10 (1 = asso, 10 = 10, J, Q, K). Ogni valore e' per 1 di puntata, con la puntata gia' tolta
   come fa il gioco: vincere vale +1, perdere -1. Le regole (mazzo, pagamenti, 17 del banco) arrivano come `rules` (D.rules). */
const CARD_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const handScore = h => h.sum + (h.ace && h.sum <= 11 ? 10 : 0);   // come il gioco: l'asso vale 11 finche' non fa sballare
const addCard = (h, v) => ({sum: h.sum + v, ace: h.ace || v === 1, n: h.n + 1});
const handOf = cards => cards.reduce(addCard, {sum: 0, ace: false, n: 0});
const isSoft = h => h.ace && h.sum <= 11;

function remainingDeck(rules, known) {   // carte ancora nel mazzo, o null se ne hai inserite piu' di quante ne ha
  const counts = [0, ...CARD_VALUES.map(v => rules.cards[v])];
  for (const v of known) if (--counts[v] < 0) return null;
  return counts;
}

function dealerOutcomes(rules, counts, up) {   // probabilita' di ogni esito del banco, dato il mazzo rimasto
  const out = {blackjack: 0, bust: 0, at: new Array(22).fill(0)};
  const total = counts.reduce((a, b) => a + b, 0);
  const walk = (h, n, p) => {
    const s = handScore(h);
    if (h.n >= 2) {
      if (h.n === 2 && s === 21) { out.blackjack += p; return; }   // 21 con due carte: blackjack del banco
      if (s >= rules.dealerStandsOn) { s > 21 ? out.bust += p : out.at[s] += p; return; }
    }
    for (const v of CARD_VALUES) if (counts[v]) {
      const q = p * counts[v] / n;
      counts[v]--; walk(addCard(h, v), n - 1, q); counts[v]++;
    }
  };
  walk(addCard(handOf([]), up), total, 1);
  return out;
}

function insuranceNet(rules, o) { return -rules.insuranceCost + o.blackjack * rules.insuranceRefund; }   // media dell'assicurazione

function standValue(rules, counts, score, up, insured) {
  const o = dealerOutcomes(rules, counts, up);
  let ev = -o.blackjack + o.bust * rules.winPays;
  for (let s = rules.dealerStandsOn; s <= 21; s++) ev += o.at[s] * (score > s ? rules.winPays : score === s ? 0 : -1);
  return insured ? ev + insuranceNet(rules, o) : ev;
}

/* Migliore valore di una mano che puo' ancora scegliere tra carta e stai (dopo la prima mossa non ci sono altre scelte). */
function playerValues(rules, up, h0, counts) {
  const memo = new Map();
  const bust = insured => -1 - (insured ? rules.insuranceCost : 0);   // sballi: il banco non gioca, l'assicurazione e' persa
  const stand = (h, insured) => standValue(rules, counts, handScore(h), up, insured);
  const hit = (h, insured) => {
    const total = counts.reduce((a, b) => a + b, 0);
    let ev = 0;
    for (const v of CARD_VALUES) if (counts[v]) {
      const p = counts[v] / total;
      counts[v]--; ev += p * after(addCard(h, v), insured); counts[v]++;
    }
    return ev;
  };
  const after = (h, insured) => {   // valore di una mano appena pescata: a 21 il gioco ferma da solo
    const s = handScore(h);
    if (s > 21) return bust(insured);
    const key = counts.join(',') + insured;
    if (!memo.has(key)) memo.set(key, s === 21 ? stand(h, insured) : Math.max(stand(h, insured), hit(h, insured)));
    return memo.get(key);
  };
  return {stand, hit, after};
}

/* Consiglio per una mano: `up` e' la carta scoperta del banco, `cards` le tue carte. */
function advise(rules, up, cards) {
  if (!up || cards.length < 2) return {status: 'wait'};
  const counts = remainingDeck(rules, [up, ...cards]);
  if (!counts) return {status: 'invalid'};
  const h = handOf(cards), score = handScore(h), first = cards.length === 2;
  if (score > 21) return {status: 'bust', score, ev: -1};
  if (first && score === 21) return {status: 'blackjack', score, ev: (1 - dealerOutcomes(rules, counts, up).blackjack) * rules.blackjackPays};
  const play = playerValues(rules, up, h, counts), options = [{key: 'stand', ev: play.stand(h, false)}];
  if (score < 21) options.push({key: 'hit', ev: play.hit(h, false)});
  if (first) options.push({key: 'surrender', ev: -rules.surrenderReturns});
  options.sort((a, b) => b.ev - a.ev);
  const result = {status: score === 21 ? 'forced' : 'ok', score, soft: isSoft(h), options, best: options[0].key};
  if (first && up === 1) {   // l'assicurazione si compra solo con un asso scoperto, alla prima mossa; dopo non resta la resa
    const insured = [{key: 'stand', ev: play.stand(h, true)}, {key: 'hit', ev: play.hit(h, true)}].sort((a, b) => b.ev - a.ev);
    result.insurance = {ev: insured[0].ev, then: insured[0].key, take: insured[0].ev > options[0].ev};
  }
  return result;
}
