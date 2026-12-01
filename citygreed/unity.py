"""Lettura dei file Unity del gioco: classi, trasformazioni 3D e riferimenti tra file.

Tutto cio' che negli script di estrazione era ripetuto (tabella delle classi, matematica dei
quaternioni, risalita della gerarchia dei Transform, caricamento dei file) vive solo qui.
"""
import glob
import os
import struct

import UnityPy
from UnityPy.helpers.TypeTreeGenerator import TypeTreeGenerator

UNITY_VERSION = "2022.3.62f2"
ASSEMBLY = "BigAmbitions"
SCRIPT_REF_OFFSET = 20   # offset del PPtr<MonoScript> nei dati grezzi di un MonoBehaviour
GO_REF_OFFSET = 4        # offset del PPtr<GameObject>


# ---------- matematica dei quaternioni ----------
def qmul(a, b):
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
            aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)


def rotate(q, v):
    x, y, z, w = q
    vx, vy, vz = v
    tx, ty, tz = 2 * (y * vz - z * vy), 2 * (z * vx - x * vz), 2 * (x * vy - y * vx)
    return (vx + w * tx + y * tz - z * ty, vy + w * ty + z * tx - x * tz, vz + w * tz + x * ty - y * tx)


def quat(d):
    return (d['x'], d['y'], d['z'], d['w'])


def convex_hull(points):
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower, upper = [], []
    for seq, out in ((pts, lower), (reversed(pts), upper)):
        for p in seq:
            while len(out) >= 2 and cross(out[-2], out[-1], p) <= 0:
                out.pop()
            out.append(p)
    return lower[:-1] + upper[:-1]


# ---------- il gioco ----------
class Game:
    """Cartella `Big Ambitions_Data`: file di scena, asset condivisi, bundle e tabella delle classi."""

    def __init__(self, data_dir):
        self.dir = data_dir
        self._loaded = {}
        self._nodes = {}
        self._gen = None
        self.scripts = self._read_scripts()

    def path(self, *parts):
        return os.path.join(self.dir, *parts)

    def find(self, pattern):
        """File dentro StreamingAssets (ricerca ricorsiva); primo risultato in ordine alfabetico."""
        hits = sorted(glob.glob(self.path('StreamingAssets', '**', pattern), recursive=True))
        if not hits:
            raise FileNotFoundError(pattern)
        return hits[0]

    def load(self, name):
        """(Environment, SerializedFile) di un file in `Big Ambitions_Data`; None se manca."""
        name = os.path.basename(name)
        if name not in self._loaded:
            p = self.path(name)
            if not os.path.exists(p):
                self._loaded[name] = None
            else:
                env = UnityPy.load(p)
                self._loaded[name] = (env, next(iter(env.files.values())))
        return self._loaded[name]

    def bundle_objects(self, pattern, type_name='MonoBehaviour'):
        env = UnityPy.load(self.find(pattern))
        return [o for o in env.objects if o.type.name == type_name]

    def _read_scripts(self):
        _, af = self.load('globalgamemanagers.assets')
        out = {}
        for pid, o in af.objects.items():
            if o.type.name == 'MonoScript':
                t = o.read_typetree()
                out[pid] = (t['m_ClassName'], t['m_AssemblyName'], t['m_Namespace'])
        return out

    @property
    def generator(self):
        if self._gen is None:
            self._gen = TypeTreeGenerator(UNITY_VERSION)
            for dll in glob.glob(self.path('Managed', '*.dll')):
                self._gen.load_dll(open(dll, 'rb').read())
        return self._gen

    def script_of(self, obj):
        """(classe, assembly, namespace) di un MonoBehaviour, oppure None."""
        return self.scripts.get(struct.unpack_from('<q', obj.get_raw_data(), SCRIPT_REF_OFFSET)[0])

    def typed(self, obj, script=None):
        """Campi di un MonoBehaviour come dizionario, usando la classe del gioco."""
        cls, _, ns = script or self.script_of(obj)
        key = (ns + '.' if ns else '') + cls
        if key not in self._nodes:
            self._nodes[key] = self.generator.get_nodes_up(ASSEMBLY, key)
        return obj.parse_as_dict(self._nodes[key])


class Scene:
    """Un file di scena (`levelN`) o di asset: gerarchia dei Transform e riferimenti esterni."""

    def __init__(self, game, name):
        self.game, self.name = game, name
        self.env, self.af = game.load(name)
        self.objs = self.af.objects
        self._tr = {}

    def tree(self, pid):
        if pid not in self._tr:
            self._tr[pid] = self.objs[pid].read_typetree()
        return self._tr[pid]

    def deref(self, ptr):
        """(file, oggetto) puntato da un PPtr; (None, None) se nullo o in un file mancante."""
        if not ptr['m_PathID']:
            return None, None
        if ptr['m_FileID'] == 0:
            return self.af, self.objs.get(ptr['m_PathID'])
        loaded = self.game.load(self.af.externals[ptr['m_FileID'] - 1].path)
        return (None, None) if loaded is None else (loaded[1], loaded[1].objects.get(ptr['m_PathID']))

    def transform_of(self, go_tree):
        for c in go_tree['m_Component']:
            if self.objs[c['component']['m_PathID']].type.name in ('Transform', 'RectTransform'):
                return c['component']['m_PathID']

    def to_world(self, transform_pid, point=(0.0, 0.0, 0.0)):
        """Punto locale -> coordinate di mondo (x = est, z = nord), risalendo i Transform."""
        p, cur = point, transform_pid
        while cur:
            t = self.tree(cur)
            s, l = t['m_LocalScale'], t['m_LocalPosition']
            p = rotate(quat(t['m_LocalRotation']), (p[0] * s['x'], p[1] * s['y'], p[2] * s['z']))
            p = (p[0] + l['x'], p[1] + l['y'], p[2] + l['z'])
            cur = t['m_Father']['m_PathID']
        return p

    def rotation(self, transform_pid):
        q, cur = (0, 0, 0, 1), transform_pid
        while cur:
            t = self.tree(cur)
            q = qmul(quat(t['m_LocalRotation']), q)
            cur = t['m_Father']['m_PathID']
        return q

    def monobehaviours(self):
        for o in self.env.objects:
            if o.type.name == 'MonoBehaviour':
                yield o
