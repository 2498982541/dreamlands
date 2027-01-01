"""Naive surface nets over sparse blocks."""
import multiprocessing
import numpy as np

F = np.float32
B = 40


def extract(field, low, high, step, keep=None, workers=1, band=None):
    """With a band only cells whose coarse value lies within it are asked for the fine one."""
    global job
    n = [int(np.ceil((high[k] - low[k]) / step / B)) for k in range(3)]
    size = [n[k] * B + 3 for k in range(3)]
    job = field, low, step, keep, band, size
    slabs = [(i, j, n[2]) for i in range(n[0]) for j in range(n[1])]
    if workers > 1:
        with multiprocessing.get_context('fork').Pool(workers) as pool:
            parts = pool.map(slab, slabs, chunksize=1)
    else:
        parts = [slab(s) for s in slabs]
    ids, xyz, quads = (np.concatenate([c for part in parts for c in part[k]]) for k in range(3))
    unique, first = np.unique(ids, return_index=True)
    faces = np.searchsorted(unique, quads)
    good = (unique[np.minimum(faces, len(unique) - 1)] == quads).all(1)
    return xyz[first], faces[good]


def fine(field, axes, probe, reach):
    """Trilinear between the probes, exact near the surface."""
    m = len(axes[0])
    s = probe
    for axis in range(3):
        t = np.arange(m, dtype=F) / 7
        i = np.minimum(t.astype(int), s.shape[axis] - 2)
        w = (t - i).reshape([-1 if a == axis else 1 for a in range(3)])
        s = s.take(i, axis) * (1 - w) + s.take(i + 1, axis) * w
    near = np.abs(s) < reach
    i, j, k = np.nonzero(near)
    if len(i):
        s[near] = field(axes[0][i], axes[1][j], axes[2][k])
    return s


def slab(where):
    field, low, step, keep, band, size = job
    xyz, ids, quads = [], [], []
    key = lambda i, j, k: (i.astype(np.int64) * size[1] + j) * size[2] + k
    bi, bj, depth = where
    for bk in range(depth):
        start = [bi * B, bj * B, bk * B]
        corner = [low[a] + start[a] * step for a in range(3)]
        if keep and not keep(corner, B * step):
            continue
        axes = [corner[a] + (np.arange(B + 2, dtype=F) - 1) * step for a in range(3)]
        axes = [a.astype(F) for a in axes]
        coarse = np.meshgrid(*[a[0] + np.arange(7, dtype=F) * 7 * step for a in axes], indexing='ij')
        probe = field(*[c.astype(F) for c in coarse])
        reach = 7 * step * 1.9 + 7
        if probe.min() > reach or probe.max() < -reach:
            continue
        if band:
            s = fine(field, axes, probe, band)
        else:
            s = field(*(c.astype(F) for c in np.meshgrid(*axes, indexing='ij')))
        inside = s < 0
        if inside.all() or not inside.any():
            continue
        m = B + 1
        total = np.zeros((m, m, m), F)
        centre = [np.zeros((m, m, m), F) for _ in range(3)]
        for axis in range(3):
            o = [a for a in range(3) if a != axis]
            for p in (0, 1):
                for q in (0, 1):
                    a = [slice(0, m)] * 3
                    a[o[0]] = slice(p, m + p)
                    a[o[1]] = slice(q, m + q)
                    b = list(a)
                    b[axis] = slice(1, m + 1)
                    sa, sb = s[tuple(a)], s[tuple(b)]
                    cross = (sa < 0) != (sb < 0)
                    t = np.where(cross, sa / np.where(cross, sa - sb, 1), 0)
                    total += cross
                    centre[axis] += t
                    centre[o[0]] += p * cross
                    centre[o[1]] += q * cross
        used = total > 0
        i, j, k = np.nonzero(used)
        w = total[used]
        pos = np.stack([axes[a][0] + (np.array([i, j, k][a]) + centre[a][used] / w) * step for a in range(3)], 1)
        xyz.append(pos.astype(F))
        ids.append(key(i + start[0], j + start[1], k + start[2]))
        for axis in range(3):
            o = [(axis + 1) % 3, (axis + 2) % 3]
            a = [slice(1, B + 1)] * 3
            b = list(a)
            b[axis] = slice(2, B + 2)
            sa, sb = inside[tuple(a)], inside[tuple(b)]
            for flip, mask in ((False, sa & ~sb), (True, ~sa & sb)):
                c = [q + 1 for q in np.nonzero(mask)]
                if not len(c[0]):
                    continue
                ring = []
                for p, q in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
                    d = [v.copy() for v in c]
                    d[o[0]] += p
                    d[o[1]] += q
                    ring.append(key(d[0] + start[0], d[1] + start[1], d[2] + start[2]))
                quads.append(np.stack(ring[::-1] if flip else ring, 1))
    return ids, xyz, quads
