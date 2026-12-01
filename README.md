# CityGreed

Mappa dei rivali per **Big Ambitions**: legge un salvataggio `.hsg` e mostra su una pianta della città che cosa possiedono, affittano e gestiscono i quattro rivali principali (Huang Guo, Ingrid Schneider, Jessica Johnson, Thierry Laurent Moreau).

Progetto amatoriale, non ufficiale e non affiliato a Hovgaard Games.

## Uso

1. Apri `mappa_rivali.html` nel browser. È un unico file: non serve installare nulla né essere online.
2. Trascina nella pagina un salvataggio `.hsg`. Il file viene solo letto, resta sul tuo computer.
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

## Struttura del progetto

Ogni informazione e ogni passaggio vivono in un solo posto.

| Percorso | Cosa contiene |
|---|---|
| `mappa_rivali.html` | l'applicazione pronta all'uso (generata: non si modifica a mano) |
| `build.py` | l'unico punto di ingresso: `extract`, `html`, `all` |
| `citygreed/unity.py` | lettura dei file Unity: classi, trasformazioni 3D, riferimenti tra file |
| `citygreed/extract.py` | che cosa si legge dal gioco (edifici, porte, geometrie, etichette, quartieri) |
| `citygreed/layout.py` | dai dati grezzi alla mappa: sagome, sfondo, strade, nomi delle strade |
| `citygreed/page.py` | compone l'HTML unendo pagina, stile, script e dati |
| `data/city.json` | dati della mappa estratti dal gioco (build 3682) |
| `web/index.html`, `web/style.css` | struttura e stile della pagina |
| `web/js/` | `core` (dati e costanti), `save` (lettore del salvataggio), `model` (chi possiede cosa, filtri), `map` (disegno), `panels` (schede, menu, tabelle), `search`, `main` |
| `web/vendor/` | Pico CSS e icone |
| `tools/mkicons.py` | rigenera le icone dalla libreria Lucide |
| `THIRD_PARTY_LICENSES.txt` | licenze delle librerie incluse |

### Ricomporre la pagina

Con Python 3.10 o successivo, senza altre dipendenze:

```
python build.py html
```

Unisce `web/` e `data/city.json` e riscrive `mappa_rivali.html`.

### Rigenerare i dati dal gioco

Dopo un aggiornamento del gioco che cambia la città:

```
pip install -r requirements.txt
python build.py all "C:\Program Files (x86)\Steam\steamapps\common\Big Ambitions\Big Ambitions_Data"
```

(adatta il percorso alla tua installazione). `extract` legge i file del gioco e riscrive `data/city.json`; `html` rifà la pagina. L'estrazione richiede alcuni minuti e parecchia memoria. Il percorso funziona con la build 3682; con altre build la struttura dei file del gioco potrebbe essere diversa.

## Crediti

- [Pico CSS](https://picocss.com) 2.1.1, licenza MIT.
- Icone [Lucide](https://lucide.dev) 1.84.0, licenza ISC (alcune derivate da Feather, licenza MIT).
- Big Ambitions e i dati ricavati dai suoi file (sagome, indirizzi, nomi) appartengono a Hovgaard Games.
