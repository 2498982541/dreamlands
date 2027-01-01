"""What the likeness knows about its own surface: the hours in which the sun reaches it, and its maps in elevation.
Run by build.sh after the likeness is cast."""
import multiprocessing
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import field

F = np.float32
SIZE = 1000
# The path of the sun in src/render/uniforms.ts, every fourth part of an hour.
HOURS = np.arange(6.25, 18.2, .25)
WAYS = [Vector((np.cos(a), np.sin(a), .45)).normalized() for a in np.pi * (HOURS - 6) / 12]


def watch(part):
    points, normals = part
    out = np.zeros((len(points), 2), F)
    for i, (p, n) in enumerate(zip(points.tolist(), normals.tolist())):
        p, n = Vector(p), Vector(n)
        start = p + n * .7

        def lit(way):
            return n.dot(way) > 0 and tree.ray_cast(start + way * .5, way, 1500)[0] is None
        # From sunset backwards: the last hour of light, then the hour at which it came.
        k = len(HOURS) - 1
        while k >= 0 and not lit(WAYS[k]):
            k -= 1
        if k < 0:
            continue
        last = k
        while k >= 0 and lit(WAYS[k]):
            k -= 1
        out[i] = edge(k, k + 1, lit) if k >= 0 else 6, edge(last + 1, last, lit) if last + 1 < len(HOURS) else 18.3
    return out


def edge(dark, bright, lit):
    """The moment between two hours at which shadow and light change."""
    a, b = HOURS[dark], HOURS[bright]
    for _ in range(4):
        m = (a + b) / 2
        t = np.pi * (m - 6) / 12
        a, b = (a, m) if lit(Vector((np.cos(t), np.sin(t), .45)).normalized()) else (m, b)
    return (a + b) / 2


def hours(points, normals):
    parts = [(points[i:i + 4000], normals[i:i + 4000]) for i in range(0, len(points), 4000)]
    with multiprocessing.get_context('fork').Pool(2) as pool:
        return np.concatenate(pool.map(watch, parts, chunksize=1))


def elevation(rock, target):
    """Normal, occlusion and polish, 256 m wide and 360 m high, read from the field itself. The hours at half the size."""
    f = rock.face
    fx, fz = f['fx'], f['fz']

    def place(u, v, w):
        return (f['x'] + u * fz + w * fx).astype(F), (f['chin'] + v).astype(F), (f['z'] - u * fx + w * fz).astype(F)

    def at(u, v, w):
        return rock(*place(u, v, w))

    global row

    def row(top):
        v, u = np.meshgrid((np.arange(top, top + 40) + .5) * .36 - 30, (np.arange(SIZE) + .5) * .256 - 128, indexing='ij')
        u, v = u.ravel().astype(F), v.ravel().astype(F)
        # The mesh says where the stone begins, the field where exactly.
        away = Vector((-fx, 0, -fz))
        depth = np.array([112 - (tree.ray_cast(Vector(p), away, 190)[3] or 190) for p in np.stack(place(u, v, np.full(len(u), 112, F)), 1).tolist()], F)
        for _ in range(3):
            depth += np.clip(-at(u, v, depth) * .8, -.6, .6)
        e = F(.4)
        n = np.stack([at(u + e, v, depth) - at(u - e, v, depth), at(u, v + e, depth) - at(u, v - e, depth),
                      at(u, v, depth + e) - at(u, v, depth - e)], 1)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        shut = np.zeros(len(u), F)
        for d, w in ((1.5, .25), (4, .28), (10, .32), (24, .30)):
            shut += w * np.clip(1 - at(u + n[:, 0] * d, v + n[:, 1] * d, depth + n[:, 2] * d) / d, 0, 1.3)
        polish = rock.sample(*place(u, v, depth))[1]
        # Alpha tells where the elevation holds at all, and in its upper half how far the stone is polished.
        holds = (depth > -58) & (n[:, 2] > .05)
        texel = np.stack([n[:, 0] * .5 + .5, n[:, 1] * .5 + .5, np.clip(1 - shut, 0, 1), holds * (.5 + .5 * polish)], 1)
        few = np.arange(40 * SIZE).reshape(40, SIZE)[::2, ::2].ravel()
        points = np.stack(place(u, v, depth), 1)[few]
        world = np.stack([n[:, 0] * fz + n[:, 2] * fx, n[:, 1], -n[:, 0] * fx + n[:, 2] * fz], 1)[few]
        return np.clip(texel * 255, 0, 255).astype(np.uint8), watch((points, world))

    with multiprocessing.get_context('fork').Pool(2) as pool:
        rows = pool.map(go_row, range(0, SIZE, 40), chunksize=1)
    np.concatenate([r[0] for r in rows]).tofile(target)
    sun = np.concatenate([r[1] for r in rows]).reshape(SIZE // 2, SIZE // 2, 2)
    # Two bytes each: a minute counts when a shadow crosses the face.
    fine = np.clip(sun / 24 * 65535, 0, 65535).astype(np.uint16)
    np.stack([fine >> 8, fine & 255], -1).reshape(SIZE // 2, SIZE // 2, 4).astype(np.uint8).tofile(target.replace('elevation', 'hours'))


def go_row(top):
    return row(top)


ground, out = sys.argv[sys.argv.index('--') + 1:][:2]
path = out + '/likeness.bin'
n, count = np.fromfile(path, np.uint32, 2)
rows = np.fromfile(path, F, n * 11, offset=8).reshape(n, 11)
tri = np.fromfile(path, np.uint32, count * 3, offset=8 + int(n) * 44).reshape(count, 3)
tree = BVHTree.FromPolygons(rows[:, :3].tolist(), tri.tolist(), all_triangles=True)
rows[:, 9:] = hours(rows[:, :3], rows[:, 3:6])
print('hours', flush=True)
with open(path, 'r+b') as target:
    target.seek(8)
    rows.tofile(target)
elevation(field.Rock(ground), out + '/elevation.rgba')
