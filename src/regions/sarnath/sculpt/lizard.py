"""The water-lizard beside the idol, made eight times its size: a newt the length of an arm, just out of the lake."""
import os
import sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import bell, cast, chain, egg, look, noise, rod, rough, smax, smin, smooth, turned, write  # noqa: E402

# x across, z forward. The body lies low in a slack S, the tail is a blade.
spine = [(-.10, .42, 1.55, .36), (.02, .44, .95, .33), (.10, .50, .35, .44), (.08, .50, -.35, .47), (-.04, .44, -1.0, .36), (-.06, .37, -1.5, .23)]
tail = [(-.06, .37, -1.4, .24), (.06, .32, -2.1, .19), (.34, .28, -2.8, .14), (.56, .24, -3.5, .09), (.52, .21, -4.2, .035)]


def leg(p, root, knee, foot, turn, toes, r):
    d = chain(p, [(*root, r * 1.25), (*knee, r), (*foot, r * .62)], .08)
    for k in range(toes):
        a = np.radians(turn + (k - (toes - 1) / 2) * 27)
        l = .30 - .05 * abs(k - (toes - 1) / 2 - .4)
        tip = (foot[0] + np.sin(a) * l, .035, foot[2] + np.cos(a) * l)
        d = smin(d, rod(p, (foot[0], foot[1] - .02, foot[2]), tip, .05, .028), .04)
    return d


def field(p):
    x, y, z = p
    d = chain([x, y * 1.06, z], spine, .18)
    # A blade of a tail with a fin above and below.
    t = np.clip((-z - 1.4) / 2.8, 0, 1)
    bow = np.interp(-z, [1.4, 2.1, 2.8, 3.5, 4.2], [-.06, .06, .34, .56, .52]).astype(F_)
    d = smin(d, chain(p, tail, .1), .1)
    fin = np.maximum(np.maximum(np.abs(x - bow) - .035, np.abs(y - .30 + .06 * t) - (.30 * np.sin(np.pi * np.clip(t * .93 + .07, 0, 1)) ** .7)), np.abs(z + 2.85) - 1.42)
    d = smin(d, fin, .09)
    # A low comb from the nape to the tail, ragged at the edge.
    back = np.interp(z, [-1.5, -1, -.35, .35, .95, 1.2], [-.06, -.04, .08, .10, .02, 0]).astype(F_)
    comb = np.maximum(np.maximum(np.abs(x - back) - .03, y - 1.03 - .055 * np.sin(z * 15) + .28 * (z + .2) ** 2 * .5), np.abs(z + .3) - 1.3)
    d = smin(d, comb, .10)
    # Flat head, wide behind the eyes, blunt nose, throat that hangs.
    h = turned(y=-10, x=4)
    q = [sum(h[j][i] * (p[j] - (-.12, .50, 1.75)[j]) for j in range(3)) for i in range(3)]
    a, u, v = np.abs(q[0]), q[1], q[2]
    m = [a, u, v]
    s = smin(egg(m, (0, 0, .02), (.44, .27, .46)), egg(m, (0, -.03, .42), (.31, .19, .36)), .15)
    s = smin(s, egg(m, (0, -.14, .20), (.34, .16, .46)), .1)
    s = smin(s, egg(m, (.25, .17, .28), (.12, .11, .14)), .07)
    s = s + .03 * bell((u + .065 - .03 * np.cos(v * 6)) / .014) * smooth(-.05, .1, v)
    s = np.minimum(s, np.sqrt((a - .285) ** 2 + (u - .185) ** 2 + (v - .315) ** 2) - .085)
    s = smax(s, -(np.sqrt((a - .10) ** 2 + (u - .06) ** 2 + (v - .77) ** 2) - .025), .01)
    d = smin(d, s, .14)
    for side in (-1, 1):
        w = [x * side, y, z]
        f = .32 * side
        d = smin(d, leg(w, (.26, .44, .95), (.70, .42, .70 + f), (.86, .09, 1.02 + f), 28, 4, .10), .09)
        d = smin(d, leg(w, (.24, .42, -.95), (.74, .44, -.80 - f), (.84, .09, -1.22 - f), 62, 5, .115), .1)
    # Skin of fine warts, folds in the flank.
    d = d - .012 * smooth(.2, .7, noise(p, .085, 4)) * smooth(.3, .6, y) - .010 * np.sin(z * 26 + 3 * y) * bell((y - .42) / .16) * smooth(.9, .6, np.abs(z))
    return smax(d, -(y - .012), .02)


F_ = np.float32


def colour(p, n):
    x, y, z = p
    h = turned(y=-10, x=4)
    q = [sum(h[j][i] * (p[j] - (-.12, .50, 1.75)[j]) for j in range(3)) for i in range(3)]
    ball = np.sqrt((np.abs(q[0]) - .285) ** 2 + (q[1] - .185) ** 2 + (q[2] - .315) ** 2)
    eye = smooth(.097, .089, ball) * smooth(.13, .16, q[1] + .3 * (np.abs(q[0]) - .28))
    belly = smooth(.34, .20, y + .25 * n[:, 1])
    spots = smooth(.28, .40, noise(p, .21, 8) + .4 * noise(p, .09, 9)) * (1 - belly)
    return eye, belly, spots


levels = cast(field, (-1.6, -.1, -4.7), (1.6, 1.3, 2.9), .024, [14000, 5000, 1500, 500], reach=.5, colour=colour)
write('content/masters/models/beasts/lizard.bin', levels)
look(levels, 'lizard', 1, (0, .4, -.6), [(20, 3, 8, 45), (90, 2, 8, 45), (20, 2.2, 5, 60), (180, 4, 9, 50)])
