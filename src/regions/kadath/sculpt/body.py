"""The tall slim body under the robes, in metres: feet on y 0, crown of the head at 2.6, face to +z."""
import numpy as np
import face
from field import bell, chain, egg, rod, smax, smin, smooth, turned

H = .325
CHIN = np.array([0, 2.272, .040])
# Joints of his right side have x below zero, as he looks towards +z.
SHOULDER, ELBOW, WRIST = np.array([.238, 2.095, -.030]), np.array([.312, 1.655, -.050]), np.array([.330, 1.300, .055])


def in_head(p):
    return [(p[i] - CHIN[i]) / H for i in range(3)]


def head(p):
    return face.head(in_head(p)) * H


def neck(p):
    d = rod(p, (0, 2.10, -.035), (0, 2.36, .006), .068, .060)
    q = [np.abs(p[0]), p[1], p[2]]
    d = smin(d, rod(q, (.016, 2.115, .052), (.070, 2.345, -.004), .010, .017), .030)
    return smin(d, egg(p, (0, 2.215, .052), (.014, .022, .014)), .03)


def torso(p):
    q = [np.sqrt(p[0] ** 2 + 1e-4), p[1], p[2]]
    d = egg(q, (0, 1.93, -.015), (.185, .235, .118))
    d = smin(d, egg(q, (.085, 1.985, .060), (.095, .070, .048), turned(0, 12, -10)), .06)
    d = smin(d, rod(q, (.04, 2.135, -.045), (.205, 2.105, -.035), .052, .046), .08)
    d = smin(d, rod(q, (.02, 2.105, .062), (.21, 2.118, .010), .013, .014), .035)
    d = smin(d, egg(q, (0, 1.66, -.005), (.142, .200, .092)), .12)
    d = smin(d, egg(q, (0, 1.40, -.005), (.172, .150, .118)), .10)
    d = smin(d, egg(q, (.085, 1.33, -.062), (.095, .105, .085)), .06)
    return d


def leg(p):
    q = [np.abs(p[0]), p[1], p[2]]
    d = rod(q, (.095, 1.30, 0), (.098, .74, .020), .098, .056)
    d = smin(d, rod(q, (.098, .74, .020), (.105, .13, -.030), .055, .033), .05)
    return smin(d, egg(q, (.100, .54, -.028), (.052, .15, .050)), .04)


def foot(p):
    q = [np.abs(p[0]), p[1], p[2]]
    a = np.radians(9)
    x, z = q[0] - .105, q[2] + .030
    q = [x * np.cos(a) - z * np.sin(a), q[1], x * np.sin(a) + z * np.cos(a)]
    d = rod(q, (0, .22, 0), (0, .115, .002), .034, .037)
    d = smin(d, egg(q, (0, .045, -.050), (.036, .046, .046)), .05)
    d = smin(d, chain(q, [(0, .100, .020, .040), (-.006, .062, .110, .031), (-.006, .040, .170, .024)], .03), .05)
    d = smin(d, rod(q, (.022, .024, -.03), (.036, .022, .15), .023, .019), .035)
    d = smin(d, egg(q, (-.030, .028, .175), (.026, .024, .034)), .03)
    d = smin(d, egg(q, (.0, .110, .0), (.048, .022, .020)), .025)
    toes = None
    for x0, l, r in ((-.036, .272, .0175), (-.010, .280, .0130), (.009, .268, .0122), (.026, .250, .0117), (.041, .230, .0112)):
        t = chain(q, [(x0 * .9, .040, .175, r * 1.05), (x0, .034, (l + .175) / 2 + .006, r), (x0 * 1.02, r * .95, l, r * .92)], .012)
        toes = t if toes is None else smin(toes, t, .0035)
    d = smin(d, toes, .014)
    return smax(d, -q[1], .006)


def arm(p):
    q = [np.abs(p[0]), p[1], p[2]]
    d = rod(q, SHOULDER, ELBOW, .056, .042)
    d = smin(d, egg(q, SHOULDER + [.012, -.045, 0], (.058, .095, .062)), .05)
    d = smin(d, rod(q, ELBOW, WRIST, .041, .027), .035)
    d = smin(d, egg(q, ELBOW * .72 + WRIST * .28 + [.004, 0, .004], (.044, .115, .046), turned(-16, 0, 3)), .03)
    return smax(d, -egg(q, (WRIST + ELBOW * .1) / 1.1 + [0, 0, .06], (.02, .06, .02)), .04)


# The hand hangs with the palm towards the thigh, the thumb in front.
_y = np.array([.030, -.985, .165])
_y /= np.linalg.norm(_y)
_z = np.array([-.93, 0, -.36])
_z -= _y * (_z @ _y)
_z /= np.linalg.norm(_z)
HAND = np.stack([-np.cross(_y, _z), _y, _z], 1)


def fingers():
    """Chains of joints in the hand: y towards the tips, z out of the palm, x towards the thumb."""
    out = []
    for i, (x, y, l, r, curl) in enumerate(((.0335, .132, .118, .0112, .10), (.0110, .138, .134, .0115, .16), (-.0115, .134, .124, .0110, .24), (-.0325, .122, .097, .0098, .32))):
        turn, at, pts = .06 + .04 * i, np.array([x, y, 0.]), [(x * .86, y - .055, -.002, r * 1.10)]
        pts.append((*at, r * 1.12))
        for share in (.46, .30, .24):
            at = at + l * share * np.array([x * .35, np.cos(turn), np.sin(turn)])
            pts.append((*at, r * (.98 if share > .4 else .90 if share > .25 else .70)))
            turn += curl * 1.25
        out.append(pts)
    out.append([(.020, .025, .006, .017), (.047, .068, .022, .0150), (.060, .108, .030, .0122), (.064, .141, .029, .0088)])
    return out


