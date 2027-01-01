"""Gnophkeh: long, low, too many limbs under one matted hide. Two metres at the shoulder, five long."""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sarnath/sculpt'))
from mathutils.bvhtree import BVHTree  # noqa: E402
from cast import F, air, bell, cast, chain, egg, local, log, look, noise, rod, rough, slope, smax, smin, smooth, turned, write  # noqa: E402

skull, bow = (.16, 1.12, 2.02), turned(x=10, y=-16, z=9)
# Shoulders higher than the back, the back slung low, the rump up again.
trunk = [(.10, 1.32, 1.42, .50), (.06, 1.62, .78, .62), (-.05, 1.40, -.05, .56), (-.10, 1.28, -.85, .58), (0, 1.34, -1.55, .60), (.10, 1.02, -2.10, .38)]
# Six limbs that carry and two that reach: root, elbow, wrist, foot.
limbs = [
    ((.46, 1.50, .98), (1.02, 1.30, 1.18), (.98, .58, 1.52), (1.04, .10, 1.86), .27),
    ((-.42, 1.50, .98), (-.92, 1.34, .80), (-1.02, .62, .92), (-1.02, .10, 1.12), .27),
    ((.44, 1.20, -.25), (.98, 1.16, -.30), (1.12, .52, -.12), (1.18, .10, .14), .23),
    ((-.50, 1.20, -.15), (-1.02, 1.24, .05), (-1.24, .56, .22), (-1.32, .10, .52), .23),
    ((.42, 1.22, -1.50), (.90, 1.12, -1.38), (.96, .55, -1.92), (1.02, .10, -1.72), .30),
    ((-.42, 1.22, -1.50), (-.88, 1.10, -1.20), (-.98, .56, -1.62), (-1.06, .10, -1.36), .30),
    ((.30, 1.18, 1.30), (.62, .92, 1.62), (.52, .70, 2.12), (.42, .52, 2.46), .15),
    ((-.26, 1.18, 1.30), (-.52, .84, 1.70), (-.40, .52, 2.06), (-.26, .30, 2.34), .15),
]


def face(p):
    x, y, z = local(p, skull, bow)
    m = [np.abs(x), y, z]
    # A long skull, dished, like nothing that eats grass.
    d = egg(m, (0, .02, .02), (.29, .27, .44))
    d = smin(d, chain(m, [(0, .0, .25, .17), (0, -.03, .62, .105), (0, -.09, .98, .085)], .05), .12)
    d = smin(d, rod(m, (.05, .16, .55), (.21, .13, .10), .045, .085), .06)
    d = smin(d, rod(m, (.20, -.10, .05), (.15, -.12, .42), .09, .05), .06)
    # The jaw hangs. It is too long for the skull.
    d = smin(d, chain(m, [(.10, -.20, .02, .10), (.055, -.40, .48, .055), (.03, -.47, .92, .048)], .05), .05)
    for k in range(6):
        t = .42 + k * .098
        d = np.minimum(d, rod(m, (.065 - .006 * k, -.10 - .012 * k, t), (.070 - .006 * k, -.21 - .03 * ((k * 5) % 3) - .012 * k, t + .02), .020, .004))
        d = np.minimum(d, rod(m, (.055 - .005 * k, -.36 - .018 * k, t - .03), (.055 - .005 * k, -.27 - .018 * k + .02 * ((k * 7) % 3), t - .02), .017, .004))
    d = smax(d, -egg(m, (.155, .055, .44), (.052, .036, .07)), .025)
    d = smax(d, -egg(m, (.045, -.03, 1.04), (.022, .035, .06)), .02)
    return d


def horns(p):
    x, y, z = local(p, skull, bow)
    m = [np.abs(x), y, z]
    # One pair sweeps out and forward, a shorter one stands behind, the left great horn is broken.
    a = chain(m, [(.17, .17, .10, .095), (.42, .27, .02, .088), (.60, .20, .30, .068), (.62, .04, .66, .046), (.50, -.06, 1.02, .012)], .03)
    a = np.where(x < 0, np.maximum(a, z - .30 - .05 * noise(p, .07, 3)), a)
    b = chain(m, [(.13, .24, -.12, .065), (.24, .50, -.34, .048), (.28, .72, -.66, .010)], .03)
    ring = .006 * np.sin((m[0] + .6 * np.abs(z)) * 85)
    return np.minimum(a, b) + ring


