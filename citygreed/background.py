"""Sfondo della mappa: terra, strade e marciapiedi ricavati dalle geometrie del gioco."""
import collections
import re

from shapely.geometry import Polygon, box
from shapely.ops import unary_union

from .shapes import polygon, rings

HAMPTONS = dict(prefix='thehamptons', x_max=-2400, west_of=-2560, east_of=-2400)
MANHATTAN_BOX = (-640, -355, 450, 530)
INDUSTRY_BOX = (-1875, -1545, -1360, -890)
BLOCK_CLOSING = 5            # m: spazi piu' stretti di 2x tra edifici sono interni all'isolato
SIDEWALK = 1.5               # m


# ---------- sfondo ----------
def background_class(record):
    mat = record['mats'][0] if record['mats'] else ''
    go = record['go']
    if re.search(r'Fog|WaterPlane|Navmesh|NavMesh|Overlay|Volumetric|Grid|Indicator|Leaves|Tree|Bush', go + mat, re.I):
        return None
    if re.search(r'^M_(Asphalt|OldAsphalt|Street|Avenue|AsphaltIC|AvenueIC|AsphaltLine)', mat) \
            or mat == 'M_Asphalt3LinesParking_Yellow':
        return 'road'
    if re.search(r'Grass', mat) and not re.search(r'Clump|Generic', go):
        return 'grass'
    if re.search(r'RoadSideCurb|RoadBorder|SidewalkBricks|HexagonalCobblestone|BorderRoad', mat):
        return 'walk'
    if re.search(r'BuildingBottomPlane|BorderBuildings|M_Roof|PlaneCeiling|AirportBuilding|M_Facade', mat):
        return 'bld'
    if re.search(r'Groundplane|GroundPlane|Ground_|ParkingLot|Terrain|Pier', go, re.I) \
            or re.search(r'GroundplaneTrimsheet|AirporTrimsheet', mat):
        return 'walk'
    if re.search(r'Highway|BridgeMiddleRoad|SM_Bridge', go):
        return 'road'
    return None


def background_layers(geometry):
    layers = collections.defaultdict(list)
    for r in geometry.records:
        kind = background_class(r)
        if not kind or not r['enabled'] or len(r['hull']) < 3:
            continue
        p = Polygon(r['hull'])
        if (20 if kind != 'bld' else 40) > p.area or p.area > 600000:
            continue
        layers[kind].append(p)
    out = {}
    for kind, polys in layers.items():
        u = unary_union(polys).buffer(0.3).buffer(-0.3).simplify(1.0)
        out[kind] = rings(u, min_area=12)
    return out


def drop_hamptons_roads(layers):
    """Le strade degli Hamptons sono curve: i riquadri dei renderer non le descrivono, si disegna solo la terra."""
    out = {}
    for kind, polys in layers.items():
        out[kind] = [p for p in polys
                     if not (min(x for x, _ in p[0]) < HAMPTONS['west_of'] or max(x for x, _ in p[0]) < HAMPTONS['east_of'])]
    return out


def street_corridors(buildings, layers):
    """Il gioco non fornisce le mesh stradali complete, quindi la strada si ricava dagli spazi liberi:
    chiusura morfologica degli edifici = isolato; tutto il resto dentro Manhattan = strada (scuro).
    Chiaro vuol dire sempre e solo "isolato"; fuori da Manhattan (moli, aeroporto) resta il suolo letto dal gioco."""
    solid = unary_union([polygon([r]) for b in buildings for r in b['p'] if len(r) > 2]
                        + [polygon(p) for p in layers['bld']])
    blocks = solid.buffer(BLOCK_CLOSING).buffer(-BLOCK_CLOSING).buffer(SIDEWALK)
    walk = unary_union([polygon(p) for p in layers['walk']])
    streets = box(*MANHATTAN_BOX).difference(blocks)
    return rings(walk.difference(streets).union(blocks).simplify(0.8), min_area=12)
