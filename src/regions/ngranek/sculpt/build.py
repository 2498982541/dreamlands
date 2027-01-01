"""Carves Ngranek. Run by build.sh, once for each part: climb or likeness."""
import json
import os
import sys
import time
sys.path.insert(0, os.path.dirname(__file__))
import bpy
import numpy as np
import field
import nets

part, ground, out = sys.argv[sys.argv.index('--') + 1:][:3]
os.makedirs(out, exist_ok=True)
rock = field.Rock(ground)
F = np.float32
started = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.render.threads_mode = 'FIXED'
scene.render.threads = 2


def log(*words):
    print(f'{time.time() - started:.0f}s', *words, flush=True)


def reach_of_way(x, z):
    return rock.ground(2, x, z)


# The bare part of the way belongs to the climb, the spur and the cirque behind it to the likeness.
def climb_share(x, z):
    return np.minimum(38 - reach_of_way(x, z), np.maximum(z + 74, x - 60))


def surface(x, y, z):
    s = rock(x, y, z)
    share = climb_share(x, z)
    # The two casts cross: each dives under the other before it ends.
    if part == 'likeness':
        return s + .45 * field.smooth((share + 5) / 3) + 1.3 * field.smooth((share - 4) / 4)
    return s + 1.6 * field.smooth((2.6 - share) / 2.6)


def wanted(corner, size):
    x, z = np.meshgrid(np.linspace(corner[0], corner[0] + size, 6, dtype=F), np.linspace(corner[2], corner[2] + size, 6, dtype=F))
    share = climb_share(x, z)
    if rock.ground(1, x, z).max() < -2:
        return False
    return share.max() > -1 if part == 'climb' else share.min() < 11


