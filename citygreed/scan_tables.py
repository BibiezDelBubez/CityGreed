"""Tabelle del gioco: registro degli edifici, dimensioni, nomi delle strade, colori dei quartieri, testi italiani."""
import json

NEIGHBOURHOOD = 'ba:neighborhood_'   # prefisso dei nomi di quartiere nel gioco
NAME_PREFIXES = ('ba:businesstype_', 'ba:buildingtype_', NEIGHBOURHOOD, 'ba:itemname_')   # nomi italiani che servono alla pagina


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
    locale = json.load(open(game.streaming('locale', 'it.json'), encoding='utf-8-sig'))
    names = {k: v for k, v in locale.items()
             if k.startswith(NAME_PREFIXES)}
    return sizes, streets, colors, names
