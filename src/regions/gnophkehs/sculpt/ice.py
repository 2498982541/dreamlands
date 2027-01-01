"""Broken glacier: walls, towers and fallen blocks of old ice under snow. Metres."""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sarnath/sculpt'))
from cast import F, bell, cast, look, noise, rough, smax, smin, smooth, turned, write  # noqa: E402

# Each block: centre, half extent, turn in degrees about x, y, z.
forms = {
    # A wall the crevasses have cut into leaning slabs.
    'wall': [((-7.4, 4.0, .4), (2.5, 7.0, 3.4), (4, 12, 7)), ((-3.1, 5.6, -.6), (2.0, 9.6, 3.0), (-5, -8, 3)), ((.9, 4.4, .5), (2.1, 7.6, 3.6), (6, 5, -4)),
             ((4.4, 6.3, -.4), (1.6, 10.2, 2.7), (-3, 14, -7)), ((8.0, 3.0, .3), (2.4, 5.6, 3.1), (8, -11, -12)), ((-1.0, .4, 4.2), (3.4, 1.6, 1.9), (18, 21, 5))],
    # Two towers, one resting on the other.
    'tower': [((0, 6.5, 0), (2.7, 12.0, 2.3), (3, 10, 5)), ((3.4, 3.6, .8), (1.8, 7.6, 1.9), (-4, -20, 16)), ((-2.9, 1.8, 1.2), (1.9, 4.0, 2.0), (12, 30, -9)), ((1.2, .5, 3.4), (2.0, 1.3, 1.5), (22, 40, 12))],
    # A slab that has tipped over and hangs.
    'slab': [((-1.4, 3.0, 0), (2.6, 5.6, 3.4), (0, 8, 10)), ((2.6, 6.4, -.3), (1.3, 7.2, 3.0), (5, 16, -31)), ((5.8, 1.2, 1.0), (2.1, 2.6, 2.2), (14, -24, -20)), ((-4.8, .8, 1.4), (1.9, 1.9, 2.1), (-12, 35, 16))],
    # What came down.
    'fallen': [((-2.4, .8, 0), (2.2, 1.5, 1.7), (21, 14, 24)), ((1.0, 1.3, -.6), (1.5, 2.3, 1.6), (-16, 40, -30)), ((3.5, .5, .9), (1.4, 1.1, 1.8), (9, -33, 17)), ((.4, .2, 2.3), (1.1, .8, .9), (30, 8, -12)), ((-4.9, .1, 1.2), (.9, .7, 1.0), (12, 50, 24))],
}
counts = dict(wall=[15000, 6000, 1900, 600], tower=[12000, 4600, 1400, 450], slab=[12000, 4600, 1400, 450], fallen=[5000, 2000, 700, 200])

for lot, (name, blocks) in enumerate(forms.items()):
    turns = [turned(*b[2]) for b in blocks]

    def ice(p, blocks=blocks, turns=turns, lot=lot):
        x, y, z = p
        d = None
        # Frost splits along flat faces, thaw hollows them out like shells.
        w = [p[i] + .20 * noise(p, 3.4, 31 + i + lot) + .5 * np.sign(noise(p, 5.2, 41 + i + lot)) * smooth(.0, .06, np.abs(noise(p, 5.2, 41 + i + lot))) for i in range(3)]
        for k, ((c, h, _), t) in enumerate(zip(blocks, turns)):
            q = [sum(t[j][i] * (w[j] - c[j]) for j in range(3)) for i in range(3)]
            a = [np.abs(q[i]) - h[i] - (.45 if i == 0 else 0) for i in range(3)]
            b = np.maximum(np.maximum(a[0], a[1]), a[2])
            # Every arris is broken off at its own slant.
            for n, (u, v, s, t_) in enumerate(((0, 1, 1, 1), (0, 1, -1, 1), (2, 1, 1, 1), (2, 1, -1, 1), (0, 2, 1, 1), (0, 2, -1, 1), (0, 2, 1, -1))):
                m = .35 + .5 * ((k * 7 + n * 5 + lot * 3) % 11) / 11
                b = smax(b, (q[u] * s * (1 - m) + q[v] * t_ * m) / np.hypot(m, 1 - m) - (h[u] * (1 - m) + h[v] * m) / np.hypot(m, 1 - m) * (.82 + .16 * ((k + n * 3) % 4) / 4), .04)
            # Flakes have come off along planes of their own.
            chance = np.random.default_rng(100 * lot + k)
            for _ in range(9):
                n_ = chance.normal(size=3) * (1, .45, 1)
                n_ /= np.linalg.norm(n_)
                far = sum(abs(n_[i]) * h[i] for i in range(3)) * (.60 + .22 * chance.random())
                b = smax(b, sum(q[i] * n_[i] for i in range(3)) - far, .03)
            d = b if d is None else np.minimum(smin(d, b, .10), 99)
        shells = np.abs(noise(p, 2.3, 60 + lot))
        d = d + .20 * shells + .13 * np.abs(noise(p, .85, 70 + lot)) - .2
        # It splits along standing joints, wide where it has begun to part.
        for way, pitch, seed in (((.93, .10, .35), 2.3, 101), ((-.42, .16, .89), 3.1, 111)):
            s = (sum(p[i] * way[i] for i in range(3)) + .55 * noise(p, 2.8, seed + lot)) / pitch
            near = np.abs(s - np.floor(s) - .5) * pitch
            d = d + (.34 * bell(near / .10) + .10 * bell(near / .34)) * smooth(-.25, .3, noise(p, 3.6, seed + 5 + lot))
        # Years of snow lie in it as bands that lean with the ice.
        years = y * 1.55 + .28 * x + .7 * noise(p, 4.5, 81)
        return d + .17 * bell((years - np.floor(years) - .5) / .09) * smooth(-.3, .3, noise(p, 3.1, 82))

    def snow(p, ice=ice):
        lying = ice([p[0], p[1] - .62, p[2]]) + .30 + .10 * noise(p, 1.3, 90)
        # It has drifted against the foot.
        r = np.maximum(ice([p[0], np.minimum(p[1], 1.4), p[2]]), -9)
        drift = p[1] - 1.45 * np.exp(-np.maximum(r, 0) / 1.5) + .25 + .25 * noise(p, 2.6, 91)
        return np.minimum(lying, np.maximum(drift, r - 4.2))

    def field(p, ice=ice, snow=snow):
        return smin(ice(p), snow(p), .16)

    def colour(p, n, ice=ice, snow=snow):
        white = smooth(-.10, .16, ice(p) - snow(p) + .16 * noise(p, .5, 92)) * smooth(-.15, .3, n[:, 1])
        old = np.clip(.5 + .5 * rough(p, 2.4, 95, 2), 0, 1)
        years = p[1] * 1.55 + .28 * p[0] + .7 * noise(p, 4.5, 81)
        return white, old, smooth(.22, .06, np.abs(years - np.floor(years) - .5))

    high = max(c[1] + h[1] for c, h, _ in blocks) + 1.5
    wide = max(abs(c[0]) + h[0] for c, h, _ in blocks) + 5
    levels = cast(field, (-wide, -1.5, -9), (wide, high, 9), .15, counts[name], reach=3.2, colour=colour, floor=-.9)
    write(f'content/masters/models/beasts/ice-{name}.bin', levels)
    look(levels, 'ice-' + name, 1, (0, high * .42, 0), [(-25, 3, high * 2.6, 45), (150, 3, high * 2.6, 45)], shade=(.6, .66, .7))
