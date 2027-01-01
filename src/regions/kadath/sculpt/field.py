"""Distance fields in numpy: rods and eggs that melt together, and a net thrown over them."""
import os
import sys
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../../ngranek/sculpt'))
import nets  # noqa: E402

F = np.float32


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bell(x):
    return np.exp(-x * x)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k / 4


def smax(a, b, k):
    return -smin(-a, -b, k)


def rod(p, a, b, ra, rb=None):
    rb = ra if rb is None else rb
    d = [b[i] - a[i] for i in range(3)]
    t = np.clip(sum((p[i] - a[i]) * d[i] for i in range(3)) / max(1e-12, sum(c * c for c in d)), 0, 1)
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
    """Rows are world axes, columns the axes of the thing. Degrees, first about x, then y, then z."""
    a, b, c = np.radians([x, y, z])
    X = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
    Y = np.array([[np.cos(b), 0, np.sin(b)], [0, 1, 0], [-np.sin(b), 0, np.cos(b)]])
    Z = np.array([[np.cos(c), -np.sin(c), 0], [np.sin(c), np.cos(c), 0], [0, 0, 1]])
    return Z @ Y @ X


def net(field, low, high, step):
    # The net works in units of a hundredth, its margins were made for a mountain.
    k = 100.0
    xyz, quads = nets.extract(lambda x, y, z: field([x / k, y / k, z / k]) * k,
                              [c * k for c in low], [c * k for c in high], step * k)
    return xyz / k, quads
