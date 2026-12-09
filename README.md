# CityGreed

Quattro strumenti per **Big Ambitions**, ognuno in un solo file. I primi tre leggono un salvataggio `.hsg`:

- **Mappa**: mostra su una pianta della città che cosa possiedono, affittano e gestiscono i quattro rivali principali (Huang Guo, Ingrid Schneider, Jessica Johnson, Thierry Laurent Moreau).
- **Rifornimenti**: quanto consumano in una settimana i tuoi negozi, prodotto per prodotto, per calcolare l'ordine totale.
- **Prezzi**: a che prezzo ogni negozio gestito da un rivale vende ciascun bene, con quartiere e tipo di attività.
- **Blackjack**: scrivi la carta scoperta del banco e le tue carte, man mano che cambiano, e ti dice la mossa che perde meno (non legge salvataggi).

Progetto amatoriale, non ufficiale e non affiliato a Hovgaard Games.

## Uso

1. Apri nel browser `mappa_rivali.html` (la mappa), `rifornimenti.html` (i consumi dei negozi), `prezzi_rivali.html` (i prezzi dei rivali, scaricabili in CSV) o `blackjack.html`. Sono file indipendenti: non serve installare nulla né essere online. In alto a sinistra i pulsanti portano alle altre pagine.
2. Mappa, Rifornimenti e Prezzi: trascina nella pagina un salvataggio `.hsg`. Il file viene solo letto, resta sul tuo computer. Passando all'altra pagina va trascinato di nuovo. Il Blackjack non ne ha bisogno.
3. Dopo aver salvato in gioco, trascinalo di nuovo.

Su Windows i salvataggi si trovano qui:

```
%USERPROFILE%\AppData\LocalLow\Hovgaard Games\Big Ambitions\SaveGames\Big Ambitions
```

## Funzioni

- Mappa vettoriale 2D con spostamento e zoom.
- Nomi di tutte le strade sulla mappa (ricavati dagli indirizzi, quindi in posizione approssimata).
- Ricerca per indirizzo, nome dell'attività o tipo (es. `23 11th Street`): zoom e evidenziazione.
- Proprietà, locali in affitto e attività distinti e attivabili separatamente.
- Menu a scelta multipla per rivali, quartiere, tipo di immobile e tipo di attività.
- Zone dei quartieri colorate, con colori modificabili (anche quelli dei rivali).
- Scheda di ogni indirizzo: proprietario, affittuario, attività, metratura del locale e sigla come nel gioco (es. `75 m² (A3)`), traffico, se è disponibile in affitto.
- Tabelle di confronto tra i rivali, con il numero di tue attività in ciascun quartiere.

### Pagina Rifornimenti

