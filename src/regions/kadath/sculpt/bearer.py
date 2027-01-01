"""Casts a torch bearer of Kadath at a quarter of his size: run.sh --python bearer.py -- out.bin.
Two metres to the peak of the hood, the staff stands before him at z .36."""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np  # noqa: E402
from field import chain, egg, net, rod, smax, smin, smooth, turned  # noqa: E402
from figure import Cast, drape, finer, grid, thin  # noqa: E402

CLOTH, BRONZE, HAND, VOID = range(4)
out = sys.argv[sys.argv.index('--') + 1]
cast = Cast()
F = np.float32
tau = 2 * np.pi
STAFF = .36
GRIP = ((1, 1.235), (-1, 1.045))


def arrays(p):
    return [p[:, 0], p[:, 1], p[:, 2]]


def slope(f, xyz, e=.002):
    n = np.stack([f(arrays(xyz + e * np.eye(3)[k])) - f(arrays(xyz - e * np.eye(3)[k])) for k in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def frame(p):
    q = [np.abs(p[0]), p[1], p[2]]
    d = egg(q, (0, 1.32, 0), (.225, .34, .150))
    d = smin(d, rod(q, (.06, 1.56, -.02), (.265, 1.50, -.02), .070, .080), .08)
    d = smin(d, rod(q, (0, 1.10, 0), (0, .05, 0), .165, .215), .1)
    for side, y in GRIP:
        elbow = (side * .345, 1.17, .115)
        d = smin(d, rod(p, (side * .285, 1.49, -.01), elbow, .070, .058), .05)
        d = smin(d, rod(p, elbow, (side * .075, y, STAFF - .025), .056, .046), .04)
    return d


under, quads = net(frame, (-.5, .02, -.3), (.5, 1.68, .45), .016)


def hung(ink, pts, columns, rows, closed, triangles, u, v):
    pts, columns, rows = finer(pts, columns, rows, closed)
    p, t, m, uv = grid(pts, columns, rows, closed=closed, u=u, v=v)
    cast.add(ink, *thin(p, t, triangles, None, m, uv), both=True)


# The gown trails, more cloth than any body needs.
c, r = 176, 56
pts = []
for i in range(c):
    a = tau * i / c
    fold = np.sin(a * 13 + 1.1 * np.sin(2 * a + .5)) * (.75 + .35 * np.sin(3 * a + 1))
    for j in range(r):
        v = j / (r - 1)
        k = 1 + .135 * fold * min(1, .3 + 1.5 * v)
        w = v ** 1.2
        pts.append(((.235 + .20 * w) * k * np.sin(a), 1.36 - 1.40 * v if v < .97 else .015, (.17 + .24 * w) * k * np.cos(a) - .03 * w))
gown = drape(np.array(pts, F), c, r, True, (under, quads), pin=lambda i, j: j == 0, frames=60, stiff=2.5, mass=1.2, floor=.004)
hung(CLOTH, gown, c, r, True, 6800, 2.6 / c / 2, 1.4 / (2 * r - 2))

# A cope over shoulders and arms, open where the staff stands.
c, r = 168, 44
pts = []
for i in range(c):
    s = i / (c - 1)
    a = np.radians(15 + 330 * s)
    fold = np.sin(a * 15 + 1.4 * np.sin(3 * a))
    for j in range(r):
        v = j / (r - 1)
        k = .125 + .90 * v
        pts.append((k * np.sin(a) * (1 + .03 * fold * v), 1.640 - .16 * v - .30 * v * v * (1 - .4 * max(0, np.cos(a))) + .035 * fold * v, k * np.cos(a) * (.94 + .02 * fold) - .02))
cope = drape(np.array(pts, F), c, r, False, (under, quads), pin=lambda i, j: j == 0, frames=70, stiff=3, mass=1.4, extra=[(gown, 176, 56, True)])
hung(CLOTH, cope, c, r, False, 7200, 3.2 / c / 2, .95 / (2 * r - 2))


# In the hood there is nothing.
def cave(p):
    x, y, z = p
    d = egg(p, (0, 1.765, .175), (.098, .165, .165), turned(-8, 0, 0))
    return smin(d, egg(p, (0, 1.76, .03), (.125, .165, .150)), .05)


def hood(p):
    x, y, z = p
    q = [np.sqrt(x * x + .0002), y, z]
    d = egg(q, (0, 1.785, .000), (.162, .205, .195))
    d = smin(d, egg(q, (0, 1.885, .120), (.110, .105, .150), turned(14, 0, 0)), .09)
    d = smin(d, egg(q, (0, 1.900, -.150), (.075, .085, .120), turned(-30, 0, 0)), .10)
    d = smin(d, egg(q, (0, 1.585, .005), (.225, .085, .190)), .09)
    # Its weight pulls folds from the brow down to the shoulders.
    a = np.arctan2(q[0], z + .02)
    pull = np.sin(a * 9 + 6.5 * (y - 1.6) + 1.2 * np.sin(4 * y + 2 * a))
    d = d - .0055 * pull * smooth(1.98, 1.80, y) * smooth(.35, .9, a)
    d = d - .012 * np.exp(-(((cave(p) - .012) / .016) ** 2)) * (z > .1)
    return smax(d, -cave(p), .012)


xyz, q = net(hood, (-.29, 1.48, -.36), (.29, 2.06, .34), .0065)
p, t = thin(xyz, q, 4600)
n = slope(hood, p)
inside = np.abs(cave(arrays(p))) < .008
black = inside[t].all(1) & (p[t][:, :, 2].mean(1) < .245)
for ink, part in ((CLOTH, ~black), (VOID, black)):
    used, k = np.unique(t[part], return_inverse=True)
    a = np.arctan2(p[used, 0], p[used, 2])
    cast.add(ink, p[used], k.reshape(-1, 3), n[used], np.stack([a * .19, p[used, 1]], 1), both=ink == CLOTH)


# Great hands round the shaft.
def fists(p):
    d = None
    for side, y in GRIP:
        own = egg(p, (side * .052, y, STAFF - .022), (.030, .050, .040), turned(0, side * 30, 0))
        own = smin(own, rod(p, (side * .30, 1.18, .13), (side * .070, y, STAFF - .030), .044, .029), .03)
        fingers = None
        for i in range(4):
            h = y + .033 - .0215 * i
            ring = [(side * (.026 * np.cos(t) + .004), h - .003 * k, STAFF + .030 * np.sin(t) + .004, .0118 - .0006 * k) for k, t in enumerate((-.35, .45, 1.25, 2.1, 2.9))]
            f = chain(p, ring, .006)
            fingers = f if fingers is None else smin(fingers, f, .003)
        thumb = chain(p, [(side * .040, y + .034, STAFF - .022, .015), (side * .012, y + .058, STAFF - .026, .013), (-side * .018, y + .060, STAFF - .010, .010)], .01)
        own = smin(smin(own, fingers, .010), thumb, .012)
        d = own if d is None else np.minimum(d, own)
    return d


xyz, q = net(fists, (-.32, .94, .08), (.32, 1.34, .43), .0055)
p, t = thin(xyz, q, 2600)
n = slope(fists, p)
cast.add(HAND, p, t, n, np.stack([p[:, 0], p[:, 1]], 1))

# The torch: a long bronze shaft, a knotted grip, a basket of leaves about the bowl.
prof = [(0, .012), (.0, .020), (.03, .022), (.05, .013), (.80, .0135), (.815, .019), (.835, .019), (.85, .0135), (1.39, .0135), (1.405, .021), (1.42, .023), (1.435, .021), (1.45, .0135),
        (2.02, .0125), (2.03, .022), (2.05, .026), (2.07, .022), (2.085, .014), (2.13, .014), (2.145, .026), (2.16, .030), (2.18, .026), (2.20, .030), (2.24, .056), (2.29, .078), (2.335, .090), (2.35, .097), (2.362, .096), (2.36, .086), (2.33, .078), (2.29, .045), (2.285, .001)]
k = 24
pts = []
for i in range(k + 1):
    a = tau * i / k
    for y, r in prof:
        lobe = 1 + .09 * np.cos(6 * a) * smooth(2.20, 2.26, y) * smooth(2.37, 2.33, y)
        pts.append((r * lobe * np.sin(a), y, STAFF + r * lobe * np.cos(a)))
p, t, n, uv = grid(np.array(pts), k + 1, len(prof), u=.09 / k, v=.04, up=True)
uv[:, 1] = p[:, 1]
cast.add(BRONZE, p, t, n, uv)
for i in range(8):
    a = tau * i / 8
    pts = []
    for u in np.linspace(-1, 1, 5):
        for v in np.linspace(0, 1, 9):
            w = .028 * np.sin(np.pi * min(1, .12 + .88 * v)) ** .7
            rr = .034 + .070 * v ** .7 + .022 * max(0, v - .7) + .006 * u * u
            b = a + u * w / rr
            pts.append((rr * np.sin(b), 2.19 + .185 * v, STAFF + rr * np.cos(b)))
    p, t, n, uv = grid(np.array(pts), 5, 9, u=.012, v=.022, up=True)
    cast.add(BRONZE, p, t, n, uv, both=True)

cast.shade(print)
cast.write(out, ink=dict(cloth=CLOTH, bronze=BRONZE, hand=HAND, void=VOID))
print('done', cast.triangles)
if len(sys.argv) > sys.argv.index('--') + 2:
    from look import look
    for part in cast.parts:
        part['ink'] = [7, 1, 0, 8][part['ink']]
    s = 2.6 / 2
    for part in cast.parts:
        part['xyz'] = part['xyz'] * s
    look(cast, sys.argv[-1], dict(bfront=(0, 1.9, 1.55, 55, 7.2, 560, 1000), bthree=(-40, 1.5, 1.55, 55, 7.2, 560, 1000), bside=(90, 1.7, 1.55, 55, 7.2, 560, 1000), brear=(160, 1.7, 1.55, 55, 7.2, 560, 1000), btop=(-30, 1.3, 2.2, 90, 4.2, 800, 1000)))
