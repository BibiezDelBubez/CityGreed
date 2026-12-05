"""Geometria: impronta a terra (guscio convesso) di ogni MeshRenderer delle scene."""
from .maths import box_corners, convex_hull
from .scan_buildings import DOOR_LEVELS
from .unity import Scene

GEOMETRY_LEVELS = ('level5',) + DOOR_LEVELS


# ---------- geometria ----------
class Geometry:
    """Impronta a terra (guscio convesso) di ogni MeshRenderer delle scene."""

    def __init__(self):
        self.records, self.index = [], {}

    def hulls(self, level, ids):
        return [self.records[self.index[(level, i)]] for i in ids if (level, i) in self.index]


def scan_geometry(game):
    geo, meshes, materials = Geometry(), {}, {}
    for level in GEOMETRY_LEVELS:
        scene = Scene(game, level)
        for o, r, go in scene.mesh_renderers():
            mesh_filter, transform = scene.component(go, 'MeshFilter'), scene.transform_of(go)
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
            pts = [scene.to_world(start, corner) for box in boxes for corner in box_corners(box)]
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