def mesh_object(name, xyz, faces):
    me = bpy.data.meshes.new(name)
    n = faces.shape[1]
    me.vertices.add(len(xyz))
    me.vertices.foreach_set('co', xyz.astype(F).ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set('vertex_index', faces.astype(np.int32).ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start', np.arange(0, faces.size, n, dtype=np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(faces), bool))
    me.update(calc_edges=True)
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def arrays(ob):
    me = ob.data
    xyz = np.empty(len(me.vertices) * 3, F)
    me.vertices.foreach_get('co', xyz)
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('vertices', tri)
    return xyz.reshape(-1, 3), tri.reshape(-1, 3)


def compact(xyz, faces):
    used = np.unique(faces)
    index = np.zeros(len(xyz), np.int64)
    index[used] = np.arange(len(used))
    return xyz[used], index[faces]


def face_box(x, y, z):
    """Inside the block that holds head and ears."""
    u, v, f = rock.local(x, y, z)
    return np.minimum(np.minimum(128 - np.abs(u), np.minimum(v + 78, 296 - v)), f + 74)


def close_by(x, y, z):
    return 92 - np.sqrt((x - 4) ** 2 + (y * .8) ** 2 + (z + 8) ** 2)


# Three nets of their own density. Each runs a little under the next.
def net(low, high, step, region, triangles, keep=None):
    xyz, quads = nets.extract(surface, low, high, step, lambda c, s: wanted(c, s) and (keep is None or keep(c, s)), 2, 11)
    mid = xyz[quads].mean(1)
    held = (rock.ground(1, mid[:, 0], mid[:, 2]) > -1) & region(*mid.T)
    xyz, quads = compact(xyz, quads[held])
    log('dense', len(xyz), len(quads))
    return xyz, quads, triangles


def thinned(xyz, quads, triangles):
    ob = mesh_object(part, xyz, quads)
    if part == 'climb':
        near = field.smooth((16 - reach_of_way(xyz[:, 0], xyz[:, 2])) / 9) * field.smooth((12 - np.abs(xyz[:, 1] - rock.ground(4, xyz[:, 0], xyz[:, 2]) - 4)) / 6)
        group = ob.vertex_groups.new(name='keep')
        for level in range(1, 5):
            group.add(np.nonzero(np.round(near * 4) == level)[0].tolist(), level / 4, 'REPLACE')
    thin = ob.modifiers.new('thin', 'DECIMATE')
    thin.ratio = min(1, triangles / (2 * len(quads)))
    if part == 'climb':
        thin.vertex_group = 'keep'
        thin.vertex_group_factor = .62
        thin.invert_vertex_group = True
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier='thin')
    out = arrays(ob)
    bpy.data.objects.remove(ob)
    log('thin', len(out[0]), len(out[1]))
    return out


if part == 'climb':
    # Of the drop only what a walker sees when he looks over the edge, the terrain has the rest.
    ledge = lambda x, y, z: 46 - np.sqrt((x - 6) ** 2 + (.8 * y) ** 2 + z * z)
    seen = lambda x, y, z: (climb_share(x, z) > 0) & (y > rock.ground(4, x, z) - 92)
    pieces = [
        net((-60, -350, -110), (640, 150, 215), 1.0, lambda x, y, z: seen(x, y, z) & (ledge(x, y, z) < 1), 82000),
        net((-46, -62, -76), (54, 62, 48), .55, lambda x, y, z: seen(x, y, z) & (ledge(x, y, z) > -.6), 48000),
    ]
else:
    f = rock.face
    hull = lambda c, s: face_box(*(np.array([c[a] + s / 2], F) for a in range(3)))[0] > -s
    inside = lambda x, z: climb_share(x, z) < 9
    pieces = [
        net((-756, -440, -760), (212, 900, 20), 1.8, lambda x, y, z: inside(x, z) & (face_box(x, y, z) < 1) & (close_by(x, y, z) < 1), 112000),
        net((-360, -140, -520), (0, 260, -270), .9, lambda x, y, z: face_box(x, y, z) > -.8, 84000, hull),
        net((-60, -100, -104), (96, 118, 20), .6, lambda x, y, z: inside(x, z) & (close_by(x, y, z) > -.8), 54000),
    ]
# The workers of a net fork, which Blender survives only before it has touched a mesh.
pieces = [thinned(*p) for p in pieces]
base = np.cumsum([0] + [len(p[0]) for p in pieces])
xyz = np.concatenate([p[0] for p in pieces])
tri = np.concatenate([p[1] + base[k] for k, p in enumerate(pieces)])
ob = mesh_object(part, xyz, tri)
bpy.context.view_layer.objects.active = ob
ob.select_set(True)

# Smooth normals of the field itself, so facets do not show.
normal = np.zeros_like(xyz)
x, y, z = xyz.T
probe = .8
for a in range(3):
    d = np.zeros(3, F)
    d[a] = probe
    normal[:, a] = rock(x + d[0], y + d[1], z + d[2], False) - rock(x - d[0], y - d[1], z - d[2], False)
normal /= np.linalg.norm(normal, axis=1, keepdims=True) + 1e-9
across = np.cross(xyz[tri[:, 1]] - xyz[tri[:, 0]], xyz[tri[:, 2]] - xyz[tri[:, 0]])
shell = np.zeros_like(xyz)
for a in range(3):
    np.add.at(shell, tri[:, a], across)
shell /= np.linalg.norm(shell, axis=1, keepdims=True) + 1e-9
# Broken rock keeps its facets, polished stone has none.
polish = rock.sample(x, y, z, False)[1]
normal = normal * (.25 + .75 * polish[:, None]) + shell * (.95 - .6 * polish[:, None])
normal /= np.linalg.norm(normal, axis=1, keepdims=True) + 1e-9

# Curvature: how far the field around a point bends away, at two scales.
def bend(r):
    s = -6 * rock(x, y, z)
    for a in range(3):
        for k in (-r, r):
            d = np.zeros(3, F)
            d[a] = k
            s = s + rock(x + d[0], y + d[1], z + d[2])
    return s / (6 * r)


curve = np.clip(bend(2.2) * 1.5 + bend(7) * 1.2, -1, 1)
log('normals')

# Occlusion from Cycles, a value for every vertex.
world = bpy.data.worlds.new('sky')
scene.world = world
world.light_settings.distance = 70
colours = ob.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
ob.data.color_attributes.active_color = colours
paint = bpy.data.materials.new('rock')
paint.use_nodes = True
ob.data.materials.append(paint)
scene.cycles.samples = 24
scene.render.bake.target = 'VERTEX_COLORS'
bpy.ops.object.bake(type='AO')
ao = np.empty(len(xyz) * 4, F)
colours.data.foreach_get('color', ao)
ao = ao.reshape(-1, 4)[:, 0]
log('occlusion', ao.mean())
with open(f'{out}/{part}.bin', 'wb') as target:
    np.array([len(xyz), len(tri)], np.uint32).tofile(target)
    sun = np.tile(np.array([6, 18.3], F), (len(xyz), 1))
    np.concatenate([xyz, normal, ao[:, None], curve[:, None], polish[:, None], sun], 1).astype(F).tofile(target)
    tri.astype(np.uint32).tofile(target)
log('done')
