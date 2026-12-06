/* ---------- Blackjack, spiegazione delle regole usate ---------- */
const READ_FROM_GAME = 'letto dai file del gioco', MY_GUESS = 'ipotesi mia';
const RULE_LINES = [   // chiavi di D.rules da cui dipende la riga (per dire se e' letta o ipotizzata; nessuna = regola fissa del gioco) e testo
  {keys: ['cards'], text: () => 'Un solo mazzo da 52 carte (4 per valore; 10, J, Q e K valgono tutte 10), rimescolato a ogni mano. Il gioco pesca a caso tra le carte non ancora in mano, quindi le carte che inserisci cambiano le probabilità.'},
  {keys: ['dealerStandsOn'], text: r => `Il banco pesca finché ha ${r.dealerStandsOn - 1} o meno e si ferma su ogni ${r.dealerStandsOn}, anche morbido (asso contato 11).`},
  {keys: [], text: () => 'Il banco riceve la seconda carta solo quando tocca a lui: non controlla il blackjack prima. Se con due carte fa 21 perdi anche con un 21 fatto con più carte.'},
  {keys: ['winPays'], text: r => `Vittoria: paga ${r.winPays}:1. Pareggio: ti torna la puntata.`},
  {keys: ['blackjackPays'], text: r => `Blackjack tuo (21 con le prime due carte): paga ${comma(r.blackjackPays)}:1, salvo che la carta che pesca il banco gli dia 21 (pareggio).`},
  {keys: [], text: () => 'Le scelte sono solo Carta, Stai, Arrenditi e Assicurazione: nel gioco non ci sono raddoppio né divisione.'},
  {keys: ['surrenderReturns'], text: r => `Resa: restituisce ${r.surrenderReturns * 100}% della puntata. C'è solo alla prima mossa e sparisce dopo l'assicurazione.`},
  {keys: ['insuranceCost', 'insuranceRefund'], text: r => `Assicurazione: solo con un asso scoperto, alla prima mossa. Costa ${r.insuranceCost * 100}% della puntata; se il banco fa blackjack ti restituisce ${r.insuranceRefund * 100}% della puntata (la puntata intera), altrimenti è persa.`}];
function blackjackHelp(rules) {
  const where = keys => keys.every(k => rules.status[k] === 'letto') ? READ_FROM_GAME : MY_GUESS;
  return `<details class="how"><summary>Regole usate</summary>
    <p>Il calcolo è esatto: considera ogni carta che può uscire dal mazzo rimasto, scegliendo a ogni passo la mossa migliore. Il valore atteso è il guadagno medio in percentuale della puntata (positivo = in media guadagni).</p>
    <ul>${RULE_LINES.map(l => `<li>${l.text(rules)} <span class="note">(${where(l.keys)})</span></li>`).join('')}</ul>
    ${note('Con queste regole il banco ha sempre un vantaggio sul lungo periodo: la pagina indica la mossa che perde meno, non una vincita sicura. Il blackjack di questo gioco è diverso da quello dei casinò reali, quindi la strategia base che si trova online non vale.', true)}</details>`;
}
