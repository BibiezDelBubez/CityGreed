"""Tabelle del gioco: registro degli edifici, dimensioni, nomi delle strade, colori dei quartieri, testi italiani."""
import json

NEIGHBOURHOOD = 'ba:neighborhood_'   # prefisso dei nomi di quartiere nel gioco
ITEM_PREFIX = 'ba:itemname_'
BUSINESS_PREFIX = 'ba:businesstype_'
NAME_PREFIXES = (BUSINESS_PREFIX, 'ba:buildingtype_', NEIGHBOURHOOD, ITEM_PREFIX)   # nomi italiani che servono alla pagina


def address(building_fields):
    return building_fields['StreetName'], building_fields['StreetNumber']


# ---------- tabelle del gioco ----------
def read_registry(game):
    """{(strada, numero): campi dell'edificio} dal bundle degli edifici."""
    ref = {}
    for o in game.bundle_objects('*_buildings_*.bundle'):
        t = o.read_typetree()
        if 'BuildingType' in t and 'StreetNumber' in t:
            ref[address(t)] = t
    return ref


def read_tables(game):
    """Dimensioni degli edifici, nomi delle strade, colori dei quartieri, testi italiani (anche i prodotti)."""
    sizes = {t['buildingSize']: t['squareMeters']
             for t in (o.read_typetree() for o in game.bundle_objects('*buildingsizes*'))}
    streets = {}
    for o in game.bundle_objects('streetdata*'):
        t = o.read_typetree()
        if 'streetName' in t:
            streets[t['streetName']] = t['streetLocalization']
    colors = {}
    for o in game.bundle_objects('*_neighborhoods_*'):
        t = o.read_typetree()
        c = t.get('cityMapZoneColor')
        if c:
            colors[t['neighbourhood']] = '#%02x%02x%02x' % tuple(round(c[x] * 255) for x in 'rgb')
    return sizes, streets, colors, read_locale(game, 'it', NAME_PREFIXES)


def read_locale(game, language, prefixes):
    """Testi del gioco in una lingua ('it', 'en'...) le cui chiavi iniziano con uno dei prefissi."""
    locale = json.load(open(game.streaming('locale', language + '.json'), encoding='utf-8-sig'))
    return {k: v for k, v in locale.items() if k.startswith(prefixes)}


def read_names_en(game):
    """Nomi inglesi dei prodotti e dei tipi di attivita' (come li vede chi usa il gioco in inglese)."""
    return read_locale(game, 'en', (ITEM_PREFIX, BUSINESS_PREFIX))
