"""Estrazione dei dati dal gioco. Tutto resta in memoria: nessun file intermedio."""
import collections
import json
import re
import struct

from .unity import GO_REF_OFFSET, Game, Scene, convex_hull, rotate

# scene dove vivono i controller degli edifici (con porta d'ingresso) e quelle con soli componenti
DOOR_LEVELS = ('level6', 'level8', 'level13', 'level14', 'level16')
COMPONENT_LEVELS = DOOR_LEVELS + ('level5',)
GEOMETRY_LEVELS = ('level5',) + DOOR_LEVELS
LABEL_LEVELS = ('level3', 'level5', 'level6')
ZONE_LEVEL = 'level3'
VILLA_LEVEL, VILLA_ASSETS = 'level16', 'sharedassets16.assets'

COMPONENT_CLASS = re.compile(r'BuildingController$|Villa|Mansion|CasinoController')
IGNORED_CLASSES = {'BuildingSignController', 'BuildingLogoSignController'}
RENDERER_FIELDS = ('renderers', 'renderersToHide', 'renderersToFade')
STREET_LABEL = re.compile(rb'<color=white>(ba:street_[a-z]+)</color>')
HOUSE_CLASS = 'CityHamptonsHouseController'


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
    """Dimensioni degli edifici, nomi delle strade, colori dei quartieri, testi italiani."""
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
        if 'cityMapZoneColor' in t:
            c = t['cityMapZoneColor']
            colors[t['neighbourhood']] = '#%02x%02x%02x' % tuple(round(c[x] * 255) for x in 'rgb')
    locale = json.load(open(game.path('StreamingAssets', 'locale', 'it.json'), encoding='utf-8-sig'))
    names = {k: v for k, v in locale.items()
             if k.startswith(('ba:businesstype_', 'ba:buildingtype_', 'ba:neighborhood_'))}
    return sizes, streets, colors, names


# ---------- edifici: porte e componenti ----------
def scan_components(game):
    """({indirizzo: posizione della porta}, {indirizzo: [componenti con i loro renderer]}).

    Un solo passaggio sulle scene: per ogni controller si legge a quale edificio appartiene,
    quali renderer lo disegnano e, per i CityBuildingController, dove e' la porta d'ingresso.
    """
    doors, comps = {}, collections.defaultdict(list)
    for level in COMPONENT_LEVELS:
        scene = Scene(game, level)
        for o in scene.monobehaviours():
            script = game.script_of(o)
            if not script or not COMPONENT_CLASS.search(script[0]) or script[0] in IGNORED_CLASSES:
                continue
            try:
                t = game.typed(o, script)
            except Exception:
                continue
            ptr = t.get('building')
            _, building = scene.deref(ptr) if ptr else (None, None)
            if building is None:
                continue
            key = address(game.typed(building))
            ids = sorted({p['m_PathID'] for f in RENDERER_FIELDS for p in t.get(f, []) if not p['m_FileID']})
            comps[key].append(dict(level=level, rend=ids))
            if script[0] == 'CityBuildingController' and level in DOOR_LEVELS and key not in doors:
                doors[key] = door_position(scene, t)
    return doors, dict(comps)


def door_position(scene, controller):
    entrances = controller['entranceDoors']
    entrances = entrances if isinstance(entrances, list) else [entrances]
    doors = [scene.to_world(e['doorTransform']['m_PathID']) for e in entrances
             if e['doorTransform']['m_PathID'] and not e['doorTransform']['m_FileID']]
    if doors:
        return doors[0]
    go = scene.tree(controller['m_GameObject']['m_PathID'])
    return scene.to_world(scene.transform_of(go))


def scan_villas(game, missing):
    """Posizione delle ville (Hamptons) che non hanno un controller con porta."""
    scene = Scene(game, VILLA_LEVEL)
    shared = game.load(VILLA_ASSETS)[1]
    externals = [x.path.split('/')[-1] for x in scene.af.externals]
    slot = externals.index(VILLA_ASSETS) + 1
    wanted = {}
    for pid, o in shared.objects.items():
        script = game.script_of(o) if o.type.name == 'MonoBehaviour' else None
        if not script or 'Building' not in script[0]:
            continue
        try:
            key = address(game.typed(o, script))
        except Exception:
            continue
        if key in missing:
            wanted[struct.pack('<iq', slot, pid)] = key
    positions = {}
    for o in scene.monobehaviours():
        raw = o.get_raw_data()
        for pattern, key in wanted.items():
            if pattern in raw:
                script = game.script_of(o)[0]
                go = scene.tree(struct.unpack_from('<q', raw, GO_REF_OFFSET)[0])
                p = scene.to_world(scene.transform_of(go))
                if key not in positions or script == HOUSE_CLASS:
                    positions[key] = (p[0], p[2])
    return positions


