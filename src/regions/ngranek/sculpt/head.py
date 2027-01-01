"""The likeness, in metres. Chin at v 0, brow at 212, crown at 345, f runs out of the rock. Both halves alike."""
import numpy as np

F = np.float32


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bell(x):
    return np.exp(-np.minimum(x * x, 40))


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def smax(a, b, k):
    return -smin(-a, -b, k)


def rod(p, a, b, ra, rb):
    d = [b[i] - a[i] for i in range(3)]
    t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / sum(c * c for c in d), 0, 1)
    return np.sqrt(sum((p[i] - a[i] - t * d[i]) ** 2 for i in range(3))) - ra - (rb - ra) * t


def chain(p, points, k):
    out = None
    for a, b in zip(points, points[1:]):
        d = rod(p, a[:3], b[:3], a[3], b[3])
        out = d if out is None else smin(out, d, k)
    return out


def egg(p, c, r, turn=None):
    q = [p[i] - c[i] for i in range(3)]
    if turn is not None:
        q = [sum(turn[j][i] * q[j] for j in range(3)) for i in range(3)]
    k0 = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3)))
    k1 = np.sqrt(sum((q[i] / r[i] ** 2) ** 2 for i in range(3)))
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def turned(x=0, y=0, z=0):
    a, b, c = np.radians([x, y, z])
    X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]])
    Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(F)


def curve(v, *stops):
    """Monotone cubic through the stops: a drawn contour, without corners."""
    xs, ys = (np.array(c, F) for c in zip(*stops))
    d = np.diff(ys) / np.diff(xs)
    m = np.concatenate([[d[0]], np.where(d[1:] * d[:-1] > 0, 2 * d[1:] * d[:-1] / (d[1:] + d[:-1] + 1e-9), 0), [d[-1]]]).astype(F)
    v = np.clip(v, xs[0], xs[-1])
    k = np.clip(np.searchsorted(xs, v) - 1, 0, len(xs) - 2)
    w = xs[k + 1] - xs[k]
    t = (v - xs[k]) / w
    return ((1 + 2 * t) * (1 - t) ** 2 * ys[k] + t * (1 - t) ** 2 * w * m[k]
            + t * t * (3 - 2 * t) * ys[k + 1] + t * t * (t - 1) * w * m[k + 1]).astype(F)


def arc(t):
    return np.maximum(np.sin(np.pi * np.clip(t, 0, 1)), 0)


INNER, OUTER = (15, 181), (77, 191)
BALL = (43, 185.5, -13), (36, 18, 22)


def lids(s, f):
    """Heights of the two edges on a chart that goes on round the temple."""
    e = s + .55 * np.maximum(0, -2 - f)
    t = np.clip((e - INNER[0]) / (OUTER[0] - INNER[0]), 0, 1)
    base = INNER[1] + (OUTER[1] - INNER[1]) * t
    # The upper lid has all but fallen. What is left between the two looks down.
    up = base + 1.2 + 3.4 * arc(t ** .85) ** .8
    low = base + .4 - 3.6 * arc(t ** 1.15) ** .85
    return e, t, up, low


def cap(s, v, f):
    """A tight cap, struck in few great planes."""
    d = None
    for turn, up, reach in ((0, 13, 104), (38, 11, 99.5), (80, 5, 89), (18, 46, 117), (64, 43, 109), (0, 78, 116)):
        a, b = np.radians(turn), np.radians(up)
        plane = s * np.sin(a) * np.cos(b) + (v - 236) * np.sin(b) + (f + 82) * np.cos(a) * np.cos(b) - reach
        d = plane if d is None else smax(d, plane, 1.5)
    # Its hem crosses the forehead, falls before the ear and is bound by a plain band.
    side = np.hypot(s, np.maximum(0, -f) * 1.0)
    hem = 268 - .0009 * s * s - 78 * smooth(66, 99, side)
    fall = np.sqrt(1 + (7 * np.clip((side - 66) / 33, 0, 1) * (1 - np.clip((side - 66) / 33, 0, 1)) * 2) ** 2)
    band = (v > hem) & (v < hem + 13)
    d = d - 2.6 * np.minimum(smooth(-1, .8, v - hem), smooth(14, 12.2, v - hem))
    return smax(d, (hem - v) / fall, 2)


