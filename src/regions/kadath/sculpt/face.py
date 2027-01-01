"""The young face of an antique Pharaoh. Chin at y 0, crown of the head at 1, face to +z, both halves alike.
The curves of eye, brow and mouth are painted by the game too, see paint.ts: change them in both places."""
import numpy as np
from field import bell, chain, egg, rod, smax, smin, smooth, turned


def arc(t):
    return np.maximum(np.sin(np.pi * t), 0)


INNER, OUTER = (.064, .478), (.238, .510)


def eye_line(x):
    t = np.clip((x - INNER[0]) / (OUTER[0] - INNER[0]), 0, 1)
    base = INNER[1] + (OUTER[1] - INNER[1]) * t
    # Languid: the upper lid is heavy and highest before the middle, the lower nearly straight.
    up = base + .0200 * arc(t ** .80) ** .85
    low = base - .0225 * arc(t ** 1.18) ** .90
    return t, up, low


def wrapped(x, z):
    """Across the face, going on round the temple. Eyes, lids and kohl lie on this chart."""
    return x + .85 * np.maximum(0, .272 - z)


def aperture(x, y):
    """Negative inside the opening of the lids."""
    t, up, low = eye_line(x)
    return np.maximum(np.maximum(y - up, low - y), np.maximum(INNER[0] - x, x - OUTER[0]))


BALL = (.142, .494, .245), (.099, .078, .084)
MOUTH = .200


def mouth(x):
    """Heights of the upper edge, the line between and the lower edge. The corners already smile."""
    s = np.clip(np.abs(x) / .122, 0, 1)
    line = MOUTH - .0065 * bell(s / .20) + .004 * bell((s - .38) / .22) + .0165 * s ** 3.2
    up = line + (.040 - .0085 * bell(s / .13)) * (1 - s ** 1.9) + .0
    low = line - .056 * (1 - s ** 2.2) ** .8
    return s, up, line, low


def head(p):
    x, y, z = np.sqrt(p[0] ** 2 + .00016), p[1], p[2]
    # Capricious humour: one corner of the mouth stands a trace higher.
    y = y - .010 * smooth(.02, .12, p[0]) * bell((y - .205) / .06) * smooth(.10, .20, z)
    q = [x, y, z]
    # Skull, long behind; brow, mask, jaw.
    d = egg(q, (0, .660, -.085), (.315, .335, .415))
    d = smin(d, egg(q, (0, .705, .095), (.262, .245, .245)), .12)
    d = smin(d, egg(q, (0, .400, .105), (.222, .335, .235)), .15)
    d = smin(d, rod(q, (.210, .285, -.03), (.048, .062, .262), .062, .056), .13)
    d = smin(d, rod(q, (.255, .43, -.03), (.215, .26, -.03), .062, .064), .11)
    # High cheekbones, and the plane below them.
    d = smin(d, egg(q, (.183, .392, .196), (.092, .066, .092), turned(0, 28, 14)), .13)
    d = smin(d, egg(q, (.118, .275, .226), (.085, .125, .072)), .11)
    d = smin(d, egg(q, (0, .200, .252), (.108, .105, .100)), .10)
    d = smin(d, egg(q, (0, .050, .272), (.060, .054, .060)), .07)
    d = smax(d, -egg(q, (.250, .225, .325), (.050, .110, .055)), .13)
    d = smax(d, -egg(q, (.345, .560, .215), (.055, .120, .120)), .09)
    # Orbit, then the long arch of the brow without any scowl.
    d = smax(d, -egg(q, (.146, .515, .392), (.100, .050, .078)), .075)
    d = smin(d, chain(q, [(.045, .588, .300, .028), (.125, .612, .290, .028), (.225, .588, .222, .030)], .03), .055)
    # Nose: straight, slender, a little rounded at the tip.
    d = smin(d, chain(q, [(0, .585, .322, .026), (0, .470, .372, .0215), (0, .365, .408, .025)], .03), .050)
    d = smin(d, egg(q, (0, .405, .300), (.052, .110, .078)), .05)
    d = smin(d, egg(q, (0, .347, .412), (.0325, .030, .036)), .024)
    d = smin(d, egg(q, (.040, .330, .370), (.0225, .0265, .042), turned(0, 20, 0)), .034)
    d = smin(d, rod(q, (0, .318, .402), (0, .304, .350), .013, .014), .020)
    d = smax(d, -egg(q, (.0245, .302, .383), (.0115, .013, .024), turned(0, 14, 0)), .010)
    # Philtrum.
    d = d + .0055 * bell(x / .013) * smooth(.232, .255, y) * smooth(.312, .285, y) * (z > .2)
    # Lips.
    s, up, line, low = mouth(x)
    front = smooth(.22, .29, z)
    over = np.clip((y - line) / np.maximum(up - line, 1e-3), 0, 1)
    under = np.clip((line - y) / np.maximum(line - low, 1e-3), 0, 1)
    side = np.maximum(0, 1 - s ** 2.4)
    d = d - front * (y >= line) * .0215 * arc(over ** .72) * side ** .7
    d = d - front * (y < line) * .0290 * arc(under ** .74) * side ** .8 * (1 - .10 * bell(x / .014))
    d = d + front * .0075 * bell((y - line) / .0085) * smooth(1.0, .82, s)
    d = d + front * .0050 * bell(np.hypot(x - .1265, (y - MOUTH - .018)) / .020)
    d = d + front * .0085 * bell(x / .075) * bell((y - .128) / .017)
    # Lids: a shell round the ball, open along the almond, with one long fold.
    ball = egg(q, *BALL)
    d = smin(d, ball - .0125, .021)
    e = wrapped(x, z)
    t, eu, el = eye_line(e)
    inside = smooth(-.02, .10, t) * smooth(.262, .236, e) * (z > .12)
    d = d + inside * .0068 * bell((y - eu - .0225 - .006 * t) / .0062)
    d = d - inside * .0035 * bell((y - eu - .0045) / .0060)
    d = d + inside * .0030 * bell((y - el + .024) / .010)
    hole = np.where(z > .12, aperture(e, y), .2)
    d = smax(d, -hole, .0050)
    # Ears stand free under the crown.
    ear = egg(q, (.318, .430, -.045), (.020, .098, .056), turned(14, 26, -4))
    ear = smin(ear, egg(q, (.304, .342, -.018), (.016, .030, .022)), .025)
    ear = smax(ear, -egg(q, (.340, .446, -.030), (.015, .066, .031), turned(14, 26, -4)), .016)
    ear = smin(ear, chain(q, [(.330, .385, -.022, .008), (.336, .435, -.050, .0085), (.334, .478, -.052, .007)], .01), .012)
    ear = smin(ear, egg(q, (.312, .412, .000), (.011, .018, .009)), .010)
    d = smin(d, ear, .014)
    return d


def eyeball(p):
    q = [np.abs(p[0]), p[1], p[2]]
    return smax(egg(q, *BALL), aperture(wrapped(q[0], q[2]), q[1]) - .012, .004)
