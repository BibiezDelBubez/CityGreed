"""La citta' vista dall'alto: nomi delle strade e rettangoli dei quartieri."""
import re

from .maths import box_corners, rotate
from .scan_tables import NEIGHBOURHOOD
from .unity import Scene

LABEL_LEVELS = ('level3', 'level5', 'level6')
ZONE_LEVEL = 'level3'
STREET_LABEL = re.compile(rb'<color=white>(ba:street_[a-z]+)</color>')


# ---------- etichette delle strade e quartieri ----------
def scan_street_labels(game):
    labels = []
    for level in LABEL_LEVELS:
        scene = Scene(game, level)
        for o in scene.monobehaviours():
            raw = o.get_raw_data()
            m = STREET_LABEL.search(raw)
            if not m:
                continue
            go = scene.game_object_of(raw)
            p, q = scene.world_position(go), scene.rotation(scene.transform_of(go))
            up = rotate(q, (0, 1, 0))
            labels.append(dict(s=m.group(1).decode(), x=p[0], z=p[2], up=(round(up[0]), round(up[2]))))
    return labels


def scan_zones(game, neighbourhoods):
    """Rettangolo di ogni quartiere: MeshRenderer della scena della citta' con il nome del quartiere."""
    scene = Scene(game, ZONE_LEVEL)
    zones = {}
    for _, _, go in scene.mesh_renderers():
        key = NEIGHBOURHOOD + go['m_Name'].lower()
        if key not in neighbourhoods:
            continue
        mesh_filter = scene.component(go, 'MeshFilter')
        _, mesh = scene.deref(mesh_filter['m_Mesh'])
        tp = scene.transform_of(go)
        pts = [scene.to_world(tp, c) for c in box_corners(mesh.read_typetree()['m_LocalAABB'])]
        xs, zs = [p[0] for p in pts], [p[2] for p in pts]
        zones[key] = [round(min(xs)), round(min(zs)), round(max(xs)), round(max(zs))]
    return dict(sorted(zones.items()))
