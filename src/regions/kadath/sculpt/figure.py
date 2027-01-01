"""Cloth, thinning, shade and the file for the figures of Kadath. y is up here, Blender gets its z."""
import json
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

F = np.float32
over = lambda p: np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)
back = lambda p: np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


def solid(name, xyz, faces):
    me = bpy.data.meshes.new(name)
    n = faces.shape[1]
    me.vertices.add(len(xyz))
    me.vertices.foreach_set('co', over(np.asarray(xyz, F)).astype(F).ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set('vertex_index', faces.astype(np.int32).ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start', np.arange(0, faces.size, n, dtype=np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(faces), bool))
    me.update(calc_edges=True)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def points(me):
    xyz = np.empty(len(me.vertices) * 3, F)
    me.vertices.foreach_get('co', xyz)
    return back(xyz.reshape(-1, 3))


def drop(ob):
    me = ob.data
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)


def thin(xyz, faces, triangles, care=None, normal=None, uv=None):
    """Fewer triangles where the form is calm. Normals and charts come from the fine mesh."""
    ob = solid('thin', xyz, faces)
    count = len(faces) * (faces.shape[1] - 2)
    m = ob.modifiers.new('thin', 'DECIMATE')
    m.ratio = min(1, triangles / count)
    if care is not None:
        g = ob.vertex_groups.new(name='care')
        for level in range(1, 11):
            hit = np.nonzero(np.round(care * 10) == level)[0]
            g.add(hit.tolist(), level / 10, 'REPLACE')
        m.vertex_group, m.vertex_group_factor, m.invert_vertex_group = 'care', 1.6, True
    done = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    p = points(done)
    done.calc_loop_triangles()
    t = np.empty(len(done.loop_triangles) * 3, np.int32)
    done.loop_triangles.foreach_get('vertices', t)
    drop(ob)
    bpy.data.meshes.remove(done)
    t = t.reshape(-1, 3)
    if normal is None:
        return p, t
    # Each kept point reads its place on the fine mesh.
    tree = BVHTree.FromPolygons(np.asarray(xyz, float).tolist(), faces.tolist())
    n, c = np.empty((len(p), 3)), np.empty((len(p), 2))
    for i, q in enumerate(p.tolist()):
        at, _, f, _ = tree.find_nearest(q)
        ids = faces[f]
        w = 1 / (np.linalg.norm(xyz[ids] - np.array(at), axis=1) ** 2 + 1e-9)
        w /= w.sum()
        n[i], c[i] = w @ normal[ids], w @ uv[ids]
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    return p, t, n, c


def grid(pts, columns, rows, closed=False, u=1., v=1., up=False):
    """A sheet of columns, each of them rows long. The seam of a closed one is doubled for its chart."""
    g = np.asarray(pts, float).reshape(columns, rows, 3)
    if closed:
        g = np.concatenate([g, g[:1]], 0)
    a, b = np.gradient(g, axis=0), np.gradient(g, axis=1)
    if closed:
        a[0] = a[-1] = (g[1] - g[-2]) / 2
    n = np.cross(b, a) if not up else np.cross(a, b)
    n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-12)
    w = g.shape[0]
    i, j = np.meshgrid(np.arange(w - 1), np.arange(rows - 1), indexing='ij')
    k = (i * rows + j).ravel()
    t = np.concatenate([np.stack([k, k + 1, k + rows + 1], 1), np.stack([k, k + rows + 1, k + rows], 1)])
    if up:
        t = t[:, ::-1]
    uv = np.stack(np.meshgrid(np.arange(w) * u, -np.arange(rows) * v, indexing='ij'), 2)
    # Folds are longer than the way round them: measure the chart along the cloth.
    along = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=2).mean(1))])
    if u != 1:
        uv[:, :, 0] = along[:, None]
    return g.reshape(-1, 3), t, n.reshape(-1, 3), uv.reshape(-1, 2)


