"""Bokrug, the water-lizard, cut from one block before there were men. Seen as a boulder first."""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import bell, box, cast, chain, crack, egg, local, log, look, noise, rod, rough, smax, smin, smooth, turned, write  # noqa: E402

neck, bow = (.10, 1.42, 1.42), turned(x=7, y=-9, z=4)


def head(p):
    x, y, z = q = local(p, neck, bow)
    a = np.abs(x)
    m = [a, y, z]
    d = egg(m, (0, .10, .42), (.84, .47, .80))
    d = smin(d, egg(m, (0, -.05, 1.12), (.66, .30, .66)), .25)
    d = smin(d, egg(m, (0, -.33, .72), (.78, .27, .98)), .16)
    d = smin(d, egg(m, (.62, -.22, .22), (.36, .42, .48)), .2)
    # Brows run from the muzzle over the eyes and die away on the neck.
    d = smin(d, chain(m, [(.17, .20, 1.45, .05), (.40, .43, .95, .11), (.62, .53, .55, .13), (.66, .40, .02, .06)], .06), .13)
    d = smin(d, egg(m, (.57, .28, .66), (.27, .26, .34)), .10)
    # The eye lies deep under a lid that has not moved for ten thousand years.
    o, r = np.array([.66, -.02, .75]), np.array([.75, 0, -.66])
    e = [m[0] - .60, m[1] - .29, m[2] - .72]
    out, side = sum(e[i] * o[i] for i in range(3)), e[0] * r[0] + e[2] * r[2]
    up = e[1]
    lid = .070 - 1.5 * side ** 2 - .16 * side
    low = -.115 + 1.9 * side ** 2
    slot = np.maximum(np.maximum(up - lid, low - up), -(out - .02))
    d = smax(d, -slot, .035)
    ball = np.sqrt(side ** 2 + (up + .02) ** 2 + (out - .015) ** 2) - .175
    pupil = np.maximum(np.maximum(np.abs(side + .01) - .026 * (1 - (np.minimum(np.abs(up + .03), .1) / .1) ** 2), np.abs(up + .03) - .10), .13 - out)
    d = np.minimum(d, smax(ball, -pupil, .012))
    # Mouth: one long line, drooping at the corners, with a lip on either side.
    line = -.17 + .20 * (z - .9) - .42 * a ** 2 + .03 * np.cos(4.2 * z) - .22 * smooth(.50, .04, z) + .02 * noise(p, .5, 41)
    along = smooth(-.12, .10, z)
    d = d - .028 * along * (bell((y - line - .06) / .045) + 1.2 * bell((y - line + .065) / .05))
    d = d + .085 * along * bell((y - line) / .021)
    # Breath holes, folds of the throat, and creases behind the jaw.
    d = smax(d, -rod(m, (.20, .06, 1.80), (.27, .16, 1.56), .045, .03), .03)
    d = d + .020 * smooth(-.28, -.5, y) * np.sin(z * 17 + 2.2 * a) * smooth(1.3, .8, z)
    # Three gills lie back on the neck on each side. Some have lost their ends.
    for k, (h, long, open_) in enumerate(((.26, .92, .30), (.02, 1.02, .42), (-.22, .80, .34))):
        whole = 1 - .35 * smooth(-.1, .1, x if k == 1 else -x if k == 0 else x * 0 - 1)
        tip = (.72 + open_, h + .10 - .1 * k, -.10 - long * .8)
        g = chain(m, [(.62, h, .16, .17), ((.66 + tip[0]) / 2 + .04, h + .05, -.36, .15), (*tip, .085)], .05)
        g = np.maximum(g, -(z + .10 + long * whole))
        g = g + .014 * np.sin((y - h) * 70 + z * 9)
        d = smin(d, g, .07)
    return d


def ridge(p):
    """Worn combs along the back. Each has weathered in its own way."""
    d = None
    path = [(.08, 2.02, 1.05), (.03, 2.40, .52), (-.03, 2.66, -.05), (-.04, 2.70, -.64), (0, 2.46, -1.2), (.10, 2.06, -1.72), (.36, 1.62, -2.15), (.82, 1.24, -2.52)]
    for i, c in enumerate(path):
        r = (.17, .20, .26, .24, .27, .20, .17, .13)[i]
        g = egg(p, (c[0], c[1] - .06, c[2]), (r * .72, r * (.8, .6, .95, .5, .9, .95, .55, .8)[i], r * 1.2), turned(x=(-24, -14, -4, 6, 18, 28, 32, 30)[i]))
        d = g if d is None else np.minimum(d, g)
    return d


