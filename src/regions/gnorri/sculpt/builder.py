"""A gnorri: an old man to the hips and a fish below them, with a light between his hands. Three metres, he hangs upright in the water."""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sarnath/sculpt'))
from cast import F, bell, cast, chain, egg, local, look, noise, rod, rough, smax, smin, smooth, turned, write  # noqa: E402

skull, bow = (0, 2.66, .46), turned(x=17)


def sheet(q, thick, edge):
    """A fin: q is across, along and out from its root, edge how far it reaches at each place along."""
    across, along, out = q
    return np.maximum(np.abs(across) - thick * smooth(1.1, .0, np.clip(out / np.maximum(edge, .01), 0, 1)) - .012, np.maximum(out - edge, -out - .08)) * .8


def head(p):
    x, y, z = local(p, skull, bow)
    m = [np.abs(x), y, z]
    d = egg(m, (0, .06, -.04), (.27, .32, .34))
    # Heavy brow, sunken cheeks, a nose worn broad, lips under the beard.
    d = smin(d, chain(m, [(0, .12, .27, .055), (.13, .15, .24, .06), (.24, .08, .10, .05)], .03), .06)
    d = smin(d, egg(m, (0, -.13, .14), (.20, .20, .20)), .10)
    d = smin(d, chain(m, [(0, .08, .28, .035), (0, -.05, .36, .055)], .02), .05)
    d = smin(d, egg(m, (.055, -.06, .32), (.04, .035, .05)), .03)
    d = smax(d, -egg(m, (.115, .055, .30), (.065, .045, .08)), .04)
    return np.minimum(d, np.sqrt((m[0] - .112) ** 2 + (y - .052) ** 2 + (z - .235) ** 2) - .042)


def beard(p):
    """Ropes that the water lifts. They hang from cheek and chin and are drawn back under the arms."""
    d = None
    for k in range(13):
        s = (k - 6) / 6
        lift = .10 * np.sin(k * 2.4)
        root = (.21 * s, 2.47 + .13 * abs(s), .70 - .22 * s * s)
        path = [(*root, .062), (.27 * s + .02 * np.sin(k), 2.16 + .06 * abs(s), .78 - .18 * s * s + lift * .4, .066),
                (.33 * s + .05 * np.sin(k * 1.7), 1.80, .66 - .12 * abs(s) + lift, .052), (.40 * s + .06 * np.cos(k * 2.1), 1.42 + .1 * abs(s), .60 + 1.4 * lift, .034),
                (.42 * s - .05 * np.sin(k), 1.14 + .14 * np.cos(k * 1.3), .46 + lift, .008)]
        c = chain(p, path, .05)
        d = c if d is None else smin(d, c, .035)
    return d + .010 * np.sin(p[0] * 95 + 5 * np.sin(p[1] * 7)) * smooth(2.55, 2.4, p[1])


