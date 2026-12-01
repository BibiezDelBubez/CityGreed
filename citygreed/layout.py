"""Dai dati grezzi del gioco alla mappa: sagome degli edifici, sfondo, strade, etichette."""
import collections
import re

import numpy as np
from shapely.geometry import MultiPolygon, Point, Polygon, box
from shapely.ops import polylabel, unary_union

# --- costanti di disegno ---
NOT_A_BUILDING_PART = re.compile(r'Sign|Billboard|Logo|Light|Tree|Bush|Grass|Decal', re.I)
MIN_PART_AREA = 4            # m2: renderer piu' piccoli non contano per la sagoma
STRAY_DISTANCE = 60          # m: parti piu' lontane dalla porta non fanno parte dell'edificio
HAMPTONS = dict(prefix='thehamptons', x_max=-2400, west_of=-2560, east_of=-2400)
MANHATTAN_BOX = (-640, -355, 450, 530)
INDUSTRY_BOX = (-1875, -1545, -1360, -890)
PIER = (('ba:street_pier', 5), (-199, -486, -187, -474))   # molo senza modello 3D proprio
BLOCK_CLOSING = 5            # m: spazi piu' stretti di 2x tra edifici sono interni all'isolato
SIDEWALK = 1.5               # m
LABEL_CHUNK, LABEL_GAP = 150, 70


def rings(geom, min_area=0):
    """Poligoni shapely -> lista di anelli [[(x, z), ...], ...] con coordinate intere."""
    parts = [p for p in (geom.geoms if hasattr(geom, 'geoms') else [geom])
             if p.geom_type == 'Polygon' and p.area > min_area]
    return [[[(round(x), round(y)) for x, y in r.coords] for r in [p.exterior, *p.interiors]] for p in parts]


def polygon(rings_):
    return Polygon(rings_[0], rings_[1:]).buffer(0)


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
            pieces = [p for p in (u.geoms if isinstance(u, MultiPolygon) else [u])
                      if p.area > 15 and p.distance(Point(point)) < STRAY_DISTANCE]
            if pieces:
                rings_ = [[(round(x, 1), round(y, 1)) for x, y in p.exterior.coords] for p in pieces]
        if rings_ is None:
            without_outline += 1
            x, z = point
            rings_ = [[(x - 6, z - 6), (x + 6, z - 6), (x + 6, z + 6), (x - 6, z + 6)]]
        shapes[key] = (rings_, point)
    return shapes, without_outline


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
        out[kind] = [[[(round(x), round(y)) for x, y in ring.coords] for ring in [p.exterior, *p.interiors]]
                     for p in (u.geoms if hasattr(u, 'geoms') else [u]) if p.area > 12]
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
    solid = unary_union([Polygon(r).buffer(0) for b in buildings for r in b['p'] if len(r) > 2]
                        + [polygon(p) for p in layers['bld']])
    blocks = solid.buffer(BLOCK_CLOSING).buffer(-BLOCK_CLOSING).buffer(SIDEWALK)
    walk = unary_union([polygon(p) for p in layers['walk']])
    streets = box(*MANHATTAN_BOX).difference(blocks)
    return rings(walk.difference(streets).union(blocks).simplify(0.8), min_area=12)


# ---------- etichette ----------
def street_labels(buildings, chunk=LABEL_CHUNK, gap=LABEL_GAP):
    """Nome di ogni strada, a tratti lungo la strada (posizione ricavata dalle porte degli indirizzi)."""
    by = collections.defaultdict(list)
    for b in buildings:
        if b['c'] and not b['s'].endswith('_pier'):
            by[b['s']].append(b['c'])
    out = []
    for s, pts in by.items():
        P = np.array(pts, float)
        if len(P) >= 2:
            u = np.linalg.eigh(np.cov((P - P.mean(0)).T))[1][:, 1]
        else:
            u = np.array([1., 0.])
        t = (P - P.mean(0)) @ u
        order = np.argsort(t)
        P, t = P[order], t[order]
        groups = [[0]]
        for i in range(1, len(P)):
            if t[i] - t[i - 1] > gap or t[i] - t[groups[-1][0]] > chunk:
                groups.append([i])
            else:
                groups[-1].append(i)
        segs = []
        for g in groups:
            Q = P[g]
            d = np.linalg.eigh(np.cov((Q - Q.mean(0)).T))[1][:, 1] if len(Q) >= 2 and np.ptp(t[g]) > 25 else u
            segs.append((len(g), float(np.ptp(t[g])), Q.mean(0), d))
        main = max(range(len(segs)), key=lambda i: (segs[i][1], segs[i][0]))
        for i, (_, _, c, d) in enumerate(segs):
            ang = float(np.degrees(np.arctan2(-d[1], d[0])))
            ang = ang - 180 if ang > 90 else ang + 180 if ang <= -90 else ang
            out.append([s, round(float(c[0])), round(float(c[1])), round(ang, 1), 0 if i == main else 1])
    return out


def add_game_labels(labels, game_labels):
    """Strade senza indirizzi: si usa l'etichetta che il gioco mette sulla strada."""
    have = {x[0] for x in labels}
    for l in game_labels:
        if l['s'] not in have:
            labels.append([l['s'], round(l['x']), round(l['z']), -90.0 if l['up'][0] else 0.0, 0])
            have.add(l['s'])
    return labels


# ---------- insieme ----------
def assemble(data):
    shapes, _ = building_shapes(data)
    layers = drop_hamptons_roads(background_layers(data.geometry))
    hamptons = [Point(pt).buffer(95, 8) for k, (_, pt) in shapes.items()
                if data.ref[k]['Neighbourhood'].endswith(HAMPTONS['prefix']) and pt[0] < HAMPTONS['x_max']]
    layers['hland'] = rings(unary_union(hamptons).buffer(120).buffer(-90).simplify(6))
    layers['base'] = [[[(x0, z0), (x1, z0), (x1, z1), (x0, z1)]] for x0, z0, x1, z1 in (MANHATTAN_BOX, INDUSTRY_BOX)]
    key, (x0, z0, x1, z1) = PIER
    shapes[key] = ([[(x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0)]], ((x0 + x1) / 2, (z0 + z1) / 2))

    buildings = []
    for key, t in data.ref.items():
        rings_, pt = shapes.get(key, ([], None))
        parts = [g for r in rings_ for g in _parts(Polygon(r).buffer(0)) if g.area > 1]
        inner = None
        if parts and pt:
            m = polylabel(min(parts, key=lambda g: g.distance(Point(pt))), 0.5)
            inner = [round(m.x, 1), round(m.y, 1)]
        buildings.append(dict(
            s=key[0], n=key[1], bt=t['BuildingType'], nb=t['Neighbourhood'], q=t['totalSqm'],
            u=data.sizes.get(t['BuildingSize']), z=t['BuildingSize'].split('_')[-1].upper() + str(t['BuildingVersion']),
            tr=t['trafficIndex'], c=[round(pt[0], 1), round(pt[1], 1)] if pt else None, m=inner,
            p=[[[round(a, 1), round(b, 1)] for a, b in r] for r in rings_]))
    layers['walk'] = street_corridors(buildings, layers)

    labels = add_game_labels(street_labels(buildings), data.labels)
    zones = {k: dict(box=data.zones[k], color=data.zone_colors[k]) for k in data.zones}
    return dict(buildings=buildings, bg=layers, zones=zones, names=data.names, streets=data.streets,
                labels=[[data.streets.get(s, s), x, z, a, p] for s, x, z, a, p in labels])


def _parts(g):
    return g.geoms if hasattr(g, 'geoms') else [g]
