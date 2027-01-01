"""The hidden side of Ngranek as one signed distance field, in metres from the last ledge."""
import json
import numpy as np
from head import bell, cap, curve, egg, head, smax, smin

F = np.float32


def clamp(x):
    return np.clip(x, 0, 1)


def smooth(x):
    t = clamp(x)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def union(a, b, k):
    h = clamp(.5 + .5 * (b - a) / k)
    return b + (a - b) * h - k * h * (1 - h)


def cut(a, b, k):
    return -union(-a, b, k)


def noise(x, y, z, seed=0):
    """Value noise in -1..1."""
    i, j, k = np.floor(x), np.floor(y), np.floor(z)
    a, b, c = x - i, y - j, z - k
    u, v, w = a * a * (3 - 2 * a), b * b * (3 - 2 * b), c * c * (3 - 2 * c)
    i, j, k = i.astype(np.int32), j.astype(np.int32), k.astype(np.int32)

    def h(p, q, r):
        n = (p * np.int32(374761393) + q * np.int32(668265263) + r * np.int32(1440662683) + np.int32(seed * 9176 + 77))
        n = (n ^ ((n >> 13) & 0x7ffff)) * np.int32(1274126177)
        return ((n ^ ((n >> 16) & 0xffff)) & 0xffff).astype(F) / F(32767.5) - 1
    with np.errstate(over='ignore'):
        l = mix(mix(h(i, j, k), h(i + 1, j, k), u), mix(h(i, j + 1, k), h(i + 1, j + 1, k), u), v)
        r = mix(mix(h(i, j, k + 1), h(i + 1, j, k + 1), u), mix(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v)
    return mix(l, r, w)


def capsule(x, y, z, a, b, r0, r1):
    ax, ay, az = a
    ux, uy, uz = b[0] - ax, b[1] - ay, b[2] - az
    t = clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz))
    return np.sqrt((x - ax - t * ux) ** 2 + (y - ay - t * uy) ** 2 + (z - az - t * uz) ** 2) - mix(r0, r1, t)


def soften(plane, radius):
    for axis in (0, 1, 0, 1):
        pad = np.concatenate([np.repeat(plane.take([0], axis), radius + 1, axis), plane, np.repeat(plane.take([-1], axis), radius, axis)], axis)
        total, n = np.cumsum(pad, axis, dtype=np.float64), 2 * radius + 1
        span = total.shape[axis]
        plane = ((total.take(range(n, span), axis) - total.take(range(span - n), axis)) / n).astype(F)
    return plane


class Ground:
    def __init__(self, folder):
        self.info = g = json.load(open(folder + '/ground.json'))
        self.planes = [np.fromfile(f'{folder}/plane-{n}.f32', F).reshape(g['depth'], g['width']) for n in range(11)]
        h = self.planes[0]
        dz, dx = np.gradient(h, g['step'])
        self.slant = 1 / np.sqrt(1 + dx * dx + dz * dz)
        # The nearest stretch of the brink changes at a stroke in the hollow of the cirque. The rock does not.
        for n in (6, 7, 8, 9, 10):
            self.planes[n] = soften(self.planes[n], 9 if n < 9 else 3)

    def __call__(self, n, x, z):
        g, p = self.info, self.slant if n == 'slant' else self.planes[n]
        u = np.clip((x - g['x0']) / g['step'], 0, g['width'] - 1.001)
        v = np.clip((z - g['z0']) / g['step'], 0, g['depth'] - 1.001)
        i, j = u.astype(np.int32), v.astype(np.int32)
        a, b = u - i, v - j
        return ((p[j, i] * (1 - a) + p[j, i + 1] * a) * (1 - b) + (p[j + 1, i] * (1 - a) + p[j + 1, i + 1] * a) * b).astype(F)


# ---------------------------------------------------------------- the rock

def beds(b, seed, size):
    """Each bed stands out or falls back by its own amount, with a crisp lip."""
    n = np.floor(b / size)
    t = b / size - n
    i = n.astype(np.int64) + 5000
    rng = np.random.default_rng(seed)
    table = rng.random(12000).astype(F) * 2 - 1
    return mix(table[i], table[i + 1], smooth((t - .82) / .18)) * .8 + .5 * (.5 - t)


def hashed(i, j, seed):
    with np.errstate(over='ignore'):
        n = i * np.int32(374761393) + j * np.int32(668265263) + np.int32(seed * 7919 + 13)
        n = (n ^ ((n >> 13) & 0x7ffff)) * np.int32(1274126177)
        return ((n ^ ((n >> 16) & 0xffff)) & 0xffff).astype(F) / F(65536)


