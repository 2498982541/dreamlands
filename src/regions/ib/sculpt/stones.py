"""The stones of Ib. A drowned face on the tallest, which one sees only when the light is low."""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../sarnath/sculpt'))
from cast import bell, box, cast, crack, egg, local, look, noise, rough, smax, smin, smooth, turned, write  # noqa: E402


def weather(p, d, seed):
    """Water has taken the soft beds and left the hard ones, rain has run in gutters from the crown."""
    x, y, z = p
    lie = y * 1.9 + .25 * x - .15 * z + .55 * noise(p, 2.6, seed)
    bed = noise([lie * 1.0, lie * 0, lie * 0 + 3.3], .8, seed + 1)
    d = d + .045 * bed + .10 * rough(p, 1.5, seed + 2, 3) + .020 * rough(p, .22, seed + 6, 2)
    gutter = np.abs(noise([x, y * .12, z], .55, seed + 9))
    d = d + .10 * bell(gutter / .10) * smooth(.8, 5, y) * smooth(-.3, .3, noise(p, 2., seed + 10))
    # Cups where the flint fell out.
    pit = noise(p, .34, seed + 12)
    return d + .06 * smooth(.62, .85, pit)


def tall(p):
    x, y, z = p
    t = np.clip(y / 8.4, -.3, 1.1)
    # Broad in the shoulder, narrow at the foot, the crown broken off aslant.
    sway = .22 * np.sin(y * .42 + .6)
    wide = 1.86 + .30 * bell((t - .66) / .30) + .34 * smooth(.2, -.05, t)
    deep = 1.02 - .20 * smooth(.6, 1.05, t)
    u, w = (x - sway) / wide, (z - .1 * t) / deep
    r = (np.abs(u + .16 * w) ** 7 + np.abs(w - .10 * u) ** 5) ** (1 / 6.)
    d = (r - 1) * .92
    d = smax(d, y - 7.9 + .36 * x + .35 * z + .55 * noise(p, 1.3, 7), .04)
    d = smax(d, y - 9.3 - 1.15 * x + .35 * noise(p, .8, 8), .04)
    d = smax(d, -(y + 1.8), .1)
    d = weather(p, d, 20)
    # The face. What stands proud was rubbed by the lake, what lies deep was filled by it.
    lost = smooth(-.10, .55, .55 * noise(p, 1.5, 33) + .55 * (x - .55) + .12)
    left = .44 * (1 - .62 * lost) * smooth(.15, .7, z)
    fx, fy = x - .08, y - 5.45
    a = np.abs(fx)
    ball = 1 - np.sqrt(((a - .74) / .50) ** 2 + ((fy - .10 * np.sign(fx)) / .42) ** 2)
    eye = np.sqrt(np.maximum(ball, 0)) * .26
    ring = np.sqrt(((a - .74) / .74) ** 2 + (fy / .64) ** 2)
    rim = -.085 * bell((ring - .80) / .09) + .035 * bell((ring - 1.05) / .08)
    slit = .05 * bell((fy - .05) / .035) * smooth(.36, .25, np.abs(a - .74))
    # Lips that push forward as if they were about to say it.
    my = fy + 1.32 + .10 * fx ** 2 - .05 * np.cos(fx * 5)
    lips = .20 * bell((my - .17) / .15) * smooth(1.06, .62, a) + .23 * bell((my + .18) / .17) * smooth(.94, .5, a) - .15 * bell(my / .055) * smooth(1.08, .9, a)
    nose = -.06 * bell((a - .13) / .055) * bell((fy + .56) / .09)
    # Curious ears: three folds that run down the side of the head.
    ear = 0
    for k in range(3):
        ear = ear + .06 * bell((a - 1.30 - .17 * k - .16 * np.sin(fy * 1.6 + .4 * k)) / .06) * smooth(1.2, .7, np.abs(fy + .15))
    flab = .05 * np.sin(fy * 9 + 5 * a * a) * smooth(-1.6, -1.9, fy) * smooth(-3.1, -2.5, fy) * smooth(1.2, .8, a)
    d = d - left * (eye + rim - .5 * slit + lips + nose + ear + flab)
    return d + crack(p, (.42, .88, .2), 3.1, .035, .11, 50, .30, 1.6) + crack(p, (.93, -.25, .25), .62 - 1.75, .030, .10, 55, .3, 1.4)


def stump(p):
    """What is left of another: snapped at the height of a man, a corner of a mouth still on it."""
    x, y, z = p
    r = (np.abs((x - .05 * y + .2 * z) / 1.95) ** 7 + np.abs((z - .12 * x) / 1.05) ** 5) ** (1 / 6.)
    d = (r - 1) * .9
    d = smax(d, y - 2.3 + .30 * x - .35 * z + .8 * noise(p, .9, 61), .03)
    d = smax(d, y - 3.1 - 1.1 * x + .5 * noise(p, .7, 62), .03)
    d = smax(d, -(y + 1.8), .1)
    d = weather(p, d, 63)
    my = y - 2.05 + .12 * x * x
    d = d - smooth(.2, .7, z) * smooth(.6, -.2, x) * smooth(-1.25, -.9, x) * .45 * (.13 * bell((my - .15) / .13) + .16 * bell((my + .16) / .15) - .12 * bell(my / .05))
    return d + crack(p, (.75, .6, .1), 1.5, .04, .14, 70, .3, 1.2)


def lying(p):
    """Thrown down and broken across. The mud has half of it."""
    a, b = local(p, (-1.55, .18, 0), turned(x=9, y=5, z=7)), local(p, (2.05, .05, .35), turned(x=-14, y=-13, z=-9))
    d = np.minimum(box(a, (1.95, .72, 1.18), .22), box(b, (1.55, .66, 1.10), .2))
    d = smax(d, -(np.abs(p[0] - .32 - .25 * p[2] + .25 * noise(p, .8, 81)) - .13), .04)
    d = weather([p[0], p[1] + 1.5, p[2]], d, 82)
    # One eye still looks up out of it.
    q = [a[0] + .55, a[2] - .08]
    r = np.sqrt((q[0] / .46) ** 2 + (q[1] / .40) ** 2)
    up = smooth(.2, .6, a[1])
    d = d - up * (.20 * np.sqrt(np.maximum(1 - r, 0)) - .08 * bell((r - 1.25) / .13))
    return d + crack(p, (.9, .1, -.4), -2.1, .035, .12, 90, .3, 1.)


for name, field, low, high, step, counts, views in (
        ('tall', tall, (-3.1, -1.4, -2), (3.1, 9.4, 2.2), .05, [22000, 7000, 2000, 300], [(0, .3, 24, 45), (35, .3, 24, 45), (12, 1.8, 7, 45), (180, .5, 24, 45)]),
        ('stump', stump, (-2.8, -1.4, -1.9), (2.8, 5.2, 2.0), .05, [9000, 3000, 900, 200], [(15, 1, 14, 45)]),
        ('lying', lying, (-4.3, -1.5, -2.2), (4.4, 1.9, 2.4), .05, [9000, 3000, 900, 200], [(20, 3, 10, 45)])):
    def splits(p, n):
        return 0 * n[:, 0], np.clip(.5 + .5 * rough(p, 1.6, 95, 2), 0, 1), 0 * n[:, 0]
    levels = cast(field, low, high, step, counts, reach=1.6, colour=splits, floor=-1.0)
    write(f'content/masters/models/beasts/ib-{name}.bin', levels)
    look(levels, 'ib-' + name, 1, (0, (high[1] - 1) * .5, 0), views)
