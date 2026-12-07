#!/usr/bin/env python3
"""CityGreed: dal gioco alla mappa, con un solo comando.

  python build.py extract "C:/.../Big Ambitions/Big Ambitions_Data"   # gioco -> data/city.json
  python build.py html                                                # data/city.json + web/ -> mappa_rivali.html, rifornimenti.html, prezzi_rivali.html e blackjack.html
  python build.py all "C:/.../Big Ambitions_Data"                     # entrambi
  python build.py check                                               # cerca codice ripetuto (principio DRY)

`html` non richiede il gioco: usa i dati gia' estratti e salvati in data/city.json, e alla fine esegue `check`.
"""
import argparse
import json
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ROOT)
CITY = os.path.join(ROOT, 'data', 'city.json')


def extract(game_dir):
    from citygreed.extract import GameData
    from citygreed.layout import assemble
    city = assemble(GameData(game_dir))
    os.makedirs(os.path.dirname(CITY), exist_ok=True)
    with open(CITY, 'w', encoding='utf-8') as f:
        json.dump(city, f, separators=(',', ':'), ensure_ascii=False)
    print(f"{len(city['buildings'])} edifici, {sum(1 for b in city['buildings'] if b['c'])} con posizione, "
          f"{len(city['labels'])} etichette di strade -> {os.path.relpath(CITY, ROOT)}")


def html(out_dir):
    from citygreed.page import PAGES, build_page
    os.makedirs(out_dir, exist_ok=True)
    for key in PAGES:
        print('->', build_page(ROOT, CITY, out_dir, key))


def check():
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import dry_check
    return dry_check.main()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('step', choices=['extract', 'html', 'all', 'check'])
    ap.add_argument('game_dir', nargs='?', help='cartella "Big Ambitions_Data" del gioco')
    ap.add_argument('-o', '--output', default=ROOT, help='cartella dove scrivere le pagine HTML (predefinita: questa)')
    a = ap.parse_args()
    if a.step in ('extract', 'all'):
        if not a.game_dir:
            sys.exit('serve la cartella "Big Ambitions_Data" del gioco')
        extract(a.game_dir)
    if a.step in ('html', 'all'):
        html(a.output)
    if a.step in ('html', 'all', 'check'):
        sys.exit(check())


if __name__ == '__main__':
    main()
