# Regole per chi lavora su CityGreed (Claude compreso)

Rispondere in italiano. Fare esattamente quanto richiesto, fatto bene: niente aggiunte non richieste.

## DRY (priorità alta, sempre)

Ogni regola, formula, costante, testo o formato esiste in **un solo punto**. Prima di scrivere codice:

1. **Cerca** se esiste già (`grep` del nome, della formula, del testo). Se esiste, riusalo; se è nel file sbagliato, spostalo.
2. Se stai per scrivere la **seconda** copia di qualcosa, fermati: estrai prima una funzione o una costante, poi usala in entrambi i punti.
3. Una stessa idea scritta con parole diverse conta come ripetizione (es. `(x && x.$items) || []` ripetuto = `listItems(x)`).
4. Non scrivere la logica due volte tra file diversi: JS e Python condividono solo `data/city.json`.

Prima di consegnare, **sempre**:

```
python build.py check      # deve dire «nessuna ripetizione trovata»
```

Il controllo vede solo il testo identico (blocchi di righe, stringhe e regex lunghe, nomi definiti due volte). Le ripetizioni con parole diverse vanno cercate rileggendo il codice: farlo.
`dry-ok: motivo` sulla riga esclude un falso positivo; non usarlo per saltare un controllo vero.

## Un file = una responsabilità

Un file deve contenere cose che di solito stanno insieme. Se per descriverlo servono due frasi con «e», va diviso.
Se una funzione nuova non c'entra con il nome del file, va in un altro file (o in uno nuovo).

| file (`web/js/`) | responsabilità |
|---|---|
| `core`, `names`, `icons`, `biz_icons`, `format` | strumenti per la pagina; nomi del gioco e «che cos'è un negozio»; icone; icone dei tipi di attività; formato dei numeri |
| `config`, `map_config` | rivali, ruoli, proprietari: solo configurazione; colori e aree della mappa |
| `stats` | statistica pura, senza DOM |
| `odin`, `save`, `fileinput` | formato binario, dal salvataggio allo stato, lettura del file |
| `model`, `display` | chi possiede cosa; scelte di visualizzazione e filtri |
| `place` | posizione descritta a parole |
| `canvas`, `basemap`, `buildings` | la mappa: coordinate e zoom; sfondo; edifici e segnaposto |
| `menus`, `controls` | menu a scelta multipla (comune), controlli della mappa |
| `info`, `summary`, `search` | scheda edificio, tabelle di confronto, ricerca |
| `supply_sources`, `supply_calc` | Rifornimenti: lettura dei dati, calcolo |
| `datatable`, `supply_columns`, `supply_help`, `supply_view`, `supply_export` | tabella generica e definizione colonne, colonne di Rifornimenti, spiegazione, pagina, esportazione |
| `csv_export` | copia e CSV di qualunque tabella (comune) |
| `rival_prices`, `prices_view` | Prezzi: righe dal salvataggio (senza DOM), pagina e colonne |
| `blackjack_math`, `blackjack_help`, `blackjack_view` | Blackjack: calcolo esatto senza DOM; regole usate; carte e consiglio |
| `main_map`, `main_supply`, `main_prices`, `main_blackjack` | avvio di ciascuna pagina |

Quattro pagine, `mappa_rivali.html`, `rifornimenti.html`, `prezzi_rivali.html` e `blackjack.html`: ognuna include solo i file che le servono; il codice comune sta in file comuni, mai copiato. Cosa serve a quale pagina: `PAGES` in `citygreed/page.py`. Le parti HTML specifiche sono in `web/html/`. Cosa una pagina fa dopo aver letto un salvataggio lo aggiunge il suo `main_*` con `afterSave.push(...)`.

CSS: `web/css/`, un file per area (elenco in `PAGES`). Python: `citygreed/` ha un file per tipo di lavoro (`scan_*` leggono il gioco; `shapes`, `background`, `labels`, `layout` costruiscono la mappa).

Un file nuovo (JS, CSS, HTML) va aggiunto a `PAGES` in `citygreed/page.py`, nella pagina (o nelle pagine) che lo usano.

## Dopo ogni modifica

- `python build.py html` (ricompone la pagina e lancia il controllo DRY).
- Mappa e Rifornimenti: caricare un salvataggio in ciascuna pagina e confrontare con la versione precedente (stessi numeri, nessun errore in console).
- Ogni file nuovo o spostato va elencato nel README (tabella «Struttura del progetto»).