def body(p):
    d = chain(p, trunk, .42)
    d = smin(d, chain(p, [(.10, 1.36, 1.35, .42), (.14, 1.28, 1.75, .31), (*skull, .24)], .2), .22)
    for a, b, c, f, r in limbs:
        reach = f[1] > .2
        l = chain(p, [(*a, r * 1.15), (*b, r), (*c, r * .72), (f[0], f[1] + .05, f[2] - .06, r * .60)], .12)
        for k in range(4):
            t = np.arctan2(f[0] - c[0], f[2] - c[2]) * .5 + (k - 1.5) * .42
            long = .30 if not reach else .24
            tip = (f[0] + np.sin(t) * long, max(.035, f[1] - (.05 if not reach else .20)), f[2] + np.cos(t) * long)
            mid = (f[0] + np.sin(t) * long * .55, f[1] + .06, f[2] + np.cos(t) * long * .55)
            l = smin(l, chain(p, [(*f, .06), (*mid, .048), (*tip, .012)], .02), .04)
        d = smin(d, l, .14)
    # The hide is clotted: ropes of fur that run down and back, deeper on flank and thigh.
    x, y, z = p
    q = [x * 1.0 + .3 * z, y * .28, z * 1.0 - .25 * y]
    rope = noise(q, .19, 5) + .5 * noise(q, .09, 6)
    furry = smooth(.35, .75, y)
    d = d - .055 * rope * furry - .04 * rough(p, .5, 8, 2)
    return d


def field(p):
    return np.minimum(np.minimum(smin(body(p), face(p), .05), horns(p)), 9)


def colour(p, n):
    """Red: bare skin and claw. Green: horn. Blue: the pit of the eye."""
    x, y, z = local(p, skull, bow)
    a = np.abs(x)
    bare = smooth(.36, .56, z) * smooth(.42, .30, a) * smooth(.75, .6, np.sqrt(a * a + y * y))
    foot = smooth(.17, .09, p[1])
    horn = smooth(.012, .0, horns(p))
    pit = smooth(1.35, 1.0, np.sqrt(((a - .155) / .052) ** 2 + ((y - .055) / .036) ** 2 + ((z - .44) / .07) ** 2))
    return np.clip(np.maximum(bare, foot), 0, 1), horn, pit