def drape(pts, columns, rows, closed, under, pin, frames, stiff=1., mass=.3, floor=None, wind=None, extra=(), gap=.006):
    """Lets a sheet fall on the body and come to rest."""
    scene = bpy.context.scene
    w = columns if closed else columns - 1
    i, j = np.meshgrid(np.arange(w), np.arange(rows - 1), indexing='ij')
    i, j = i.ravel(), j.ravel()
    q = np.stack([i * rows + j, i * rows + j + 1, (i + 1) % columns * rows + j + 1, (i + 1) % columns * rows + j], 1)
    ob = solid('cloth', pts, q)
    held = ob.vertex_groups.new(name='pin')
    held.add([a * rows + b for a in range(columns) for b in range(rows) if pin(a, b)], 1, 'REPLACE')
    m = ob.modifiers.new('cloth', 'CLOTH')
    s = m.settings
    s.quality, s.mass, s.vertex_group_mass = 5, mass, 'pin'
    s.tension_stiffness = s.compression_stiffness = 25
    s.shear_stiffness, s.bending_stiffness = 6, stiff
    s.tension_damping = s.compression_damping = 12
    s.air_damping = 2.5
    c = m.collision_settings
    c.use_collision, c.distance_min, c.collision_quality, c.use_self_collision = True, gap, 2, True
    c.self_distance_min = .004
    m.point_cache.frame_end = frames
    others = []

    def wall(name, xyz, faces, outer=.006):
        o = solid(name, xyz, faces)
        o.modifiers.new('hit', 'COLLISION')
        o.collision.thickness_outer, o.collision.thickness_inner, o.collision.cloth_friction = outer, .1, 8
        others.append(o)
    wall('body', *under)
    for sheet, a, b, ring in extra:
        wall('sheet', *grid(sheet, a, b, closed=ring)[:2])
    if floor is not None:
        e = 4
        wall('floor', np.array([(-e, floor - .006, -e), (-e, floor - .006, e), (e, floor - .006, e), (e, floor - .006, -e)]), np.array([[0, 1, 2, 3]]))
    for frame in range(1, frames + 1):
        scene.frame_set(frame)
    done = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    p = points(done)
    bpy.data.meshes.remove(done)
    for o in [ob, *others]:
        drop(o)
    scene.frame_set(1)
    return p


def finer(pts, columns, rows, closed):
    """Twice the points along a smooth curve through the old ones."""
    g = np.asarray(pts, float).reshape(columns, rows, 3)
    for axis, ring in ((0, closed), (1, False)):
        g = np.moveaxis(g, axis, 0)
        n = len(g)
        at = lambda i: g[i % n] if ring else g[np.clip(i, 0, n - 1)]
        i = np.arange(n if ring else n - 1)
        mid = (9 * (at(i) + at(i + 1)) - at(i - 1) - at(i + 2)) / 16
        new = np.empty((n + len(i), *g.shape[1:]))
        new[0::2], new[1::2] = g, mid
        g = np.moveaxis(new, 0, axis)
    return g.reshape(-1, 3), g.shape[0], g.shape[1]


class Cast:
    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.parts = []

    @staticmethod
    def without(gone, xyz, tri, normal):
        tri = tri[~gone[tri].all(1)]
        used, tri = np.unique(tri, return_inverse=True)
        return xyz[used], tri.reshape(-1, 3), normal[used]

    def add(self, ink, xyz, tri, normal, uv, both=False, arm=0, fore=0, head=0):
        n = len(xyz)
        share = np.stack([np.broadcast_to(np.asarray(a, float), n) for a in (arm, fore, head)], 1)
        self.parts.append(dict(ink=ink, xyz=np.asarray(xyz, F), tri=np.asarray(tri, np.uint32), normal=np.asarray(normal, F), uv=np.asarray(uv, F), share=share.astype(F), both=both))

    @property
    def triangles(self):
        return sum(len(p['tri']) for p in self.parts)

    def shade(self, log, rays=28, reach=.35):
        """The share of open air over every point."""
        base, xyz, tri = 0, [], []
        for p in self.parts:
            xyz.append(p['xyz'])
            tri.append(p['tri'] + base)
            base += len(p['xyz'])
        tree = BVHTree.FromPolygons(np.concatenate(xyz).tolist(), np.concatenate(tri).tolist())
        i = np.arange(rays) + .5
        z, t = np.sqrt(1 - i / rays), i * 2.39996
        dome = np.stack([np.cos(t) * np.sqrt(1 - z * z), np.sin(t) * np.sqrt(1 - z * z), z], 1)
        for p in self.parts:
            n = p['normal'].astype(float)
            u = np.cross(n, np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]))
            u /= np.linalg.norm(u, axis=1, keepdims=True)
            v = np.cross(n, u)
            tone = np.empty(len(n), F)
            for k in range(len(n)):
                way = dome @ np.stack([u[k], v[k], n[k]])
                at = p['xyz'][k] + n[k] * .003
                open_ = 0.
                for w in way:
                    hit = tree.ray_cast(Vector(at), Vector(w), reach)
                    open_ += 1 if hit[0] is None else (hit[3] / reach) * .8
                tone[k] = open_ / rays
            p['tone'] = tone
        log('shade')

    def write(self, path, **info):
        head, blob = [], []
        for p in self.parts:
            head.append(dict(ink=p['ink'], both=p['both'], vertices=len(p['xyz']), triangles=len(p['tri'])))
            blob += [p[k].tobytes() for k in ('xyz', 'normal', 'uv', 'share', 'tone')] + [p['tri'].tobytes()]
        text = json.dumps(dict(parts=head, **info)).encode()
        text += b' ' * (-len(text) % 4)
        with open(path, 'wb') as f:
            f.write(np.uint32(len(text)).tobytes() + text + b''.join(blob))
