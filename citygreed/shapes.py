"""Sagome degli edifici: dai renderer del gioco ai poligoni della mappa."""
import re

from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

# --- costanti di disegno ---
NOT_A_BUILDING_PART = re.compile(r'Sign|Billboard|Logo|Light|Tree|Bush|Grass|Decal', re.I)
MIN_PART_AREA = 4            # m2: renderer piu' piccoli non contano per la sagoma
STRAY_DISTANCE = 60          # m: parti piu' lontane dalla porta non fanno parte dell'edificio


def polygons_of(geom):
    """I poligoni di una geometria shapely, semplice o composta."""
    return geom.geoms if hasattr(geom, 'geoms') else [geom]


def rings(geom, min_area=0):
    """Poligoni shapely -> lista di anelli [[(x, z), ...], ...] con coordinate intere."""
    parts = [p for p in polygons_of(geom) if p.geom_type == 'Polygon' and p.area > min_area]
    return [[[(round(x), round(y)) for x, y in r.coords] for r in [p.exterior, *p.interiors]] for p in parts]


def polygon(rings_):
    return Polygon(rings_[0], rings_[1:]).buffer(0)


def rectangle(x0, z0, x1, z1, closed=False):
    """Anello di un rettangolo; `closed` ripete il primo punto in fondo."""
    ring = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
    return ring + [ring[0]] if closed else ring


# ---------- sagome degli edifici ----------
def building_shapes(data):
    """{indirizzo: (anelli della sagoma, punto della porta)} per ogni edificio con una posizione."""
    shapes, without_outline = {}, 0
    for key in data.ref:
        door = data.doors.get(key)
        point = (door[0], door[2]) if door else data.villas.get(key)
        if point is None:
            continue
        parts = []
        for comp in data.components.get(key, []):
            for r in data.geometry.hulls(comp['level'], comp['rend']):
                if len(r['hull']) > 2 and not NOT_A_BUILDING_PART.search(r['go']):
                    p = Polygon(r['hull'])
                    if p.area > MIN_PART_AREA:
                        parts.append(p)
        rings_ = None
        if parts:
            u = unary_union(parts).buffer(0.6).buffer(-0.6).simplify(0.8)
            pieces = [p for p in polygons_of(u)
                      if p.area > 15 and p.distance(Point(point)) < STRAY_DISTANCE]
            if pieces:
                rings_ = [[(round(x, 1), round(y, 1)) for x, y in p.exterior.coords] for p in pieces]
        if rings_ is None:
            without_outline += 1
            x, z = point
            rings_ = [rectangle(x - 6, z - 6, x + 6, z + 6)]
        shapes[key] = (rings_, point)
    return shapes, without_outline