def prisms(x, z, size, seed):
    """The two nearest columns of cooled lava: centre and lot of each, and how far off the joint between them is."""
    i, j = np.floor(x / size).astype(np.int32), np.floor(z / size).astype(np.int32)
    near = [np.full_like(x, 1e9), np.full_like(x, 1e9)]
    found = [[np.zeros_like(x) for _ in range(3)] for _ in range(2)]
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            p, q = i + a, j + b
            cx, cz = (p + .14 + .72 * hashed(p, q, seed)) * size, (q + .14 + .72 * hashed(p, q, seed + 1)) * size
            d = (x - cx) ** 2 + (z - cz) ** 2
            here = (cx, cz, hashed(p, q, seed + 2))
            first, second = d < near[0], (d >= near[0]) & (d < near[1])
            for k in range(3):
                found[1][k] = np.where(first, found[0][k], np.where(second, here[k], found[1][k]))
                found[0][k] = np.where(first, here[k], found[0][k])
            near[1] = np.where(first, near[0], np.where(second, d, near[1]))
            near[0] = np.where(first, d, near[0])
    return found[0], found[1], np.sqrt(near[1]) - np.sqrt(near[0])


# Caverns that nobody reaches: across and height, half their width, their height. Behind the god seen in
# his elevation, in the eastern wall by z and level.
# Blocks along the joints: width, height, how far they stand out, seed.
HAND = (6.4, 7.5, 1.5, 90), (2.3, 2.9, .5, 100)
WAYSIDE = (13, 15, 2.2, 110), (5.2, 6, 1.1, 90)
GREAT = (27, 34, 4.2, 120), (10.5, 12, 1.9, 130)
CAVERNS = ((-212, 60, 15, 26), (-250, 205, 9, 18), (-178, -86, 17, 22), (-330, 118, 12, 23), (20, -170, 16, 15))
EASTERN = ((-96, 88, 5, 10), (-141, 30, 9, 19), (-196, 142, 8, 15), (-222, 42, 7, 12), (-262, 190, 10, 19), (-284, 76, 13, 26))


