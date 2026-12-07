"""Dai dati grezzi del gioco ai dati della mappa: unisce sagome, sfondo, quartieri ed etichette."""
from shapely.geometry import Point
from shapely.ops import polylabel, unary_union

from .background import (HAMPTONS, INDUSTRY_BOX, MANHATTAN_BOX, background_layers, drop_hamptons_roads, street_corridors)
from .labels import add_game_labels, street_labels
from .shapes import building_shapes, polygon, polygons_of, rectangle, rings

PIER = (('ba:street_pier', 5), (-199, -486, -187, -474))   # molo senza modello 3D proprio


# ---------- insieme ----------
def assemble(data):
    shapes, _ = building_shapes(data)
    layers = drop_hamptons_roads(background_layers(data.geometry))
    hamptons = [Point(pt).buffer(95, 8) for k, (_, pt) in shapes.items()
                if data.ref[k]['Neighbourhood'].endswith(HAMPTONS['prefix']) and pt[0] < HAMPTONS['x_max']]
    layers['hland'] = rings(unary_union(hamptons).buffer(120).buffer(-90).simplify(6))
    layers['base'] = [[rectangle(*area)] for area in (MANHATTAN_BOX, INDUSTRY_BOX)]
    key, (x0, z0, x1, z1) = PIER
    shapes[key] = ([rectangle(x0, z0, x1, z1, closed=True)], ((x0 + x1) / 2, (z0 + z1) / 2))

    buildings = []
    for key, t in data.ref.items():
        rings_, pt = shapes.get(key, ([], None))
        parts = [g for r in rings_ for g in polygons_of(polygon([r])) if g.area > 1]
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
    return dict(buildings=buildings, bg=layers, zones=zones, names=data.names, itemsEn=data.items_en, streets=data.streets,
                labels=[[data.streets.get(s, s), x, z, a, p] for s, x, z, a, p in labels])
