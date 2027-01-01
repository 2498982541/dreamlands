"""Casts the herald of Kadath: run.sh --python herald.py -- out.bin. Two to three minutes, always the same."""
import os
import sys
import time
sys.path.insert(0, os.path.dirname(__file__))
import bpy  # noqa: E402
import numpy as np  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
import body  # noqa: E402
import face  # noqa: E402
from figure import Cast, drape, finer, grid, thin  # noqa: E402
from field import net, smin, smooth  # noqa: E402

SKIN, GOLD, ROBE, GLOW, EYE, PLATE, SASH = range(7)
out = sys.argv[sys.argv.index('--') + 1]
clock = time.time()
F = np.float32
cast = Cast()
tau = 2 * np.pi


def log(*words):
    print(f'{time.time() - clock:.0f}s', *words, flush=True)


def arrays(xyz):
    return [xyz[:, 0], xyz[:, 1], xyz[:, 2]]


def slope(f, xyz, e):
    n = np.stack([f(arrays(xyz + e * np.eye(3)[k])) - f(arrays(xyz - e * np.eye(3)[k])) for k in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def carve(name, f, low, high, step, triangles, care=None, e=.0012):
    xyz, quads = net(f, low, high, step)
    mesh = thin(xyz, quads, triangles, care(xyz) if care else None)
    log(name, len(quads) * 2, '->', len(mesh[1]))
    return mesh[0], mesh[1], slope(f, mesh[0], e)


# How far each point goes with the right arm, its forearm, and the head.
def arm_share(p, right=True):
    x, y = (-p[:, 0] if right else p[:, 0]), p[:, 1]
    a = smooth(.165, .275, x + .30 * (2.10 - y))
    return a * (x > 0)


def forearm_share(p, right=True):
    return arm_share(p, right) * smooth(1.70, 1.60, p[:, 1])


def head_share(p):
    return smooth(2.17, 2.36, p[:, 1] + .25 * p[:, 2])


# Head, throat and breast.
def bust(p):
    return smin(smin(body.torso(p), body.neck(p), .06), body.head(p), .020)


def face_care(p):
    q = body.in_head(arrays(p))
    front = smooth(.10, .22, q[2]) * smooth(-.10, .05, q[1]) * smooth(.74, .62, q[1])
    eyes = np.exp(-(((np.abs(q[0]) - .15) / .11) ** 2 + ((q[1] - .49) / .075) ** 2)) * (q[2] > .1)
    lips = np.exp(-((q[0] / .15) ** 2 + ((q[1] - .20) / .07) ** 2)) * (q[2] > .1)
    return np.clip(.12 + .45 * front + .5 * np.maximum(eyes, lips), 0, 1)


xyz, tri, n = carve('face', bust, (-.24, 1.98, -.21), (.24, 2.56, .20), .0017, 15000, face_care, .0006)
# Under the crown and the collar nothing is seen.
q = body.in_head(arrays(xyz))
hidden = (q[1] > body.rim(q[2]) + .10)
xyz, tri, n = Cast.without(hidden, xyz, tri, n)
q = body.in_head(arrays(xyz))
cast.add(SKIN, xyz, tri, n, np.stack([np.sign(q[0]) * face.wrapped(np.abs(q[0]), q[2]), q[1]], 1), head=head_share(xyz))
ex, eq = net(lambda p: face.eyeball(p), (-.27, .38, .12), (.27, .60, .36), .0045)
ex, tri = thin(ex, eq, 1400)
n = slope(lambda p: face.egg([np.abs(p[0]), p[1], p[2]], *face.BALL), ex, .001)
cast.add(EYE, ex * body.H + body.CHIN, tri, n, np.stack([ex[:, 0], ex[:, 1]], 1), head=np.ones(len(ex)))

# Crown.
for name, f, low, high, step, count, ink in (
        ('red', body.red, (-.46, .38, -.80), (.46, 2.10, .50), .0062, 5200, GOLD),
        ('white', body.white, (-.40, .95, -.62), (.40, 2.18, .34), .009, 2600, GLOW),
        ('curl', body.curl, (-.05, .98, -.34), (.05, 1.86, .58), .0055, 1300, GOLD),
        ('uraeus', body.uraeus, (-.12, .70, .30), (.12, 1.06, .52), .0036, 1900, GOLD)):
    cx, tri, n = carve(name, f, low, high, step, count)
    p = cx * body.H + body.CHIN
    a = np.arctan2(cx[:, 0], cx[:, 2] + .1)
    cast.add(ink, p, tri, n, np.stack([a * .4 * body.H, p[:, 1]], 1), head=np.ones(len(p)))

# Forearms and hands, feet.
limb = lambda p: smin(body.arm(p), body.hand(p), .018)
xyz, tri, n = carve('hands', limb, (.22, .98, -.13), (.44, 1.84, .20), .0021, 6200,
                    lambda p: np.where(p[:, 1] < 1.28, .6, .06))
for side in (1, -1):
    p, t, m = xyz * [side, 1, 1], tri if side > 0 else tri[:, ::-1], n * [side, 1, 1]
    r = side < 0
    cast.add(SKIN, p, t, m, np.stack([p[:, 2] + 9 * side, p[:, 1] + 5], 1), arm=arm_share(p) if r else 0, fore=forearm_share(p) if r else 0)
xyz, tri, n = carve('feet', lambda p: smin(body.foot(p), body.leg(p), .03), (0, -.004, -.14), (.24, .34, .30), .0022, 3000)
for side in (1, -1):
    p = xyz * [side, 1, 1]
    cast.add(SKIN, p, tri if side > 0 else tri[:, ::-1], n * [side, 1, 1], np.stack([p[:, 0] + 12, p[:, 2] + 5], 1))
log('flesh')

# Rings at the wrists and above the elbows.
def ring(a, b, at, r, high):
    a, b = np.array(a), np.array(b)
    v = (b - a) / np.linalg.norm(b - a)
    c, u = a + (b - a) * at, np.cross(v, [0, 0, 1.])
    u /= np.linalg.norm(u)
    w = np.cross(v, u)
    prof = np.array([(-1, -.0035), (-1, .002), (-.8, .005), (-.6, .0025), (0, .0045), (.6, .0025), (.8, .005), (1, .002), (1, -.0035)])
    k = 40
    ang = np.linspace(0, tau, k + 1)
    pts = np.stack([c + v * h * high / 2 + (u * np.cos(t) + w * np.sin(t)) * (r + o) for t in ang for h, o in prof])
    return grid(pts, k + 1, len(prof), v=high * 1.1 / (len(prof) - 1), u=tau * r / k)


for side in (1, -1):
    s = np.array([side, 1, 1])
    for a, b, at, r, high in ((body.ELBOW, body.WRIST, .86, .0335, .052), (body.SHOULDER, body.ELBOW, .97, .049, .030)):
        p, t, m, uv = ring(a * s, b * s, at, r, high)
        cast.add(GOLD, p, t, m, uv, arm=side < 0, fore=(side < 0) * (at < .9))

# Cloth. Everything falls on a coarse cast of the body.
under, quads = net(lambda p: body.dressed(p), (-.42, .10, -.22), (.42, 2.30, .22), .014)
rng = np.random.default_rng(7)


def tube(top, bottom, columns, rows, pleats, deep):
    pts = []
    for i in range(columns):
        a = tau * i / columns
        fold = np.sin(a * pleats + .9 * np.sin(3 * a)) * (.8 + .3 * np.sin(5 * a + 1))
        for j in range(rows):
            v = j / (rows - 1)
            y0, rx, rz, cz = top
            y1, Rx, Rz, Cz = bottom
            k = 1 + deep * fold * min(1, .22 + 2.2 * v)
            w = v ** .8
            pts.append(((rx + (Rx - rx) * w) * k * np.sin(a), y0 + (y1 - y0) * v, (cz + (Cz - cz) * w) + (rz + (Rz - rz) * w) * k * np.cos(a)))
    return np.array(pts, F)


C, R = 224, 60
start = tube((1.60, .158, .112, -.005), (.075, .34, .33, -.02), C, R, 28, .085)
gown = drape(start, C, R, True, (under, quads), pin=lambda i, j: j == 0, frames=45, stiff=.9, mass=.35, floor=.012, wind=(0, 0, 0))
log('gown')


def dress(ink, pts, columns, rows, closed, triangles, u, v, **share):
    pts, columns, rows = finer(pts, columns, rows, closed)
    p, t, m, uv = grid(pts, columns, rows, closed=closed, u=u, v=v)
    p, t, m, uv = thin(p, t, triangles, None, m, uv)
    cast.add(ink, p, t, m, uv, both=True, **{k: (f(p) if callable(f) else f) for k, f in share.items()})


dress(ROBE, gown, C, R, True, 17000, 2.9 / C / 2, 1.53 / (2 * R - 2))

# The bodice lies close, its pleats are cut by the game.
def bodice(p):
    return body.dressed(p) - .009 - .003 * np.sin(p[1] * 30)


columns, rows = 120, 30
pts = []
for i in range(columns):
    a = tau * i / columns
    for j in range(rows):
        y = 1.585 + (2.14 - 1.585) * j / (rows - 1)
        lo, hi = 0., .32
        for _ in range(26):
            mid = (lo + hi) / 2
            inside = smin(smin(body.torso([F(mid * np.sin(a)), F(y), F(mid * np.cos(a) - .012)]), body.neck([F(mid * np.sin(a)), F(y), F(mid * np.cos(a) - .012)]), .06), 9., .01) < .010
            lo, hi = (mid, hi) if inside else (lo, mid)
        pts.append((lo * np.sin(a), y, lo * np.cos(a) - .012))
p, t, m, uv = grid(np.array(pts, F)[::1], columns, rows, closed=True, u=1.25 / columns, v=.55 / rows, up=True)
cast.add(ROBE, p, t, m, uv)

# Wide sleeves to below the elbow.
for side in (1, -1):
    sh, el = body.SHOULDER * [side, 1, 1], body.ELBOW * [side, 1, 1]
    c, r = 104, 28
    ax = (el - sh) / np.linalg.norm(el - sh)
    uu = np.cross([0, 0, 1.], ax)
    uu /= np.linalg.norm(uu)
    ww = np.cross(ax, uu)
    pts = []
    for i in range(c):
        a = tau * i / c
        fold = np.sin(a * 13 + .8 * np.sin(2 * a))
        for j in range(r):
            v = j / (r - 1)
            rad = (.066 + .081 * v ** 1.2) * (1 + .11 * fold * min(1, .2 + 1.6 * v))
            pts.append(sh + ax * (-.030 + .50 * v) + [0, -.050 * v * max(0, -np.cos(a) * 1.) * 0, -.05 * v * (1 - np.cos(a)) * .5] + uu * rad * np.sin(a) + ww * rad * np.cos(a) * 1.08)
    s = drape(np.array(pts, F), c, r, True, (under, quads), pin=lambda i, j: j == 0, frames=36, stiff=.6, mass=.25)
    dress(ROBE, s, c, r, True, 4200, 1.05 / c / 2, .50 / (2 * r - 2), arm=arm_share if side < 0 else 0)
log('sleeves')

# A mantle from the shoulders, open in front, with a short train.
c, r = 132, 80
pts = []
for i in range(c):
    s = i / (c - 1) * 2 - 1
    a = np.pi + s * 1.72
    fold = np.sin(s * 34 + 1.2 * np.sin(s * 5))
    for j in range(r):
        v = j / (r - 1)
        k = (1 + .10 * fold * min(1, .1 + 1.5 * v)) * (1 + .60 * v ** 1.1)
        x, z = .232 * np.sin(a) * k, .135 * np.cos(a) * k - .035 - .20 * v ** 2
        pts.append((x, 2.115 - .055 * abs(s) ** 3 - 2.22 * v if v < .92 else .075 + .02 * (1 - v), z - max(0, v - .92) * 2.4))
mantle = drape(np.array(pts, F), c, r, False, (under, quads), pin=lambda i, j: j == 0, frames=50, stiff=.8, mass=.4, floor=.012, extra=[(gown, C, R, True)])
dress(ROBE, mantle, c, r, False, 13000, 2.6 / c / 2, 2.25 / (2 * r - 2))
log('mantle')

# The sash: a band, and two ends that hang before the gown.
front = grid(gown, C, R, closed=True)
bvh = BVHTree.FromPolygons(front[0].tolist(), front[1].tolist())
k = 96
band = []
for i in range(k + 1):
    a = tau * i / k
    for h, o in ((-.046, -.004), (-.046, .009), (-.02, .013), (0, .010), (.022, .014), (.046, .010), (.046, -.004)):
        rx, rz = .166 + o, .121 + o
        band.append((rx * np.sin(a), 1.592 + h - .020 * np.cos(a), rz * np.cos(a) - .005))
p, t, m, uv = grid(np.array(band, F), k + 1, 7, u=.95 / k, v=.0155)
cast.add(SASH, p, t, m, uv)
for x0, wide, long, lean in ((-.018, .055, .98, -.012), (.030, .050, .80, .030)):
    c, r = 15, 60
    pts = []
    for i in range(c):
        u = i / (c - 1) * 2 - 1
        for j in range(r):
            v = j / (r - 1)
            w = wide * (.42 + .85 * v ** .8)
            pts.append((x0 + u * w + lean * v, 1.585 - long * v, .40 + .010 * np.sin(u * 9)))
    pts = np.array(pts, F)
    for q in pts:
        hit = bvh.ray_cast((float(q[0]), float(min(q[1], 1.54)), .8), (0, 0, -1))[0]
        q[2] = max(hit[2] if hit else .12, .118) + .012 + .004 * abs(np.sin(q[0] * 160))
    # Hung weight pulls the ends straight over the hollows.
    g = pts.reshape(c, r, 3)
    for j in range(r - 2, 0, -1):
        g[:, j, 2] = np.maximum(g[:, j, 2], g[:, j + 1, 2] * .0 + g[:, j, 2])
    for _ in range(12):
        g[:, 1:-1, 2] = np.maximum(g[:, 1:-1, 2], (g[:, :-2, 2] + g[:, 2:, 2]) / 2)
    p, t, m, uv = grid(g.reshape(-1, 3), c, r, u=wide * 2 / c, v=long / r)
    cast.add(SASH, p, t, m, uv, both=True)

# The broad collar follows breast and shoulders from the neck outwards.
def lying(p):
    return body.breast(p) - .020 - .021 * smooth(.12, .22, np.abs(p[0]))


k, steps, reach = 120, 34, .212
a = np.linspace(0, tau, k + 1)
at = np.stack([.070 * np.sin(a), np.full(k + 1, 2.205), -.018 + .070 * np.cos(a)], 1)
rows = []
for j in range(steps + 1):
    for _ in range(8):
        d = lying(arrays(at.astype(np.float64)))
        g = slope(lying, at, .002)
        at = at - g * d[:, None]
    rows.append(at.copy())
    g = slope(lying, at, .002)
    out_ = np.stack([np.sin(a), np.full(k + 1, -.35), np.cos(a)], 1)
    out_ -= g * (out_ * g).sum(1, keepdims=True)
    at = at + out_ / np.linalg.norm(out_, axis=1, keepdims=True) * reach / steps
g = np.stack(rows, 1)
rim = slope(lying, g[:, -1], .002)
g = np.concatenate([g, (g[:, -1] - rim * .012)[:, None]], 1)
p, t, m, uv = grid(g.reshape(-1, 3), k + 1, steps + 2, u=1, v=reach / steps)
uv[:, 0] = np.repeat(np.linspace(0, 1, k + 1), steps + 2)
cast.add(PLATE, p, t, m, uv)
log('collar')

cast.shade(log)
cast.write(out, ink=dict(skin=SKIN, gold=GOLD, robe=ROBE, glow=GLOW, eye=EYE, plate=PLATE, sash=SASH))
log('done', cast.triangles)
if len(sys.argv) > sys.argv.index('--') + 2:
    from look import look
    look(cast, sys.argv[-1])
    log('pictures')