def scales(p, d):
    """Rows of scales, clear in the lee of the limbs and rubbed out where rain runs."""
    x, y, z = p
    a = np.arctan2(x, y - .9) * 1.45
    s = .19
    row = np.floor(z / (s * .8))
    u = a / s + .5 * np.mod(row, 2)
    u, v = u - np.floor(u) - .5, z / (s * .8) - row - .5
    dome = 1 - np.minimum(1, (np.abs(u) * 2) ** 2.4 + (np.abs(v) * 2) ** 2.4)
    kept = smooth(-.55, .25, noise(p, .95, 5)) * smooth(.45, .8, y) * smooth(1.35, 1.0, z)

    return d + kept * (.024 - .036 * dome)


def limb(p, side):
    x, y, z = p
    m = [x * side, y, z]
    # The arm bends out like a buttress, the hand lies flat with its fingers spread.
    hand = (1.22, .17, 1.92) if side > 0 else (1.16, .17, 1.66)
    d = chain(m, [(.80, 1.30, .78, .52), (1.42, .86, .42, .37), (1.40, .42, 1.10, .27), (hand[0], .22, hand[2], .20)], .16)
    for k in range(4):
        a = np.radians((-26, -3, 19, 44)[k] + (4 if side > 0 else -5))
        long = (.50, .62, .60, .46)[k] * (.45 if (side, k) == (-1, 2) else 1)
        tip = (hand[0] + np.sin(a) * long, .13, hand[2] + np.cos(a) * long)
        mid = (hand[0] + np.sin(a) * long * .55, .22, hand[2] + np.cos(a) * long * .55)
        d = smin(d, chain(m, [(hand[0], .18, hand[2], .13), (*mid, .085), (*tip, .062)], .03), .055)
    d = smin(d, egg(m, (hand[0] + .06, .10, hand[2] + .24), (.36, .09, .34)), .05)
    # The haunch is folded and heavy.
    d = np.minimum(d, smin(egg(m, (1.05, 1.02, -1.02), (.56, .84, .92), turned(x=-22)), chain(m, [(1.32, .52, -.36, .33), (1.45, .30, -.85, .24), (1.52, .2, -.32, .17)], .15), .16))
    for k in range(3):
        a = np.radians((-8, 18, 44)[k])
        d = smin(d, rod(m, (1.52, .17, -.32), (1.52 + np.sin(a) * .46, .11, -.32 + np.cos(a) * .46), .12, .055), .05)
    return d


def carved(p):
    """What the chisel drew on shoulder and haunch, nearly gone."""
    x, y, z = p
    out = 0
    for cy, cz, big, turn in ((1.12, .66, .50, 1), (1.12, -1.0, .66, -1)):
        r, a = np.sqrt((y - cy) ** 2 + (z - cz) ** 2), np.arctan2(y - cy, (z - cz) * turn)
        w = np.mod(r / big * 2.6 - a / (2 * np.pi), 1) - .5
        out = out + .040 * bell(w / .17) * smooth(big * 1.08, big * .9, r) * smooth(.04, .12, r)
    # Bands round the arm below it, like the rings of a serpent.
    out = out + .026 * bell((np.mod(y * 6.2 + .8 * z, 1) - .5) / .16) * smooth(.95, .8, y) * smooth(.24, .34, y) * smooth(.45, .6, z) * smooth(1.6, 1.4, z)
    return out * smooth(.95, 1.1, np.abs(x)) * smooth(-.6, .1, noise(p, .6, 52))


def base(p):
    d = box(p, (1.82, .62, 2.85), .05, (.10, -.52, .02))
    d = d + .035 * bell((p[1] + .07) / .02) * smooth(-.4, .1, noise(p, .8, 9))
    # Corners that frost has taken.
    for c, r in (((1.95, .15, 2.9), .62), ((-1.75, .1, -2.8), .75), ((-1.78, .15, .9), .30), ((.2, .2, 2.95), .26), ((1.98, .1, -.9), .36)):
        d = smax(d, -(np.sqrt(sum((p[i] - c[i]) ** 2 for i in range(3))) - r + .10 * rough(p, .3, 21)), .03)
    return d