def fins(p):
    x, y, z = p
    # The comb from the brow down the back, held by rays.
    t = np.clip((3.02 - y) / 1.9, 0, 1)
    back = np.interp(y, [1.0, 1.45, 2.0, 2.35, 2.6, 2.9, 3.1], [-.38, -.34, -.26, -.12, .10, .28, .42]).astype(F)
    rays = np.abs(np.sin((y * 1.0 + .55 * z) * 21))
    edge = (.52 * np.maximum(np.sin(np.pi * np.clip(t * .92 + .08, 0, 1)), 0) ** .7) * (.80 + .20 * rays)
    d = sheet((x + .05 * np.sin(y * 3 + z * 2), y, back - z), .030 + .022 * rays, edge.astype(F))
    d = np.maximum(d, np.maximum(y - 3.12, 1.05 - y))
    m = np.abs(x)
    # Ears like the fins of a ray, one pair at the elbows, one at the hips.
    for (cx, cy, cz), turn, long, wide, n in (((.24, 2.72, .36), (0, -62, 38), .66, 1.0, 5), ((.70, 1.66, .38), (10, -40, -20), .55, .8, 4), ((.24, 1.02, -.16), (0, -50, -30), .70, .9, 5)):
        q = local([m, y, z], (cx, cy, cz), turned(*turn))
        r, a = np.sqrt(q[1] ** 2 + q[0] ** 2), np.arctan2(q[1], q[0])
        ray = np.abs(np.cos(a * n * 1.9))
        e = np.maximum(np.abs(q[2] + .10 * r * r * 2) - .023 - .018 * ray * smooth(long, 0, r), r - long * (.78 + .22 * ray))
        d = np.minimum(d, np.maximum(e, np.abs(a) - wide) * .8)
    # The tail: two lobes, long and ragged.
    q = local(p, (0, .34, -1.62), turned(x=-16))
    r, a = np.sqrt(q[0] ** 2 + q[2] ** 2), np.arctan2(np.abs(q[0]), -q[2])
    ray = np.abs(np.cos(a * 11))
    long = (.62 + .50 * bell((a - .62) / .33)) * (.86 + .14 * ray)
    e = np.maximum(np.abs(q[1] - .10 * np.sin(r * 4)) - .024 - .024 * ray * smooth(1.1, 0, r), r - long)
    return np.minimum(d, np.maximum(e, a - 1.12) * .8)


def form(p):
    x, y, z = p
    m = [np.abs(x), y, z]
    d = chain(p, [(0, 2.44, .28, .17), (0, 2.14, .10, .34), (0, 1.72, -.02, .33), (0, 1.32, -.10, .28), (0, .96, -.26, .27), (.02, .64, -.60, .20), (.0, .42, -1.08, .135), (0, .34, -1.62, .075)], .22)
    d = smin(d, egg(m, (.24, 2.16, .12), (.27, .22, .23)), .14)
    # Old shoulders, thin arms, large hands.
    d = smin(d, chain(m, [(.42, 2.14, .12, .15), (.70, 1.68, .38, .105), (.42, 1.62, .78, .080), (.24, 1.66, .96, .07)], .06), .10)
    for k in range(4):
        d = smin(d, chain(m, [(.24, 1.66 + .02 * k, .98, .035), (.19 - .01 * k, 1.60 + .055 * k, 1.10, .028), (.09, 1.62 + .055 * k, 1.17, .020)], .015), .03)
    ribs = np.sin(y * 34 - 9 * np.abs(x)) * bell((y - 1.85) / .24) * smooth(.12, .25, np.abs(x)) * smooth(-.1, .1, z)
    d = d - .010 * ribs
    # Scales come in at the waist.
    s = .085
    row = np.floor(y / (s * .8) - .5 * z / s)
    a = np.arctan2(x, z + .3) * .30 / s + .5 * np.mod(row, 2)
    u, v = a - np.floor(a) - .5, y / (s * .8) - .5 * z / s - row - .5
    d = d - .014 * (1 - np.minimum(1, (u * 2) ** 2 + (v * 2) ** 2)) * smooth(1.75, 1.35, y) * smooth(-1.6, -1.2, z)
    return smin(d, head(p), .07)


def lamp(p):
    return np.sqrt(p[0] ** 2 + (p[1] - 1.76) ** 2 + (p[2] - 1.09) ** 2) - .125


def field(p):
    return np.minimum(np.minimum(smin(smin(form(p), fins(p), .035), beard(p), .02), lamp(p)), 9)


def colour(p, n):
    f, b, l, a = fins(p), beard(p), lamp(p), form(p)
    return smooth(.02, .0, f) * smooth(.0, .03, a), smooth(.03, .01, l), smooth(.02, .0, b) * smooth(-.01, .02, a)


levels = cast(field, (-1.5, -.2, -3.0), (1.5, 3.5, 1.6), .024, [16000, 7000, 2500, 900], reach=.5, colour=colour, crumb=.0008)
write('content/masters/models/beasts/builder.bin', levels)
look(levels, 'builder', 1, (0, 1.6, -.3), [(-30, .6, 7, 45), (90, .3, 7, 45), (10, .6, 3.6, 45), (155, 2, 7, 45)])