def ear(s, v, f):
    """Turned out from the skull. The lobe falls to the jaw and is drawn out by its jewel."""
    c, w = np.cos(.62), np.sin(.62)
    x, z = (s - 91) * c - (f + 50) * w * -1 * -1, (s - 91) * w + (f + 50) * c
    half = curve(v, (26, 5), (33, 9.5), (46, 11.5), (74, 9.5), (104, 11), (134, 17), (168, 24), (196, 25), (212, 19), (220, 9), (223, 1))
    mid = curve(v, (26, -4), (80, -3), (120, 0), (170, 5), (200, 6), (223, 1))
    q = x - mid
    side = np.maximum(np.abs(q) - half, np.maximum(25 - v, v - 223))
    inner = -side
    # Helix, scapha, the inner fold and the shell, as four levels with crisp borders.
    front = 7.5 * smooth(.2, 2.6, inner) * smooth(9.5, 6.4, inner)
    front += 4.6 * bell((np.hypot((q + 3) / 14, (v - 172) / 36) - 1) / .20) * smooth(5, 10, inner)
    front -= 9 * smooth(1, .72, np.hypot((q + 4) / 13, (v - 166) / 33))
    front += 5 * bell((v - 150) / 11) * bell((q + half * .86) / 5)
    # The slit of the long lobe.
    slit = np.hypot(q / 3.6, (v - 66) / 24) - 1
    plate = smax(side, np.maximum(z - 1.5 - front, -z - 11), 2.4)
    plate = smax(plate, -slit * 3.6, 1.4)
    return plate


def jewel(s, v, f):
    r = np.hypot(s - 94, f + 50)
    turn = np.arctan2(s - 94, f + 50)
    wide = curve(v, (-44, .3), (-34, 2.2), (-18, 6.4), (-6, 9.4), (1, 9.8), (4, 5), (6, 4), (8, 7), (11, 7.4), (14, 4), (16, 3.6), (18, 5.8), (22, 6.2), (26, 3), (34, 2.6))
    wide = wide + .55 * np.abs(np.sin(turn * 5)) * smooth(-40, -18, v) * smooth(4, 1, v)
    return np.maximum((r - wide) * .8, np.maximum(-44 - v, v - 34))


