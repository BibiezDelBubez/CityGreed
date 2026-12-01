"""Compone l'unico file HTML: pagina, stile, script e dati incorporati."""
import os
import re

SCRIPT_ORDER = ('core', 'save', 'model', 'map', 'panels', 'search', 'main')   # l'ordine di esecuzione


def _read(*parts):
    with open(os.path.join(*parts), encoding='utf-8') as f:
        return f.read()


def build_page(root, city_json, out):
    web = os.path.join(root, 'web')
    safe = lambda s: s.replace('</', '<\\/')       # un dato non deve poter chiudere il tag <script>
    parts = {
        'PICO': _read(web, 'vendor', 'pico.min.css'),
        'STYLE': _read(web, 'style.css'),
        'ICONS': safe(_read(web, 'vendor', 'icons.json')),
        'DATA': safe(_read(city_json)),
        'SCRIPT': '\n'.join(_read(web, 'js', name + '.js') for name in SCRIPT_ORDER),
    }
    page = re.sub(r'%%([A-Z]+)%%', lambda m: parts[m.group(1)], _read(web, 'index.html'))
    with open(out, 'w', encoding='utf-8') as f:
        f.write(page)
