"""Compone le pagine HTML: ognuna e' un solo file, con stile, script e dati incorporati (si apre anche offline)."""
import json
import os
import re

# Gli elementi che le pagine condividono sono elencati una volta sola (_SHARED_*); ogni pagina aggiunge i suoi.
# L'ordine di esecuzione conta: chi viene dopo puo' usare quello che viene prima (le funzioni, a pagina caricata, si vedono tutte).
_SHARED_HEAD = ('core', 'names', 'icons', 'biz_icons', 'config', 'odin', 'save', 'model', 'menus')
_SHARED_TAIL = ('fileinput',)
_SHARED_STYLE = ('base', 'menus', 'sidebar')


def _map_data(city, root):
    return city


def _address_data(city):
    """Le pagine che non disegnano la mappa hanno bisogno solo di nomi, strade e dell'indirizzo di ogni edificio."""
    return {'names': city['names'], 'streets': city['streets'], 'buildings': [{'s': b['s'], 'n': b['n']} for b in city['buildings']]}


def _supply_data(city, root):
    """Rifornimenti: l'indirizzo di ogni edificio e i pezzi per scatola."""
    return {**_address_data(city), 'boxes': json.loads(_read(root, 'data', 'box_sizes.json'))}


def _prices_data(city, root):
    """Prezzi dei rivali: l'indirizzo di ogni edificio e i nomi inglesi dei prodotti."""
    return {**_address_data(city), 'namesEn': city['namesEn']}


def _blackjack_data(city, root):
    """Blackjack non usa la citta': gli bastano le regole del gioco."""
    return {'rules': json.loads(_read(root, 'data', 'blackjack_rules.json'))}


PAGES = {
    'map': {
        'file': 'mappa_rivali.html', 'label': 'Mappa', 'drop': True, 'tools': 'map_tools', 'content': 'map',
        'scripts': _SHARED_HEAD + ('map_config', 'display', 'place', 'canvas', 'basemap', 'buildings', 'info', 'controls', 'summary', 'search')
                   + _SHARED_TAIL + ('main_map',),
        'styles': _SHARED_STYLE + ('map_tools', 'map', 'summary'),
        'data': _map_data},
    'supply': {
        'file': 'rifornimenti.html', 'label': 'Rifornimenti', 'drop': True, 'tools': None, 'content': 'supply',
        'scripts': _SHARED_HEAD + ('format', 'stats', 'supply_sources', 'supply_calc', 'datatable', 'supply_columns', 'supply_help',
                                   'supply_view', 'csv_export', 'supply_export') + _SHARED_TAIL + ('main_supply',),
        'styles': _SHARED_STYLE + ('bar', 'datatable', 'supply'),
        'data': _supply_data},
    'prices': {
        'file': 'prezzi_rivali.html', 'label': 'Prezzi', 'drop': True, 'tools': None, 'content': 'prices',
        'scripts': _SHARED_HEAD + ('format', 'datatable', 'rival_prices', 'csv_export', 'prices_view') + _SHARED_TAIL + ('main_prices',),
        'styles': _SHARED_STYLE + ('bar', 'datatable'),
        'data': _prices_data},
    'blackjack': {
        'file': 'blackjack.html', 'label': 'Blackjack', 'drop': False, 'tools': None, 'content': 'blackjack',
        'scripts': ('core', 'icons', 'format', 'blackjack_math', 'blackjack_help', 'datatable', 'blackjack_view', 'main_blackjack'),
        'styles': ('base', 'sidebar', 'bar', 'datatable', 'blackjack'),
        'data': _blackjack_data},
}


def _read(*parts):
    with open(os.path.join(*parts), encoding='utf-8') as f:
        return f.read()


def _join(folder, sub, names, ext):
    return '\n'.join(_read(folder, sub, name + ext) for name in names)


def _nav(current):
    """I collegamenti tra le pagine, dalla stessa tabella PAGES."""
    links = ''.join(f'<a role="button" href="{p["file"]}"' + (' aria-current="page"' if key == current else ' class="secondary"') + f'>{p["label"]}</a>'
                    for key, p in PAGES.items())
    return f'  <nav id="tabs" role="group">{links}</nav>'


def build_page(root, city_json, out_dir, key):
    """Scrive la pagina `key` in out_dir e ne restituisce il percorso."""
    web, page = os.path.join(root, 'web'), PAGES[key]
    safe = lambda s: s.replace('</', '<\\/')       # un dato non deve poter chiudere il tag <script>
    data = json.dumps(page['data'](json.loads(_read(city_json)), root), separators=(',', ':'), ensure_ascii=False)
    parts = {
        'TITLE': page['label'],
        'DROP': _read(web, 'html', 'drop.html') if page['drop'] else '',
        'NAV': _nav(key),
        'TOOLS': _read(web, 'html', page['tools'] + '.html') if page['tools'] else '',
        'CONTENT': _read(web, 'html', page['content'] + '.html'),
        'PICO': _read(web, 'vendor', 'pico.min.css'),
        'STYLE': _join(web, 'css', page['styles'], '.css'),
        'ICONS': safe(_read(web, 'vendor', 'icons.json')),
        'DATA': safe(data),
        'SCRIPT': _join(web, 'js', page['scripts'], '.js'),
    }
    html = re.sub(r'%%([A-Z]+)%%', lambda m: parts[m.group(1)], _read(web, 'index.html'))
    path = os.path.join(out_dir, page['file'])
    with open(path, 'w', encoding='utf-8') as f:
        f.write(html)
    return path