def form(p):
    x, y, z = p
    d = chain(p, [(.10, 1.05, -1.62, .82), (-.04, 1.42, -.72, 1.16), (0, 1.38, .22, 1.10), (.06, 1.32, 1.00, .86), (.09, 1.34, 1.62, .66)], .5)
    d = smin(d, egg(p, (0, .55, -.2), (1.35, .75, 1.7)), .4)
    d = smin(d, chain(p, [(.10, .98, -1.75, .70), (.72, .66, -2.28, .52), (1.62, .47, -1.92, .40), (1.98, .39, -1.05, .32), (1.93, .33, -.05, .26), (1.72, .28, .72, .20), (1.62, .24, 1.28, .12), (1.80, .22, 1.62, .06)], .22), .22)
    d = scales(p, d)
    d = smin(d, ridge(p), .07)
    d = smin(d, limb(p, 1), .13)
    d = smin(d, limb(p, -1), .13)
    d = d + carved(p)
    # Folds of hide between shoulder, neck and flank.
    fold = np.sin(z * 9.5 + 1.8 * np.abs(x) + 1.2 * noise(p, .8, 3))
    d = d - .022 * fold * bell((z - .95) / .38) * smooth(.75, 1.2, y) * smooth(.35, .8, np.abs(x))
    d = smin(d, head(p), .12)
    return d


def splits(p):
    return crack(p, (.32, .28, .905), -.52, .026, .08, 60, .30, 1.1) + crack(p, (.86, .18, -.47), -.62, .022, .06, 70, .25, .9) \
        + crack(p, (.25, .93, .28), 1.93, .020, .05, 80, .2, .8) + crack(p, (-.5, .1, .86), 2.62, .018, .05, 90, .14, .5)


def field(p):
    d = np.minimum(form(p), base(p))
    d = np.where(d > .6, d, smin(form(p), base(p), .04))
    # A thousand years of rain: broad wear, small pits, flakes gone from the top.
    d = d + .030 * rough(p, .85, 11, 2) + .009 * rough(p, .16, 14, 2)
    d = d + .02 * smooth(.30, .55, noise(p, .42, 17)) * smooth(.5, 1.5, p[1])
    # The comb of the brow on the left broke off, a flake has left the muzzle.
    for c, r in (((-.86, 2.13, 1.72), .22), ((.62, 1.52, 3.02), .20)):
        d = smax(d, -(np.sqrt(sum((p[i] - c[i]) ** 2 for i in range(3))) - r + .10 * noise(p, .2, 23)), .02)
    return d + splits(p)


def colour(p, n):
    """Red: the polished eye. Green: how much of the old carving is left. Blue: cracks."""
    x, y, z = local(p, neck, bow)
    a = np.abs(x)
    e = [a - .60, y - .29, z - .72]
    o = np.array([.66, -.02, .75])
    out, side = sum(e[i] * o[i] for i in range(3)), e[0] * .75 - e[2] * .66
    ball = np.sqrt(side ** 2 + (e[1] + .02) ** 2 + (out - .015) ** 2)
    eye = smooth(.205, .185, ball) * smooth(.075, .055, e[1]) * smooth(.02, .06, out)
    pupil = eye * smooth(.045, .02, np.abs(side + .01)) * smooth(.12, .08, np.abs(e[1] + .03))
    return eye * (1 - .5 * pupil), np.clip(.5 + .5 * rough(p, .8, 11, 2), 0, 1), smooth(.015, .06, splits(p))


low, high = (-2.6, -.75, -3.4), (2.7, 3.2, 3.6)
levels = cast(field, low, high, .026, [24000, 9000, 2800, 700], reach=1.1, colour=colour, floor=-.42)
write('content/masters/models/beasts/bokrug.bin', levels)
look(levels, 'bokrug', 1, (0, 1.2, .2), [(0, .9, 9, 45), (-48, .8, 9, 45), (90, 1, 9.5, 45), (175, 3, 9.5, 45), (20, .7, 5, 60)])