# ---------- geometria ----------
class Geometry:
    """Impronta a terra (guscio convesso) di ogni MeshRenderer delle scene."""

    def __init__(self):
        self.records, self.index = [], {}

    def hulls(self, level, ids):
        return [self.records[self.index[(level, i)]] for i in ids if (level, i) in self.index]


def _box_corners(box):
    c, e = box['m_Center'], box['m_Extent']
    return [(c['x'] + sx * e['x'], c['y'] + sy * e['y'], c['z'] + sz * e['z'])
            for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]


def scan_geometry(game):
    geo, meshes, materials = Geometry(), {}, {}
    for level in GEOMETRY_LEVELS:
        scene = Scene(game, level)
        for o in scene.env.objects:
            if o.type.name != 'MeshRenderer':
                continue
            r = o.read_typetree()
            go = scene.objs[r['m_GameObject']['m_PathID']].read_typetree()
            mesh_filter = transform = None
            for c in go['m_Component']:
                comp = scene.objs[c['component']['m_PathID']]
                if comp.type.name == 'MeshFilter':
                    mesh_filter = comp.read_typetree()
                if comp.type.name == 'Transform':
                    transform = comp.path_id
            if not mesh_filter or transform is None:
                continue
            owner, mesh = scene.deref(mesh_filter['m_Mesh'])
            if mesh is None:
                continue
            key = (owner.name, mesh.path_id)
            if key not in meshes:
                m = mesh.read_typetree()
                meshes[key] = (m['m_LocalAABB'], [s['localAABB'] for s in m['m_SubMeshes']])
            aabb, sub_boxes = meshes[key]
            batch = r.get('m_StaticBatchInfo', {})
            if batch.get('subMeshCount', 0):
                first = batch['firstSubMesh']
                boxes, start = sub_boxes[first:first + batch['subMeshCount']], r['m_StaticBatchRoot']['m_PathID']
            else:
                boxes, start = [aabb], transform
            pts = [scene.to_world(start, corner) for box in boxes for corner in _box_corners(box)]
            mats = []
            for ptr in r['m_Materials']:
                owner, mat = scene.deref(ptr)
                if mat is None:
                    continue
                mk = (owner.name, mat.path_id)
                if mk not in materials:
                    materials[mk] = mat.read_typetree()['m_Name']
                mats.append(materials[mk])
            geo.records.append(dict(go=go['m_Name'], mats=mats, enabled=r['m_Enabled'],
                                    hull=convex_hull([(round(p[0], 1), round(p[2], 1)) for p in pts])))
            geo.index[(level, o.path_id)] = len(geo.records) - 1
    return geo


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
            go = scene.tree(struct.unpack_from('<q', raw, GO_REF_OFFSET)[0])
            tp = scene.transform_of(go)
            p, q = scene.to_world(tp), scene.rotation(tp)
            up = rotate(q, (0, 1, 0))
            labels.append(dict(s=m.group(1).decode(), x=p[0], z=p[2], up=(round(up[0]), round(up[2]))))
    return labels


def scan_zones(game, neighbourhoods):
    """Rettangolo di ogni quartiere: MeshRenderer della scena della citta' con il nome del quartiere."""
    scene = Scene(game, ZONE_LEVEL)
    zones = {}
    for o in scene.env.objects:
        if o.type.name != 'MeshRenderer':
            continue
        go = scene.objs[o.read_typetree()['m_GameObject']['m_PathID']].read_typetree()
        key = 'ba:neighborhood_' + go['m_Name'].lower()
        if key not in neighbourhoods:
            continue
        mesh_filter = next(scene.objs[c['component']['m_PathID']].read_typetree() for c in go['m_Component']
                           if scene.objs[c['component']['m_PathID']].type.name == 'MeshFilter')
        _, mesh = scene.deref(mesh_filter['m_Mesh'])
        tp = scene.transform_of(go)
        pts = [scene.to_world(tp, c) for c in _box_corners(mesh.read_typetree()['m_LocalAABB'])]
        xs, zs = [p[0] for p in pts], [p[2] for p in pts]
        zones[key] = [round(min(xs)), round(min(zs)), round(max(xs)), round(max(zs))]
    return dict(sorted(zones.items()))


class GameData:
    """Tutto cio' che serve al disegno, letto dal gioco."""

    def __init__(self, data_dir):
        game = Game(data_dir)
        self.ref = read_registry(game)
        self.sizes, self.streets, self.zone_colors, self.names = read_tables(game)
        self.doors, self.components = scan_components(game)
        self.villas = scan_villas(game, {k for k in self.ref if k not in self.components})
        self.geometry = scan_geometry(game)
        self.labels = scan_street_labels(game)
        self.zones = scan_zones(game, self.zone_colors)