class Rock:
    def __init__(self, folder):
        self.ground = Ground(folder)
        self.face = self.ground.info['face']
        self.caves = self.ground.info['caves']

    def local(self, x, y, z):
        f = self.face
        dx, dz = x - f['x'], z - f['z']
        return dx * f['fz'] - dz * f['fx'], y - f['chin'], dx * f['fx'] + dz * f['fz']

    def bowed(self, u, v, f):
        """Into the frame of the head, which leans out of the crag and turns towards the one who comes."""
        a, b = np.radians(9.0), np.radians(9.0)
        u, v, f = u, v - 150, f + 29
        u, f = u * np.cos(a) - f * np.sin(a), u * np.sin(a) + f * np.cos(a)
        v, f = v * np.cos(b) + f * np.sin(b), -v * np.sin(b) + f * np.cos(b)
        return u, v + 150, f - 55

    def wall(self, x, y, z):
        """The cirque: distance to a brink in plan, leaning by the height over it. Exact however steep it stands."""
        G = self.ground
        t = y - G(6, x, z)
        lean = np.where(t < 0, -t / G(8, x, z), -t / G(7, x, z))
        s = (G(5, x, z) - lean) * .97
        # The slopes of the summit cut it off, scree and the valley fill its foot.
        s = smax(s, (y - G(10, x, z)) * .36, 30)
        return smin(s, (y - G(9, x, z)) * .8, 22)

    def crag(self, x, y, z):
        """The beetling mass out of which the head is cut: broad above the brow, hollow under the jaw."""
        u, v, f = self.local(x, y, z)
        half = curve(v, (-110, 26), (-50, 62), (20, 104), (90, 132), (200, 150), (320, 158), (400, 128), (450, 70))
        front = curve(v, (-110, -120), (-50, -98), (10, -84), (120, -76), (255, -66), (292, -20), (318, 26), (350, 22), (392, -30), (450, -110))
        front = front - 34 * (u / 158) ** 2
        s = smax(np.abs(u + 6) - half, f - front, 26)
        s = smax(s, -f - 230, 10)
        return smax(s, np.maximum(v - 432, -108 - v), 20) * .85

    def mass(self, x, y, z):
        return smin(self.wall(x, y, z), self.crag(x, y, z), 24)

    def columned(self, x, y, z, size, seed, tall, proud):
        """A mass broken into columns: whole ones stand, the others end at their own height."""
        w = .12 * size
        px = x + w * noise(x / size / 2, y / 90, z / size / 2, seed + 5) + .10 * y
        pz = z + w * noise(x / size / 2 + 9, y / 90, z / size / 2, seed + 6) + .05 * y
        a, b, gap = prisms(px, pz, size, seed)
        value = []
        for cx, cz, lot in (a, b):
            level = y / tall + lot * 7.3
            n = np.floor(level)
            t = level - n
            m = (lot * 997).astype(np.int32)
            stands = mix(hashed(n.astype(np.int32), m, seed + 9), hashed(n.astype(np.int32) + 1, m, seed + 9), smooth((t - .93) / .07))
            cy = y + (lot - .5) * size * 1.1
            # Read the mass at the heart of the column, so that its front is a plane.
            heart = self.mass(x + (cx - px) * .86, cy, z + (cz - pz) * .86)
            value.append(heart - proud * (stands * 2 - 1))
        edge = .5 * (1 - smooth(gap / (.20 * size)))
        return mix(value[0], value[1], edge) + .07 * size * np.exp(-(gap / (.055 * size)) ** 2)

    def broken(self, x, y, z, scales):
        """Rock at arm's length: blocks along the joints, some fallen out, small ones in the great."""
        out = np.zeros_like(x)
        for size, tall, proud, seed in scales:
            px, pz = x + .22 * y + .13 * size * noise(x / size, y / size, z / size, seed + 5), z - .12 * y
            a, b, gap = prisms(px, pz, size, seed)
            value = []
            for _, _, lot in (a, b):
                level = (y + .3 * px) / tall + lot * 5.7
                n = np.floor(level)
                m = (lot * 997).astype(np.int32)
                value.append(mix(hashed(n.astype(np.int32), m, seed + 9), hashed(n.astype(np.int32) + 1, m, seed + 9), smooth((level - n - .94) / .06)))
            out += proud * (2 * mix(value[0], value[1], .5 * (1 - smooth(gap / (.07 * size)))) - 1) - .22 * proud * np.exp(-(gap / (.05 * size)) ** 2)
        return out

    def cliff(self, x, y, z):
        whole = self.mass(x, y, z)
        if whole.min() > 48 or whole.max() < -48:
            return whole
        great = self.columned(x, y, z, 31, 40, 88, 8)
        small = self.columned(x, y, z, 11.5, 60, 37, 3.6)
        # Massive lava and columns take turns, as flows of different ages do.
        kind = smooth(.5 + 1.3 * noise(x / 120, y / 70 + 3, z / 120, 41))
        s = mix(.30 * whole + .70 * great, .14 * whole + .34 * great + .52 * small, kind)
        close = smooth((150 - np.sqrt(x * x + y * y + z * z)) / 80)
        if close.max() > 0:
            s = mix(s, .55 * s + .45 * self.columned(x, y, z, 4.6, 80, 16, 1.5), close)
        b = y + .13 * x - .09 * z + 8 * noise(x / 70, y / 70, z / 70, 1)
        s = s - 2.2 * beds(b, 5, 43) - (1.5 - kind) * beds(b, 6, 13)
        s = s - 4 * noise(x / 58, y / 88, z / 58, 42) - self.broken(x, y, z, GREAT)
        rift = np.abs(noise(x / 66 + 2, y / 520, z / 66, 44))
        s = s + 15 * np.exp(-(rift / .05) ** 2)
        for a, b, wide, high, east in [(*c, False) for c in CAVERNS] + [(*c, True) for c in EASTERN]:
            u, v = (z, y) if east else self.local(x, y, z)[:2]
            near = np.hypot(u - a, v - b).min() + (0 if east == (x.max() > -70) else 1e3)
            if near < 60 + high:
                hole = np.sqrt(((u - a) / wide) ** 2 + (np.where(v < b, (v - b) * 1.35, v - b) / high) ** 2) - 1
                s = cut(s, np.maximum(hole * wide + 3 * noise(x / 9, y / 12, z / 9, 45), -s - 42), 2)
        return s

    def notches(self, x, y, z, s):
        """Footholds for someone four times the height of a man, from the ledge along the wall."""
        out = np.full_like(x, 1e3)
        for k in range(15):
            t = k / 14
            a, b = mix(1.5, 31, t ** .8), mix(-19, -118, t)
            c = 5.2 + 62 * t + (2.2 if k % 2 else 0)
            q = np.maximum(np.maximum(np.abs(z - b) - 1.7, np.abs(x - a) - 14), np.maximum(c - y, y - c - 2.6))
            out = np.minimum(out, q)
        return np.maximum(out, -s - 2.1)

    def __call__(self, x, y, z, fine=True):
        return self.sample(x, y, z, fine)[0]

    def sample(self, x, y, z, fine=True):
        G = self.ground
        h, slant = G(0, x, z), G('slant', x, z)
        s = (y - h) * slant
        steep = smooth((.82 - slant) / .4)
        # The shelf is cut and filled with its own exact distance, not on the grid of the slope.
        way, half, height = G(2, x, z), G(3, x, z), G(4, x, z)
        ledge = np.sqrt((x + 5) ** 2 + (z + 1.5) ** 2)
        disc = ledge - 10.2 + 2.1 * noise(x / 7.3, 4, z / 7.3, 33)
        aside = way - half
        rise = y - height
        ragged = .5 * noise(x / 3.7, y / 5, z / 3.7, 30) + .3 * noise(x / 1.4, y / 2, z / 1.4, 32)
        solid = np.maximum(np.maximum(union(aside, disc, 2) - .30 * np.maximum(0, -rise) + ragged, rise), -34 - rise)
        # What was cleared for the way breaks along the joints, always backwards, so that nothing narrows it.
        clear = np.minimum(aside, disc)
        torn = np.zeros_like(s)
        if (clear.min() < 9) & (rise.max() > 0):
            torn = (2.2 - self.broken(x, y, z, HAND)) * smooth((rise - .1) / 1.1) * smooth((9 - clear) / 2)
        if (clear.min() < 14) & (rise.min() < -1):
            solid = np.maximum(solid - .7 * (2.2 + self.broken(x, y, z, HAND)) * smooth((-rise - .8) / 2.5) * smooth((14 - clear) / 3), rise)
        space = np.maximum(clear - .20 * np.maximum(0, rise) - .5 + ragged * .6 - torn, -rise)
        space = np.maximum(space, rise - 17 - 7 * noise(x / 21, 1, z / 21, 34))
        # Towards the mountain the shelf runs on until it meets the wall.
        solid = np.minimum(solid, np.maximum(np.maximum(rise, way - 15), np.maximum(-20 - rise, (height - 2.5 - h) * .5)))
        near = smooth((22 - way) / 14)
        # Beyond the ledge the wall is modelled in all three directions.
        cirque = smooth((-9 - z) / 16) * smooth((130 - x) / 60)
        polish = np.zeros_like(s)
        rough = steep * (1 - cirque)
        if cirque.max() > 0:
            s = mix(s, self.cliff(x, y, z), cirque) if cirque.min() < 1 else self.cliff(x, y, z)
            u, v, f = self.local(x, y, z)
            if ((np.abs(u) < 150) & (v > -80) & (v < 400) & (f > -150) & (f < 80)).any():
                p = self.bowed(u, v, f)
                god = np.where(p[2] < -150, 60, head(*p))
                # A crack runs from the temple through the near cheek to the jaw.
                a, b = p[0], p[1]
                path = 49 + .17 * (b - 120) + 5 * noise(b / 27, 1, 2, 50) + 2.6 * noise(b / 7.3, 4, 2, 51) + 1.1 * noise(b / 2.6, 4, 2, 58)
                god = god + 2.6 * np.exp(-((a - path) / (.42 + .5 * noise(b / 13, 2, 9, 52) ** 2)) ** 2) * smooth((178 - b) / 8) * smooth((b - 47) / 22) * (p[2] > -60)
                # Polish ends in the marks of the chisel, and the marks in broken stone.
                ragged_hem = 14 * noise(x / 26, y / 26, z / 26, 53) + 6 * noise(x / 8, y / 8, z / 8, 54)
                polish = smooth((291 + ragged_hem - b) / 9) * smooth((9 - np.maximum(0, -p[2] - 72 + ragged_hem * .6)) / 9) * smooth((b + 26) / 8)
                # A niche was hewn round the head, so that the ears stand free.
                hem = 262 + .3 * ragged_hem
                niche = np.maximum(np.maximum(((a / 126) ** 4 + (np.minimum(b - 120, 0) / 182) ** 4) ** .25 * 126 - 126, b - hem), -80 - p[2])
                niche = niche + 1.2 * beds(y + .13 * x - .09 * z, 6, 13) + 1.6 * noise(x / 12, y / 17, z / 12, 57)
                rock_here = s = smax(s, -niche, 5)
                chisel = .7 * np.abs(noise((a + .6 * b) / 3.4, (b - .6 * a) / 15, p[2] / 9, 55)) + 2.4 * noise(x / 11, y / 13, z / 11, 56) + 1.1 * self.broken(x, y, z, GREAT[1:])
                god = god + (1 - polish) * chisel
                s = smin(god, rock_here, 9)
                polish = polish * smooth((rock_here - god - 1) / 5)
        # Displacement of the slopes along the way.
        warp = noise(x / 61, y / 61, z / 61, 1)
        b = y + .13 * x - .09 * z + 7 * warp + 1.6 * noise(x / 13, y / 13, z / 13, 2)
        far = (1 - near) * smooth((np.sqrt((x + 2) ** 2 + (z + 20) ** 2) - 60) / 190)
        d = rough * far * (15 * noise(x / 97, y / 230, z / 97, 15) + 9 * noise(x / 47, y / 120, z / 47, 16) - 6 * np.exp(-(noise(x / 71 + 2, y / 400, z / 71, 17) / .09) ** 2))
        d += rough * far * 5.5 * beds(b + 9 * noise(x / 90, 1, z / 90, 18), 7, 58)
        d += rough * (4.6 * noise(x / 38, y / 52, z / 38, 3) + 2.3 * noise(x / 15, y / 21, z / 15, 4))
        d += rough * (3.6 * beds(b, 5, 23) + 1.5 * beds(b, 6, 7.3))
        # Joints: sheer cracks that offset the beds.
        c1 = np.abs(noise(x / 27 + 5, y / 420, z / 27, 8))
        c2 = np.abs(noise(x / 11, y / 160 + 3, z / 11 + 7, 9))
        raw = np.maximum(rough, cirque * (1 - polish))
        d -= 3.4 * rough * np.exp(-(c1 / .045) ** 2) + 1.3 * raw * np.exp(-(c2 / .06) ** 2)
        at_hand = smooth((78 - np.sqrt(x * x + .6 * y * y + z * z)) / 26)
        along = smooth((52 - way) / 16) * rough * (1 - at_hand)
        if along.max() > 0:
            d += along * self.broken(x, y, z, WAYSIDE)
        if at_hand.max() > 0:
            d += at_hand * raw * self.broken(x, y, z, HAND)
        if fine:
            d += (.9 * raw + .12 * (1 - polish)) * noise(x / 5.1, y / 6.3, z / 5.1, 10)
            d += (.45 * raw + .06 * (1 - polish)) * noise(x / 2.1, y / 2.4, z / 2.1, 11)
        d *= 1 - .3 * near * rough
        s = s - d
        # Nothing grows over the outer lip but a low rim of broken stone.
        open_side = smooth((height - 1.5 - h) / 3) * smooth((40 - np.minimum(way, ledge - 4)) / 6)
        s = mix(s, np.maximum(s, (rise + .8 + .25 * np.maximum(0, np.minimum(aside, disc))) * .8), open_side)
        s = np.maximum(union(s, solid - .16 * np.maximum(0, noise(x / 1.6, 2, z / 1.6, 31)) * smooth(np.minimum(aside, disc) + 1.2), 1.2), -space)
        for c in self.caves:
            (px, py, pz), (ix, _, iz), r, deep = c['at'], c['into'], c['radius'], c['deep']
            if x.min() > px + deep + 9 or x.max() < px - deep - 9 or z.min() > pz + deep + 9 or z.max() < pz - deep - 9:
                continue
            hole = capsule(x, (y - py) / 1.25 + py, z, (px + 3 * ix, py, pz + 3 * iz), (px + deep * ix, py - 1.5, pz + deep * iz), r * 1.18, r * .62)
            s = cut(s, hole + .8 * noise(x / 3.3, y / 3.3, z / 3.3, 13), 1.1)
        if x.min() < 16 and x.max() > -8 and z.min() < 0 and z.max() > -44 and y.max() > -60 and y.min() < 16:
            hole = capsule(x, y, z, (1.6, 6.1, -7), (3.8, 3.6, -14), 3.4, 3.5)
            hole = np.minimum(hole, capsule(x, y, z, (3.8, 3.6, -14), (4, -40, -27), 3.5, 5))
            s = cut(s, hole + .7 * noise(x / 3.1, y / 3.1, z / 3.1, 14), 1.2)
        if x.min() < 45 and x.max() > -10 and z.min() < -14 and z.max() > -124 and y.min() < 78 and y.max() > 0:
            s = cut(s, self.notches(x, y, z, s), .3)
        # The border dives under the terrain, whose cut lies some metres inside.
        rim = G(1, x, z)
        return s + 4.5 * smooth((13 - rim) / 13) - .5 * smooth((24 - rim) / 8), polish
