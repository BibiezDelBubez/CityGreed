"""Edifici: dove e' la porta d'ingresso, quali componenti li disegnano, dove stanno le ville."""
import collections
import re
import struct

from .scan_tables import address
from .unity import Scene

# scene dove vivono i controller degli edifici (con porta d'ingresso) e quelle con soli componenti
DOOR_LEVELS = ('level6', 'level8', 'level13', 'level14', 'level16')
COMPONENT_LEVELS = DOOR_LEVELS + ('level5',)
VILLA_LEVEL, VILLA_ASSETS = 'level16', 'sharedassets16.assets'
COMPONENT_CLASS = re.compile(r'BuildingController$|Villa|Mansion|CasinoController')
IGNORED_CLASSES = {'BuildingSignController', 'BuildingLogoSignController'}
RENDERER_FIELDS = ('renderers', 'renderersToHide', 'renderersToFade')
HOUSE_CLASS = 'CityHamptonsHouseController'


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
    return scene.world_position(scene.tree(controller['m_GameObject']['m_PathID']))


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
                p = scene.world_position(scene.game_object_of(raw))
                if key not in positions or script == HOUSE_CLASS:
                    positions[key] = (p[0], p[2])
    return positions