def hand(p):
    q = [np.abs(p[0]) - WRIST[0], p[1] - WRIST[1], p[2] - WRIST[2]]
    q = [sum(HAND[j, i] * q[j] for j in range(3)) for i in range(3)]
    from_wrist = rod(q, (0, -.05, 0), (0, .020, 0), .025, .027)
    d = egg(q, (0, .078, -.001), (.046, .076, .0175))
    d = smin(d, egg(q, (.028, .052, .012), (.022, .042, .017), turned(0, 0, -18)), .02)
    d = smin(d, egg(q, (-.030, .056, .008), (.016, .044, .014)), .02)
    d = smin(d, from_wrist, .035)
    own = None
    for i, pts in enumerate(fingers()):
        f = chain(q, pts, .008)
        # Knuckles.
        for x, y, z, r in pts[1:4]:
            f = smin(f, egg(q, (x, y, z - .0015), (r * .98, r * 1.1, r * 1.0)), .012)
        own = f if own is None else smin(own, f, .0025)
    return smin(d, own, .012)


def flesh(p):
    d = smin(smin(torso(p), neck(p), .06), head(p), .020)
    return smin(d, smin(arm(p), hand(p), .018), .05)


def dressed(p, thick=0.):
    """What cloth falls on."""
    return smin(smin(smin(torso(p), leg(p), .08), arm(p), .05), neck(p), .06) - thick


# The double crown, in units of the head.
def rim(z):
    return .715 - .26 * smooth(.20, -.36, z) - .05 * smooth(-.36, -.5, z)


def red(p):
    x, y, z = p
    k = np.clip((y - .5) / .75, 0, 1.2)
    zc = -.075 - .045 * k
    a, b = .345 + .062 * k ** 1.5, .432 + .075 * k ** 1.5
    r = np.sqrt((x / a) ** 2 + ((z - zc) / b) ** 2)
    body = (r - 1) * a
    top = 1.10 + .13 * smooth(.35, -.55, z)
    shell = np.maximum(body, -(body + .030))
    d = smax(smax(shell, y - top, .012), rim(z) - y, .010)
    # A fillet along the brow, and the rolled upper edge.
    d = smin(d, smax(np.abs(body + .004) - .020, np.abs(y - rim(z) - .034) - .032, .010), .006)
    d = smin(d, np.hypot(body + .012, y - top) - .0165, .012)
    # The tall plate behind.
    back = zc - b + .018 - .10 * np.clip(y - 1.1, 0, 2) ** 1.25
    w = .150 - .050 * smooth(1.1, 2.0, y)
    plate = smax(smax(np.abs(z - back - .25 * x * x) - .023, np.abs(x) - w, .02), np.maximum(y - 2.02 + 1.4 * x * x, .95 - y), .018)
    return smin(d, plate, .03)


def curl(p):
    pts = []
    for i in range(46):
        t = i / 45
        a = 5.6 * np.pi * max(0, t - .42) / .58 * .62
        r = .062 * (1 - .72 * max(0, t - .42) / .58)
        if t < .42:
            u = t / .42
            pts.append((0, 1.02 + .62 * u ** .9, -.26 + .60 * u + .11 * u * u, .0135))
        else:
            pts.append((0, 1.64 + .062 - r * np.cos(a), .45 + r * np.sin(a), .0135 - .003 * t))
    return chain(p, pts, .004)


def white(p):
    x, y, z = p
    v = np.clip(y, .8, 2.2)
    r = np.interp(v, *zip((.80, .318), (1.05, .312), (1.25, .286), (1.45, .238), (1.62, .185), (1.75, .142), (1.83, .122), (1.88, .121), (1.94, .133), (2.00, .135), (2.055, .118), (2.10, .080), (2.13, .02), (2.2, .001)))
    zc = -.105 - .115 * np.clip(y - .9, 0, 2)
    long = 1 + .22 * smooth(1.7, .9, y)
    rho = np.sqrt(x * x + ((z - zc) / long) ** 2)
    return np.maximum(rho - r, np.maximum(y - 2.13, .85 - y)) * .85


def uraeus(p):
    pts = [(0, .760, .355, .020), (0, .805, .392, .022), (0, .850, .398, .021), (0, .905, .392, .021), (0, .965, .412, .020), (0, 1.000, .440, .020)]
    d = chain(p, pts, .02)
    d = smin(d, egg(p, (0, .895, .408), (.047, .075, .014), turned(-6, 0, 0)), .016)
    d = smin(d, egg(p, (0, 1.012, .458), (.023, .017, .034), turned(12, 0, 0)), .014)
    # Coils on the fillet.
    for x in (-1, 1):
        d = smin(d, chain(p, [(0, .775, .362, .016), (.05 * x, .790, .352, .016), (.075 * x, .765, .342, .015), (.045 * x, .745, .353, .013)], .01), .01)
    return d


def breast(p):
    """A calm form under the broad collar, without the hollows of the throat."""
    q = [np.sqrt(p[0] ** 2 + .0009), p[1], p[2]]
    d = egg(q, (0, 1.93, -.012), (.196, .240, .134))
    d = smin(d, rod(q, (0, 2.115, -.030), (.225, 2.085, -.032), .066, .066), .12)
    return smin(d, rod(q, (0, 2.10, -.035), (0, 2.36, .006), .074, .066), .09)
