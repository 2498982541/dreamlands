"""Turns a field into a figure with four levels, and pictures of it. y is up."""
import json
import math
import os
import sys
import time
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(here, '../../kadath/sculpt')]
from field import F, bell, chain, egg, net, rod, smax, smin, smooth, turned  # noqa: E402,F401
from figure import solid, thin  # noqa: E402

import importlib.util  # noqa: E402
spec = importlib.util.spec_from_file_location('rock', os.path.join(here, '../../ngranek/sculpt/field.py'))
rock = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rock)

began = time.time()


def log(*a):
    print(f'{time.time() - began:6.1f}', *a, flush=True)


def noise(p, size, seed=0):
    return rock.noise(p[0] / size, p[1] / size, p[2] / size, seed)


def rough(p, size, seed=0, octaves=3):
    return sum(noise(p, size / 2 ** i, seed + i) / 2 ** i for i in range(octaves))


def crack(p, way, at, wide, deep, seed, bend=.18, size=.7):
    """A fissure along a warped plane: how deep it goes here. It thins out and comes back."""
    s = sum(p[i] * way[i] for i in range(3)) - at + bend * noise(p, size, seed) + bend * .3 * noise(p, size / 4, seed + 1)
    return deep * bell(s / wide) * smooth(-.35, .25, noise(p, size * 1.6, seed + 2))


def box(p, half, round_, c=(0, 0, 0)):
    q = [np.abs(p[i] - c[i]) - half[i] + round_ for i in range(3)]
    return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - round_


def local(p, c, turn):
    q = [p[i] - c[i] for i in range(3)]
    return [sum(turn[j][i] * q[j] for j in range(3)) for i in range(3)]


def arrays(xyz):
    return [xyz[:, k].astype(F) for k in range(3)]


def slope(field, xyz, e):
    g = np.empty((len(xyz), 3))
    for k in range(3):
        d = np.zeros(3)
        d[k] = e
        g[:, k] = field(arrays(xyz + d)) - field(arrays(xyz - d))
    return g / np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)


def bend(field, xyz, e):
    """Positive on arrises, negative in grooves."""
    s = -6 * field(arrays(xyz))
    for k in range(3):
        d = np.zeros(3)
        d[k] = e
        s = s + field(arrays(xyz + d)) + field(arrays(xyz - d))
    return np.clip(s / e * .8, -1, 1)


def air(xyz, normal, trees, reach, rays=24):
    i = np.arange(rays) + .5
    z, t = np.sqrt(1 - i / rays), i * 2.39996
    dome = np.stack([np.cos(t) * np.sqrt(1 - z * z), np.sin(t) * np.sqrt(1 - z * z), z], 1)
    n = normal
    u = np.cross(n, np.where(np.abs(n[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]))
    u /= np.linalg.norm(u, axis=1, keepdims=True)
    v = np.cross(n, u)
    tone = np.empty(len(n))
    for k in range(len(n)):
        open_ = 0.
        at = Vector(xyz[k] + n[k] * reach * .012)
        for w in dome @ np.stack([u[k], v[k], n[k]]):
            hit = trees.ray_cast(at, Vector(w), reach)
            open_ += 1 if hit[0] is None else (hit[3] / reach) * .7
        tone[k] = open_ / rays
    return tone


def cast(field, low, high, step, levels, reach=.8, colour=None, floor=None, crumb=.08):
    """Levels of position, normal, open air, curvature and three channels of colour."""
    xyz, quads = net(field, low, high, step)
    log('net', len(xyz), len(quads) * 2)
    if floor is not None:
        keep = (xyz[quads][:, :, 1] > floor).any(1)
        used, q = np.unique(quads[keep], return_inverse=True)
        xyz, quads = xyz[used], q.reshape(-1, 4)
    # Crumbs that a cut has left in the air.
    lot = np.arange(len(xyz))
    while True:
        least = lot[quads].min(1)
        new = lot.copy()
        np.minimum.at(new, quads.ravel(), np.repeat(least, 4))
        new = new[new]
        if (new == lot).all():
            break
        lot = new
    size = np.bincount(lot)
    keep = size[lot[quads[:, 0]]] > crumb * len(xyz)
    used, q = np.unique(quads[keep], return_inverse=True)
    xyz, quads = xyz[used], q.reshape(-1, 4)
    out = []
    tree = None
    for count in levels:
        p, t = thin(xyz, quads, count)
        n = slope(field, p, step * .8)
        face = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]])
        # A groove finer than the net can turn the slope away from its face.
        plain = np.zeros_like(p)
        for k in range(3):
            np.add.at(plain, t[:, k], face)
        plain /= np.maximum(np.linalg.norm(plain, axis=1, keepdims=True), 1e-12)
        away = (n * plain).sum(1) < .35
        n[away] = plain[away]
        n[np.linalg.norm(n, axis=1) < .5] = (0, 1, 0)
        if tree is None:
            tree = BVHTree.FromPolygons(p.tolist(), t.tolist())
        out.append(dict(xyz=p, normal=n, tri=t, tone=air(p, n, tree, reach), bend=bend(field, p, step * 1.6),
                        colour=np.stack(colour(arrays(p), n), 1) if colour else np.ones((len(p), 3))))
        log('level', len(p), len(t))
    return out


def write(path, levels):
    head, blob = [], []
    for p in levels:
        head.append(dict(vertices=len(p['xyz']), triangles=len(p['tri'])))
        blob += [np.asarray(p[k], F).tobytes() for k in ('xyz', 'normal', 'tone', 'bend', 'colour')] + [np.asarray(p['tri'], np.uint32).tobytes()]
    text = json.dumps(head).encode()
    text += b' ' * (-len(text) % 4)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(np.uint32(len(text)).tobytes() + text + b''.join(blob))
    log('written', path)


def look(levels, name, size, middle, views, level=0, shade=(.42, .44, .42), eyes=None):
    folder = os.environ.get('LOOK')
    if not folder:
        return
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    p = levels[level]
    ob = solid('p', p['xyz'], p['tri'])
    n = p['normal']
    ob.data.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist())
    ob.data.use_auto_smooth = True
    m = bpy.data.materials.new('m')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*shade, 1)
    b.inputs['Roughness'].default_value = .8
    ob.data.materials.append(m)
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.use_denoising = 14, False
    sc.render.threads_mode, sc.render.threads = 'FIXED', 2
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.20, .23, .28, 1)
    l = bpy.data.lights.new('l', 'SUN')
    l.energy, l.angle = 3.2, .05
    o = bpy.data.objects.new('l', l)
    o.rotation_euler = Vector((.55, .35, -.75)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
    cam = bpy.data.cameras.new('c')
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    sc.camera = co
    aim = Vector((middle[0], -middle[2], middle[1]))
    for k, (turn, high, dist, lens) in enumerate(views):
        a = math.radians(turn)
        co.location = aim + Vector((math.sin(a) * dist * size, -math.cos(a) * dist * size, high * size))
        co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
        cam.lens = lens
        cam.clip_end = 900
        sc.render.resolution_x, sc.render.resolution_y = 800, 560
        sc.render.filepath = f'{folder}/{name}-{k}.png'
        bpy.ops.render.render(write_still=True)
    log('pictures')