def tufts(count, seed, wide, long, rows):
    """Locks: curved blades of hair rooted in the hide, combed back and hanging, stiff with ice at the end."""
    rng = np.random.default_rng(seed)
    base = levels[0]
    t, p, n = base['tri'], base['xyz'], base['normal']
    mid = p[t].mean(1)
    area = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1)
    c = np.stack(colour([mid[:, k].astype(F) for k in range(3)], n[t].mean(1)), 1)
    flank = smooth(.20, .45, mid[:, 1]) * (1 - np.clip(c.sum(1) * 2, 0, 1))
    m = n[t].mean(1)
    # More of them where hair hangs: belly line, elbows, throat, ruff.
    want = area * flank * (.8 + 1.0 * smooth(.35, -.5, m[:, 1]) + .9 * bell((mid[:, 2] - 1.35) / .35) + .5 * smooth(.3, .9, m[:, 1]))
    pick = rng.choice(len(t), count, p=want / want.sum())
    out = [[], [], [], [], [], []]
    v0 = 0
    for f in pick:
        w = rng.dirichlet((1, 1, 1))
        root, up = w @ p[t[f]], m[f] / np.linalg.norm(m[f])
        lean = np.array([.1 * rng.normal(), -.95 + .25 * rng.random(), -.42 + .3 * rng.normal()])
        way = lean - up * (lean @ up) * .85 + up * .16
        way /= np.linalg.norm(way)
        side = np.cross(way, up)
        side /= np.linalg.norm(side)
        out_ = np.cross(side, way)
        hang = smooth(.3, -.6, up[1]) * .8 + .6 * bell((root[2] - 1.4) / .4)
        l = long * (.5 + .9 * rng.random()) * (.75 + hang)
        l = min(l, max(.10, root[1] - .10))
        b = wide * (.6 + .8 * rng.random())
        curl, twist = .22 * rng.normal(), .5 * rng.normal()
        at = root - up * .035
        verts, norms = [], []
        for j in range(rows + 1):
            s = j / rows
            half = b * (1 - s ** 1.8) * (.65 + .8 * s * (1 - s) * 2)
            a = twist * s
            across = side * np.cos(a) + out_ * np.sin(a)
            face_ = np.cross(way, across) * -1
            face_ = face_ if face_ @ out_ > 0 else -face_
            if j < rows:
                for k in (-1, 0, 1):
                    verts.append(at + across * half * k + face_ * (.045 * (1 - s) if k == 0 else 0))
                    norms.append(face_ * .75 + across * k * .75 + up * .35)
            else:
                verts.append(at)
                norms.append(face_ + up * .3)
            step = way * (l / rows) + np.array([0, -1, 0]) * .30 * s * l / rows + side * curl * s * l / rows
            at = at + step
        tri = []
        for j in range(rows - 1):
            for k in (0, 1):
                a, b_, c_, d = 3 * j + k, 3 * j + k + 1, 3 * j + k + 4, 3 * j + k + 3
                tri += [(a, b_, c_), (a, c_, d)]
        e = 3 * rows
        tri += [(e - 3, e - 2, e), (e - 2, e - 1, e)]
        verts, norms, tri = np.array(verts), np.array(norms), np.array(tri)
        norms /= np.linalg.norm(norms, axis=1, keepdims=True)
        g = np.cross(verts[tri[:, 1]] - verts[tri[:, 0]], verts[tri[:, 2]] - verts[tri[:, 0]])
        if (g * norms[tri].mean(1)).sum() < 0:
            tri = tri[:, ::-1]
        s = np.concatenate([np.repeat(np.arange(rows) / rows, 3), [1]])
        for box, v in zip(out, (verts, norms, tri + v0, s, np.full(len(verts), rng.random()), verts)):
            box.append(v)
        v0 += len(verts)
    return [np.concatenate(o) for o in out[:5]]


levels = cast(field, (-1.9, -.15, -2.9), (1.9, 2.7, 3.6), .026, [9800, 4600, 1500, 600], reach=.8, colour=colour)
tree = BVHTree.FromPolygons(levels[1]['xyz'].tolist(), levels[1]['tri'].tolist())
bodies = [dict(l) for l in levels]
for i, (count, wide, long, rows) in enumerate(((1050, .058, .36, 4), (520, .085, .40, 2), (170, .15, .46, 1), (0, 0, 0, 0))):
    if not count:
        continue
    p, n, t, s, lot = tufts(count, 7, wide, long, rows)
    shade = np.clip(air(p + n * .02, n, tree, .8, 12) * .55 + .45, 0, 1) * (.62 + .38 * s)
    l = levels[i]
    k = len(l['xyz'])
    # A lock keeps its share of length in the curvature and its lot in blue below one half.
    levels[i] = dict(xyz=np.concatenate([l['xyz'], p]), normal=np.concatenate([l['normal'], n]), tri=np.concatenate([l['tri'], t + k]),
                     tone=np.concatenate([l['tone'], shade]), bend=np.concatenate([np.clip(l['bend'], -1, .3) * .3, .35 + .6 * s]),
                     colour=np.concatenate([l['colour'], np.stack([0 * s, 0 * s, lot * .3], 1)]))
    log('locks', count, len(levels[i]['tri']))
write('content/masters/models/beasts/gnophkeh.bin', levels)
look(levels, 'gnophkeh', 1, (0, 1.0, .2), [(-25, .7, 8, 45), (90, .7, 8, 45), (30, .3, 5, 55), (165, 2.5, 8, 45)], shade=(.6, .6, .6))
