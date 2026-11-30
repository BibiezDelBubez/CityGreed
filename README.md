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
- Proprietà, locali in affitto e attività distinti e attivabili separatamente.
- Menu a scelta multipla per rivali, quartiere, tipo di immobile e tipo di attività.
- Zone dei quartieri colorate, con colori modificabili (anche quelli dei rivali).
- Scheda di ogni indirizzo: proprietario, affittuario, attività, superficie, traffico.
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

- Strade e marciapiedi sono approssimati; negli Hamptons le strade mancano.
- Due indirizzi non sono disegnati: 1 Airport Avenue (compare nei conteggi) e 80 3rd Street.
- Dati della mappa estratti dalla build 3682 del gioco. Un aggiornamento che cambia la città richiede una nuova estrazione.
- "In affitto", per un rivale, è dedotto: ha un'attività in un palazzo non suo.
- Il conteggio "Tue attività" esclude sedi, magazzini e fabbriche (deduzione, non una regola confermata). La soglia di 2 attività viene dalla community.
- La visualizzazione degli immobili di tua proprietà non è stata verificata con un salvataggio che ne contenga.
- Provato con salvataggi delle build 3674 e 3682, in Chrome. Altri browser non sono stati provati.

## Contenuto del repository

| Percorso | Cosa è |
|---|---|
| `mappa_rivali.html` | l'applicazione pronta all'uso |
| `LEGGIMI.txt` | istruzioni brevi |
| `src/template.html` | pagina: stile, interfaccia, lettore del salvataggio |
| `src/data.json` | dati della mappa estratti dal gioco |
| `src/vendor/` | Pico CSS e icone |
| `src/estrazione/` | script di lavoro usati per estrarre i dati |
| `THIRD_PARTY_LICENSES.txt` | licenze delle librerie incluse |

### Ricomporre la pagina

Dalla cartella del repository, con Python 3.10 o successivo:

```
python src/build_html.py
```

Lo script unisce `template.html`, `data.json` e `vendor` e riscrive `mappa_rivali.html`.

Gli script in `src/estrazione/` hanno percorsi fissi, dipendono da risultati intermedi e **non** formano una procedura automatica.

## Crediti

- [Pico CSS](https://picocss.com) 2.1.1, licenza MIT.
- Icone [Lucide](https://lucide.dev) 1.84.0, licenza ISC (alcune derivate da Feather, licenza MIT).
- Big Ambitions e i dati ricavati dai suoi file (sagome, indirizzi, nomi) appartengono a Hovgaard Games.
