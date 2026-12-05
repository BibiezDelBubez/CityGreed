/* ---------- Rifornimenti, spiegazione del calcolo ---------- */
function explanation(m) {
  return `<details class="how"><summary>Come è calcolato</summary>
    <p><b>${RAW7_LABEL}</b>: somma esatta delle unità vendute dal giorno ${m.week} al ${m.last}. Il giorno in corso è escluso perché incompleto.</p>
    <p><b>${EST_LABEL}</b>: per ogni negozio e prodotto si parte dalle vendite giornaliere degli ultimi ${supply.days} giorni.
    1) Si divide ogni giorno per il peso del suo giorno del ciclo (nel tuo salvataggio: ${m.factor.map((f, i) => `${i}: ${f.toFixed(2)}`).join(' · ')}), così un fine settimana forte non gonfia la stima.
    2) Gli estremi oltre 3 scarti robusti dalla mediana (filtro di Hampel) vengono riportati al limite: ne sono stati corretti ${sum(m.rows.map(r => r.clipped))}.
    3) Si fa la media pesando di più i giorni recenti (un giorno di ${HALF_LIFE} giorni fa pesa la metà di ieri).
    4) Con almeno ${TREND_MIN_DAYS} giorni di storico si aggiunge metà della tendenza (pendenza robusta di Theil-Sen) proiettata a metà della settimana prossima: senza, quando le vendite crescono la stima resta indietro.
    5) Si moltiplica per 7.</p>
    <p><b>Fabbisogno</b> = stima (o somma degli ultimi 7 giorni, se la scegli) più il margine. <b>Da ordinare</b> = fabbisogno meno le scorte che resteranno alla prossima consegna: scorte di oggi (scaffali, magazzini, sedi e fabbrica) meno il consumo giornaliero previsto per i giorni che mancano. Senza la spunta sulle scorte è uguale al fabbisogno.</p>
    <p><b>Variabilità</b>: scarto diviso media delle vendite giornaliere della catena, già corrette per il giorno del ciclo. Sotto 12% stabile, sopra 25% da guardare con sospetto.</p>
    <p><b>Quanto è affidabile</b>: ho simulato di trovarmi una settimana prima su due tuoi salvataggi diversi e di prevedere la settimana dopo. L'errore medio per prodotto (pesato sulle quantità) è stato dell'8–13% e la stima restava comunque il 6–9% sotto il reale, perché in entrambi i casi la catena stava crescendo. È la ragione del margine predefinito del 10%. La prova ha un solo punto di partenza per salvataggio: è un'indicazione, non una garanzia.</p>
    <p><b>Limite noto</b>: le vendite sono un minimo della domanda. Se uno scaffale si svuota a metà giornata, il consumo vero è più alto.</p>
    ${note(`Ingressi, biglietti e tariffe sono servizi e non si ordinano: li riconosco dal nome del prodotto e ora sono ${supply.services ? 'inclusi' : 'esclusi'}. Sedi, magazzini e fabbrica non vendono al pubblico, quindi non compaiono tra i negozi. Il calcolo delle scorte e la distinzione tra prodotti importati e non seguono le idee di <a href="https://github.com/PeterHartwieg/big-copilot" target="_blank" rel="noopener">Big Copilot</a> (MIT), con cui ho confrontato i risultati.`)}</details>`;
}