def head(u, v, f):
    s = np.sqrt(u * u + 3)
    q = [s, v, f]
    # Long skull, high brow, the mask of the face, one plane of jaw on each side.
    d = egg(q, (0, 226, -84), (85, 112, 100))
    d = smin(d, egg(q, (0, 238, -36), (72, 74, 53)), 34)
    d = smin(d, egg(q, (0, 142, -46), (70, 126, 62)), 34)
    d = smin(d, rod(q, (68, 128, -70), (54, 68, -58), 13, 13), 36)
    d = smin(d, rod(q, (54, 68, -58), (13, 15, -2), 13, 12), 34)
    d = smin(d, egg(q, (0, 40, -8), (28, 34, 26)), 24)
    # High cheekbones with the bone felt under the stone, hollow cheeks below them.
    d = smin(d, chain(q, [(50, 143, -1, 10), (68, 151, -23, 9), (82, 163, -52, 8)], 6), 40)
    d = smin(d, egg(q, (0, 74, -8), (34, 34, 31)), 26)
    d = smin(d, egg(q, (0, 13, 7), (14, 17, 15)), 18)
    d = smax(d, -egg(q, (70, 101, 20), (17, 38, 19), turned(0, 34, -12)), 34)
    d = smax(d, -egg(q, (106, 226, 4), (19, 38, 34)), 28)
    # The orbit is cut deep under a brow that is one clean edge from the nose to the temple.
    d = smax(d, -egg(q, (41, 188, 23), (36, 20, 25), turned(0, 24, 6)), 13)
    brow = 203 + 21 * np.sin(np.clip((s - 5) / 82, 0, 1) * 2.35) - .10 * s
    ridge = v - brow
    d = d - 3.8 * smooth(-1.6, 1.2, ridge) * bell(np.maximum(0, ridge) / 15) * smooth(3, 13, s) * smooth(92, 70, s) * smooth(-60, -36, f)
    # Ball, heavy upper lid, lower lid.
    ball = egg(q, *BALL, turned(0, 21, 4))
    e, t, up, low = lids(s, f)
    front = smooth(-50, -32, f)
    inside = smooth(-.02, .10, t) * smooth(1, .93, t) * front
    d = smin(d, ball - 3.2, 7)
    d = d - 2.3 * inside * smooth(0, 1.4, v - up) * bell(np.maximum(0, v - up - 3) / 7.5)
    d = d + 2.2 * inside * bell((v - up - 14.5 - 3 * arc(t)) / 1.7)
    d = d - 1.5 * inside * smooth(0, 1.2, low - v) * bell(np.maximum(0, low - v - 1) / 3.4)
    d = d + 1.0 * inside * bell((low - v - 9) / 2.4)
    hole = np.maximum(np.maximum(v - up, low - v), np.maximum(INNER[0] + 1 - e, e - OUTER[0] + 1))
    d = smax(d, -np.where(f > -48, hole, 20), .8)
    d = np.minimum(d, ball + 1.4)
    # Nose: thin and straight out of the forehead, two planes that meet in an edge.
    line = curve(v, (96, 34), (103, 39), (109, 42.5), (116, 42), (160, 31), (198, 20.5), (216, 17), (238, 13))
    open_ = curve(v, (96, .30), (110, .34), (135, .33), (170, .40), (200, .55), (238, 1.1))
    n = (s - 2.0 - np.maximum(0, line - f) * open_) / np.sqrt(1 + open_ ** 2)
    n = smax(n, f - line, 2.2)
    n = smax(n, np.maximum(101.5 - v - .16 * (f - 20), v - 236), 2.2)
    n = np.maximum(n, -f - 14)
    d = smin(d, n, 7)
    wing = egg(q, (8.2, 108.5, 17), (7, 7.6, 15.5), turned(0, 16, 0))
    d = smin(d, wing, 9)
    d = smax(d, -egg(q, (6.2, 99.2, 25), (2.6, 4.6, 8.5), turned(0, 10, 0)), 1.6)
    # From the wing of the nose one shallow plane runs down beside the mouth.
    d = d + 2.0 * bell((s - 17 - .30 * (104 - v)) / 5) * smooth(62, 74, v) * smooth(110, 98, v) * (f > 0)
    d = d + 1.5 * bell(s / 3.6) * smooth(78, 82, v) * smooth(100, 95, v) * (f > 0)
    # Mouth: small and shut, its corners level.
    m = np.clip(s / 27, 0, 1)
    shut = 68 - 1.3 * bell(m / .22) + .8 * bell((m - .42) / .22) - 1.6 * m ** 2.5
    top = shut + (9.6 - 2.4 * bell(m / .15)) * (1 - m ** 1.7)
    foot = shut - 12.0 * (1 - m ** 2.3) ** .8
    face = smooth(2, 12, f)
    over, under = np.clip((v - shut) / np.maximum(top - shut, .4), 0, 1), np.clip((shut - v) / np.maximum(shut - foot, .4), 0, 1)
    full = np.maximum(0, 1 - m ** 2.2)
    d = d - face * (v >= shut) * 4.4 * np.sin(np.pi * np.clip(over, 0, 1) ** .8) * full ** .7
    d = d - face * (v < shut) * 5.4 * np.sin(np.pi * np.clip(under, 0, 1) ** .86) * full ** .8
    d = d + face * 2.1 * bell((v - shut) / 1.3) * smooth(1.04, .9, m)
    d = d + face * 1.2 * bell(np.hypot(s - 28.5, v - shut + 1.5) / 5)
    d = d + face * 3.2 * bell(s / 20) * bell((v - 47) / 6)
    d = smin(d, cap(s, v, f), .6)
    d = smin(d, ear(s, v, f), 3)
    # The lobe and the shell stay bound to the rock behind.
    return np.minimum(d, jewel(s, v, f))