- Per ogni prodotto: negozi che lo vendono, unità vendute negli ultimi 7 giorni completi, stima per la settimana prossima, tendenza, variabilità, fabbisogno con il margine di sicurezza (predefinito 10%), scorte di oggi e quantità da ordinare.
- Scatole: «Scatole da ordinare» divide la quantità da ordinare per i pezzi per scatola del prodotto (per eccesso) e sopra la tabella c'è il totale con gli scaffali che occupa (per pallet: 60 scatole, di magazzino: 16). I pezzi per scatola stanno in `data/box_sizes.json`.
- Le scorte sono quelle dentro tutti i tuoi edifici con attività (scaffali, magazzini, sedi, fabbrica). Da ordinare = fabbisogno meno le scorte che resteranno alla prossima consegna delle importazioni (scorte di oggi meno il consumo dei giorni che mancano). La spunta «Sottrai le scorte» le esclude.
- «Da importare» elenca solo i prodotti con un ordine di importazione attivo; gli altri (li fabbrichi tu o li compri all'ingrosso) stanno in «Senza importazione attiva» e non entrano nel totale.
- Clic su un prodotto: ripartizione per tipo di attività. Tabella separata per negozio.
- Filtri per tipo di negozio e per nome, finestra di storico a 7 o 14 giorni, base dell'ordine (stima robusta oppure somma esatta degli ultimi 7 giorni).
- Ingressi, biglietti e tariffe sono servizi e di norma non compaiono (si possono includere). Sedi, magazzini e fabbrica non vendono al pubblico e non compaiono.
- Esporta in CSV (separatore `;`, apre bene in Excel italiano) o copia negli appunti.

Come si calcola la stima: vendite giornaliere di ogni negozio e prodotto, divise per il peso del giorno del ciclo (i fine settimana vendono di più), estremi riportati al limite con il filtro di Hampel, media pesata sulla recenza (emivita 7 giorni), più metà della tendenza (pendenza di Theil-Sen) proiettata a metà della settimana prossima, per 7. Il dettaglio è nella pagina, alla voce «Come è calcolato».

Quanto è affidabile: simulando di essere una settimana prima su due salvataggi di aziende diverse, l'errore per prodotto (pesato sulle quantità) è stato dell'8–13% e la stima restava il 6–9% sotto il reale, perché la catena stava crescendo. Per questo il margine predefinito è 10%. La prova ha un solo punto di partenza per salvataggio e va letta come un'indicazione.

### Pagina Prezzi

- Una riga per ogni bene in vendita in ogni negozio gestito da un rivale: rivale, negozio gestito (nome dell'attività e indirizzo), quartiere, tipo di attività, rivale che possiede l'edificio, bene e prezzo. Sono esclusi i tuoi negozi e le sedi, i magazzini e le fabbriche, che non vendono al pubblico.
- Beni in vendita: l'elenco dei prodotti disponibili del negozio; se è vuoto valgono tutti i prezzi salvati. Se il prezzo di un bene manca nel salvataggio la cella mostra «n.d.».
- I prezzi sono quelli salvati nel file (la pagina indica il giorno): cambiano ogni giorno, salva in gioco e trascina di nuovo il file per aggiornarli. Non c'è storico.
- Filtro per rivale e ricerca per negozio, tipo di attività o bene (non per quartiere né per proprietario dell'edificio). Clic sull'intestazione di una colonna per ordinare.
- Esporta in CSV (`prezzi-rivali-giorno-N.csv`, separatore `;`) o copia negli appunti.

### Pagina Blackjack

- Scegli la carta scoperta del banco e le tue carte (10, J, Q e K sono un solo pulsante «10»); la pagina calcola il valore atteso di ogni mossa possibile e consiglia la migliore: Carta, Stai, Arrenditi e, con un asso scoperto, Assicurazione.
- Il calcolo è esatto: considera ogni carta che può uscire dal mazzo rimasto (le carte che inserisci sono tolte dal mazzo) e a ogni passo sceglie la mossa migliore. Verificato con una seconda implementazione indipendente (enumerazione completa) su quattro mani.
- Le regole sono lette dal gioco (`BigAmbitions.dll`: classi `BlackjackUI` e `BlackjackDialog`; il mazzo da 52 carte dalla lista `cardsDeck` in `level4`) e stanno in `data/blackjack_rules.json`. Sono diverse da quelle dei casinò: il banco pesca la seconda carta solo dopo di te (nessun controllo del blackjack prima), si ferma su ogni 17, non ci sono raddoppio né divisione, la resa (metà puntata) c'è solo alla prima mossa e si perde comprando l'assicurazione (costa metà puntata e, se il banco fa blackjack, restituisce la puntata). Per questo la strategia base che si trova online non vale.
- Con queste regole e il gioco ottimo il banco ha un vantaggio medio di circa 1,3% (media su tutte le mani iniziali): sul lungo periodo non si vince.

## Legenda

| Segno | Significato |
|---|---|
| Colore pieno | chi possiede il palazzo |
| Righe diagonali | chi ha il locale in affitto |
| Tondo | chi gestisce l'attività (ingrandendo compare l'icona del tipo) |
| Bianco | tu |

Le tabelle contano sempre tutto, anche con i filtri attivi.

## Limiti noti

- Nei palazzi con più locali (uffici, negozi, residenziale) la scheda mostra la metratura del singolo locale; il "totale edificio" è il campo `totalSqm` del gioco, e la sua interpretazione è mia.
- Le strade non sono lette dal gioco (le mesh stradali sono incomplete): sono ricavate dagli spazi liberi tra gli edifici, quindi larghezza e incroci sono approssimati; negli Hamptons le strade mancano.
- Due indirizzi non sono disegnati: 1 Airport Avenue (compare nei conteggi) e 80 3rd Street.
- Dati della mappa estratti dalla build 3682 del gioco. Un aggiornamento che cambia la città richiede una nuova estrazione (`python build.py all ...`).
- "In affitto", per un rivale, è dedotto: ha un'attività in un palazzo non suo.
- Il conteggio "Tue attività" esclude sedi, magazzini e fabbriche (deduzione, non una regola confermata). La soglia di 2 attività viene dalla community.
- La visualizzazione degli immobili di tua proprietà non è stata verificata con un salvataggio che ne contenga.
- Provato con salvataggi delle build 3674 e 3682, in Chrome. Altri browser non sono stati provati.
- Prezzi: sono quelli del giorno del salvataggio; la pagina non tiene uno storico.
- Rifornimenti: le vendite sono un minimo della domanda. Se uno scaffale si svuota a metà giornata, il consumo vero è più alto e la pagina non può saperlo.
- Rifornimenti: il gioco conserva circa 16 giorni di storico per negozio. I negozi aperti da meno giorni hanno stime basate su quelli che hanno. Con meno di 7 giorni la pagina avvisa.
- Rifornimenti: i servizi sono riconosciuti dal nome del prodotto (`fee`, `covercharge`, `ticket`), non da un campo del gioco, che non ho trovato.
- Blackjack: il mazzo è un solo mazzo da 52 carte rimescolato a ogni mano, come risulta dalla lista delle carte; non ho potuto confrontarlo con una partita vera. Se il casinò di un'altra build usa regole diverse, vanno riviste in `data/blackjack_rules.json` e in `blackjack_math.js`.
- Rifornimenti: la quantità è in unità, non in scatole. Con il filtro per tipo di negozio le scorte dei magazzini non sono contate (non si possono attribuire a un tipo). Fabbriche e materie prime non sono considerate.

## Struttura del progetto

Ogni informazione e ogni passaggio vivono in un solo posto.

| Percorso | Cosa contiene |
|---|---|
| `mappa_rivali.html`, `rifornimenti.html`, `prezzi_rivali.html`, `blackjack.html` | le quattro pagine pronte all'uso (generate: non si modificano a mano) |
| `build.py` | l'unico punto di ingresso: `extract`, `html`, `all`, `check` |
| `citygreed/maths.py`, `citygreed/unity.py` | matematica (quaternioni, guscio convesso) e lettura dei file Unity: classi, trasformazioni 3D, riferimenti |
| `citygreed/scan_tables.py`, `scan_buildings.py`, `scan_geometry.py`, `scan_city.py` | che cosa si legge dal gioco: tabelle e nomi; porte, componenti e ville; geometrie; nomi delle strade e quartieri |
| `citygreed/extract.py` | `GameData`: riunisce tutto quello che serve al disegno |
| `citygreed/shapes.py`, `background.py`, `labels.py`, `layout.py` | dai dati grezzi alla mappa: sagome, sfondo e strade, nomi delle strade, assemblaggio finale |
| `citygreed/page.py` | compone le pagine HTML: `PAGES` elenca, per ognuna, parti HTML, stili, script e dati |
| `data/city.json` | dati della mappa estratti dal gioco (build 3682), compresi i nomi inglesi di beni e tipi di attivita' (`namesEn`) |
| `data/blackjack_rules.json` | regole del blackjack del gioco (mazzo, pagamenti, 17 del banco), con l'indicazione di dove sono state lette |
| `data/box_sizes.json` | pezzi per scatola di ogni prodotto (non sono nei file del gioco: vedi Crediti) |
| `web/index.html` | lo scheletro comune alle pagine, con i segnaposto che `build.py html` riempie |
| `web/html/` | le parti HTML: `drop` (riquadro del salvataggio, comune a Mappa, Rifornimenti e Prezzi), `map_tools`, `map`, `supply`, `prices`, `blackjack` |
| `web/css/` | lo stile, un file per area: `base`, `menus`, `sidebar` (comuni); `map_tools`, `map`, `summary` (Mappa); `bar` (barra dei controlli), `datatable` (tabella): Rifornimenti, Prezzi e Blackjack; `supply` (Rifornimenti); `blackjack` |
| `web/js/` | il codice, un file per responsabilità (elenco sotto) |
| `web/vendor/` | Pico CSS e icone |
| `tools/mkicons.py` | rigenera le icone dalla libreria Lucide |
| `tools/dry_check.py` | cerca codice ripetuto: righe uguali, stringhe e regex ripetute, nomi definiti due volte |
| `CLAUDE.md` | regole di lavoro (DRY, un file per responsabilità) per chi modifica il codice |
| `THIRD_PARTY_LICENSES.txt` | licenze delle librerie incluse |

### I file di `web/js/`

Ogni pagina include solo i file che le servono (`PAGES` in `citygreed/page.py`, che ne fissa anche l'ordine di esecuzione). Comuni a Mappa, Rifornimenti e Prezzi: `core`, `names`, `icons`, `biz_icons`, `config`, `odin`, `save`, `model`, `menus`, `fileinput`. Il Blackjack usa solo `core`, `icons`, `format`, `datatable` e i suoi.

| File | Responsabilità |
|---|---|
| `core`, `names`, `icons`, `biz_icons`, `format` | strumenti per la pagina; nomi, indirizzi e «che cos'è un negozio»; icone; icone dei tipi di attività; formato dei numeri |
| `config`, `map_config` | rivali, ruoli, proprietari: solo configurazione; colori e aree della mappa (solo Mappa) |
| `stats` | statistica pura, senza DOM |
| `odin`, `save` | formato binario del salvataggio; dal salvataggio allo stato dell'applicazione |
| `model`, `display` | chi possiede cosa; scelte di visualizzazione (chi, cosa, filtri, colori) |
| `place` | la posizione di un edificio descritta a parole |
| `canvas`, `basemap`, `buildings` | la mappa: coordinate, zoom e spostamento; sfondo, strade, quartieri; edifici e segnaposto |
| `menus`, `controls` | menu a scelta multipla (comune); controlli della mappa |
| `info`, `summary`, `search` | scheda e tooltip dell'edificio; tabelle di confronto; ricerca |
| `supply_sources`, `supply_calc` | Rifornimenti: cosa si legge dal salvataggio; calcolo di consumi e ordini |
| `datatable`, `supply_columns`, `supply_help`, `supply_view`, `supply_export` | tabella generica e definizione delle colonne; colonne di Rifornimenti; spiegazione; pagina; esportazione |
| `csv_export` | copia per Excel e scarico CSV di qualunque tabella (comune a Rifornimenti e Prezzi) |
| `rival_prices`, `prices_view` | Prezzi: righe «rivale, negozio, quartiere, tipo di attivita', proprietario dell'edificio, bene, prezzo» lette dal salvataggio, senza DOM; pagina, filtri, colonne ed esportazione |
| `fileinput` | lettura del file trascinato (comune) |
| `blackjack_math`, `blackjack_help`, `blackjack_view` | Blackjack: calcolo esatto senza DOM; regole usate; carte inserite e consiglio |
| `main_map`, `main_supply`, `main_prices`, `main_blackjack` | avvio di ciascuna pagina |

### Ricomporre la pagina

Con Python 3.10 o successivo, senza altre dipendenze:

```
python build.py html
```

Unisce `web/` e `data/` e riscrive `mappa_rivali.html`, `rifornimenti.html`, `prezzi_rivali.html` e `blackjack.html` (con `-o CARTELLA` li scrive altrove). Rifornimenti e Prezzi ricevono solo nomi, strade e indirizzi degli edifici, non le forme (Prezzi anche i nomi inglesi di beni e attivita'). Alla fine esegue il controllo anti-ripetizioni (`python build.py check`, solo libreria standard).

### Rigenerare i dati dal gioco

Dopo un aggiornamento del gioco che cambia la città:

```
pip install -r requirements.txt
python build.py all "C:\Program Files (x86)\Steam\steamapps\common\Big Ambitions\Big Ambitions_Data"
```

(adatta il percorso alla tua installazione). `extract` legge i file del gioco e riscrive `data/city.json`; `html` rifà la pagina. L'estrazione richiede alcuni minuti e parecchia memoria. Il percorso funziona con la build 3682; con altre build la struttura dei file del gioco potrebbe essere diversa.

## Strumenti simili

Esistono altri strumenti che leggono i salvataggi. Questo non li sostituisce: fa una cosa sola, in un file solo.

- [Big Copilot](https://github.com/PeterHartwieg/big-copilot) (MIT): cruscotto completo su utili, scorte, catene di fornitura e domanda di mercato; ordini settimanali per magazzino.
- [big-ambitions-tool](https://github.com/maxencelanda/big-ambitions-tool): esporta il salvataggio in JSON, SQLite e CSV.
- [Inventory Calculator di bigambitionsdb.com](https://bigambitionsdb.com/en/inventory-builder.html): calcola scatole e costo a partire dalle vendite dei 7 giorni inserite a mano.

## Crediti

- [Pico CSS](https://picocss.com) 2.1.1, licenza MIT.
- Icone [Lucide](https://lucide.dev) 1.84.0, licenza ISC (alcune derivate da Feather, licenza MIT).
- I pezzi per scatola (`data/box_sizes.json`) vengono dalla tabella «Goods» di [bigambitionsdb.com](https://bigambitionsdb.com/en/goods.html), non dai file del gioco; li ho confrontati con i salvataggi (nessuna scatola sugli scaffali ne contiene più del valore in tabella e, per 64 prodotti su 65, la più piena ne contiene esattamente quel numero). `paperbag` (1000) manca in quella tabella: viene dai salvataggi.
- Big Ambitions e i dati ricavati dai suoi file (sagome, indirizzi, nomi, regole del blackjack) appartengono a Hovgaard Games.
