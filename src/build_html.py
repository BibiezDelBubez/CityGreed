"""Ricompone ../mappa_rivali.html a partire da template.html, data.json e vendor/."""
from pathlib import Path

SRC = Path(__file__).resolve().parent
read = lambda name: (SRC / name).read_text(encoding='utf-8')
safe = lambda s: s.replace('</', '<\\/')

page = read('template.html')
page = page.replace('__PICO__', read('vendor/pico.min.css'))
page = page.replace('__ICONS__', safe(read('vendor/icons.json')))
page = page.replace('__DATA__', safe(read('data.json')))
page = page.replace('<script id="icondata"', '<!-- Icone Lucide, licenza ISC -->\n<script id="icondata"')
(SRC.parent / 'mappa_rivali.html').write_text(page, encoding='utf-8', newline='\n')
