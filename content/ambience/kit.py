"""Bodies, throats, water and rooms from which every place is put together. Nothing here is a bare tone:
struck things ring in measured partials, breath passes through a mouth, and all of it stands in a room."""
import importlib
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

import numpy as np

from tools.music.score import Stem, read

rate = 48000
length = 24
size = rate * length
tau = 2 * np.pi

# ratio, gain, share of the longest decay. Church bell after Hibbert, free bar and plate after Fletcher and Rossing.
BODIES = {
    "bell": ((0.5, 0.32, 1), (1, 0.5, 0.6), (1.19, 0.85, 0.48), (1.5, 0.22, 0.3), (2, 1, 0.4), (2.51, 0.3, 0.2),
             (2.66, 0.24, 0.18), (3.01, 0.5, 0.22), (4.17, 0.36, 0.14), (5.43, 0.24, 0.09), (6.8, 0.14, 0.06), (8.22, 0.08, 0.04)),
    "chime": ((1, 1, 1), (2.76, 0.62, 0.42), (5.4, 0.34, 0.2), (8.93, 0.18, 0.1), (13.3, 0.08, 0.05)),
    "gong": ((1, 1, 1), (1.73, 0.7, 0.8), (2.33, 0.8, 0.7), (3.07, 0.5, 0.6), (3.91, 0.6, 0.5), (4.11, 0.5, 0.45),
             (5.2, 0.4, 0.4), (6.3, 0.42, 0.33), (6.71, 0.3, 0.3), (8.05, 0.26, 0.22), (9.6, 0.2, 0.16), (12.1, 0.14, 0.1)),
    "bowl": ((1, 1, 1), (2.78, 0.75, 0.6), (5.18, 0.4, 0.33), (8.16, 0.2, 0.18), (11.7, 0.1, 0.1)),
    "glass": ((1, 0.8, 1), (2.32, 1, 0.7), (4.25, 0.6, 0.42), (6.63, 0.36, 0.25), (9.38, 0.2, 0.14)),
    "stone": ((1, 1, 1), (1.83, 0.6, 0.8), (2.76, 0.8, 0.66), (3.62, 0.5, 0.55), (5.4, 0.5, 0.4), (7.1, 0.3, 0.3), (8.93, 0.26, 0.2)),
    "wood": ((1, 1, 1), (1.51, 0.5, 0.8), (2.57, 0.7, 0.55), (3.8, 0.4, 0.4), (4.95, 0.35, 0.3), (6.9, 0.2, 0.2)),
    "iron": ((1, 0.7, 1), (1.59, 0.6, 0.8), (2.31, 1, 0.7), (3.37, 0.7, 0.55), (4.62, 0.6, 0.45), (6.18, 0.5, 0.3), (8.8, 0.36, 0.2)),
    "skin": ((1, 1, 1), (1.59, 0.6, 0.6), (2.14, 0.42, 0.45), (2.3, 0.3, 0.4), (2.65, 0.22, 0.32), (2.92, 0.2, 0.28)),
}
# Formant centres and widths of an open throat, sung vowels and beasts.
MOUTHS = {
    "a": ((700, 110), (1120, 130), (2500, 220), (3400, 300)), "o": ((430, 90), (800, 110), (2500, 240), (3300, 300)),
    "u": ((320, 80), (700, 100), (2350, 240), (3200, 300)), "e": ((480, 90), (1750, 160), (2500, 220), (3400, 300)),
    "cat": ((900, 240), (1900, 360), (4100, 600)), "howl": ((520, 160), (980, 220), (2300, 420)),
    "ox": ((260, 80), (620, 130), (1500, 300)), "sheep": ((620, 160), (1500, 240), (2700, 400)),
    "ghoul": ((560, 200), (1320, 300), (2900, 500)), "gull": ((1500, 380), (2900, 520), (5200, 900)),
}
# Delay in ms and gain of the first reflections, length and darkness of what follows.
ROOMS = {
    "open": (((23, 0.12), (41, 0.08)), 0.5, 5200, 0.1), "wood": (((11, 0.2), (19, 0.17), (31, 0.15), (47, 0.1)), 0.7, 2600, 0.3),
    "street": (((7, 0.5), (13, 0.42), (22, 0.34), (37, 0.24), (52, 0.16)), 1.1, 3400, 0.36),
    "hall": (((17, 0.36), (29, 0.33), (43, 0.27), (61, 0.22), (83, 0.18)), 2.6, 3000, 0.62),
    "cave": (((31, 0.34), (57, 0.3), (88, 0.27), (131, 0.2), (190, 0.16)), 4.6, 1700, 0.95),
    "abyss": (((240, 0.22), (530, 0.18), (910, 0.13)), 7.5, 900, 1.05),
    "cliff": (((310, 0.34), (640, 0.16), (980, 0.08)), 2.2, 2200, 0.4),
    "snow": (((29, 0.05),), 0.35, 1500, 0.08), "deep": (((9, 0.4), (21, 0.4), (55, 0.3)), 3.4, 460, 0.9),
}


class Scene:
    """A loop of its own length, or with once=True a single event that begins at once."""

    def __init__(self, name, seconds=length, once=False):
        self.rng = np.random.default_rng(int.from_bytes(name.encode()))
        self.length, self.size, self.once = seconds, round(rate * seconds), once
        self.out = np.zeros(self.size)

    # Raw material.

    def noise(self, n, low, high, slope=2):
        f = np.fft.rfftfreq(n, 1 / rate) + 1e-3
        shape = 1 / np.sqrt((1 + (low / f) ** (2 * slope)) * (1 + (f / high) ** (2 * slope)))
        x = np.fft.irfft(np.fft.rfft(self.rng.standard_normal(n)) * shape, n)
        return x / x.std()

    def drift(self, speed, n=None):
        """A slow wandering between 0 and 1 that closes on itself."""
        return 0.5 + 0.5 * np.tanh(1.2 * self.noise(n or self.size, 0.01, speed))

    def add(self, at, signal, gain=1.0):
        start = round(at * rate) % self.size
        for i in range(0, len(signal), self.size):
            part = signal[i:i + self.size]
            head = min(self.size - start, len(part))
            self.out[start:start + head] += gain * part[:head]
            self.out[:len(part) - head] += gain * part[head:]

    def times(self, n, apart=0.5):
        """Irregular as living things are: never evenly spaced, never on top of each other."""
        if self.once:
            return 0.01 + np.cumsum([0, *self.rng.gamma(3, 0.07, max(1, round(n)) - 1)])
        gaps = self.rng.gamma(2.2, 1, round(n)) + apart
        return np.cumsum(gaps) / gaps.sum() * self.length + self.rng.uniform(0, self.length)

    def strike(self, body, hz, ring, hard=0.5):
        partials = BODIES[body]
        n = round(rate * min(self.length, ring * 1.1 + 0.05))
        t = np.arange(n) / rate
        x = np.zeros(n)
        place = self.rng.uniform(0.75, 1.25, len(partials))  # where it was hit
        for (ratio, gain, life), here in zip(partials, place):
            f = hz * ratio * self.rng.uniform(0.997, 1.003)
            if f > 15000:
                continue
            decay = np.exp(-6.9 * t / (ring * life))
            split = f * self.rng.uniform(0.0006, 0.0022)
            weight = gain * here / (1 + (ratio * (1 - hard) / 2.2) ** 2)
            x += weight * decay * (np.sin(tau * f * t) + 0.55 * np.sin(tau * (f + split) * t + here))
        k = min(n, round(rate * 0.03))
        x[:k] += self.noise(k, hz * 1.5, 2500 + 9000 * hard) * np.exp(-t[:k] * (180 + 300 * hard)) * 0.5 * np.sqrt(hard)
        rise = round(rate * (0.0004 + 0.003 * (1 - hard)))
        x[:rise] *= np.linspace(0, 1, rise)
        return x / 3

    def throat(self, pitch, mouth, breath=0.1, rough=0.02, open_=None, harmonics=38):
        """pitch in Hz per sample; mouth is one vowel or two to move between."""
        n = len(pitch)
        wobble = 1 + rough * self.noise(n, 2, 40, 1)
        phase = tau * np.cumsum(pitch * wobble) / rate
        first, last = mouth if isinstance(mouth, tuple) else (mouth, mouth)
        glide = np.linspace(0, 1, n) if open_ is None else open_
        x = np.zeros(n)
        air = np.zeros(n)
        hiss = self.noise(n, 250, 7000, 1)
        spectrum = np.fft.rfft(hiss)
        f = np.fft.rfftfreq(n, 1 / rate)
        for (a, wide), (b, wider) in zip(MOUTHS[first], MOUTHS[last]):
            centre, width = (a + b) / 2, (wide + wider) / 2
            air += np.fft.irfft(spectrum / (1 + ((f - centre) / width) ** 2), n)
        for k in range(1, harmonics + 1):
            fk = k * pitch
            if fk.min() > 9000:
                break
            gain = np.zeros(n)
            for i, ((a, wide), (b, wider)) in enumerate(zip(MOUTHS[first], MOUTHS[last])):
                centre, width = a + (b - a) * glide, wide + (wider - wide) * glide
                gain += 0.72 ** i / (1 + ((fk - centre) / width) ** 2)
            x += (gain + 0.03) * np.sin(k * phase + 0.3 * k) / k ** 0.75
        return x + breath * 2.2 * air

    def shape(self, n, attack, release):
        t = np.arange(n) / rate
        return np.minimum(1, t / attack) ** 1.3 * np.minimum(1, (n / rate - t) / release) ** 1.5

    def curve(self, seconds, *points):
        """Pitch through the given points, eased."""
        n = round(rate * seconds)
        x = np.linspace(0, len(points) - 1, n)
        i = np.minimum(len(points) - 2, x.astype(int))
        u = x - i
        u = u * u * (3 - 2 * u)
        p = np.log(np.array(points, float))
        return np.exp(p[i] * (1 - u) + p[i + 1] * u)

    def grains(self, count, low, high, life, level, envelope=None):
        """Thousands of tiny collisions. Their number follows the envelope, their sizes a power law."""
        weight = np.ones(480) if envelope is None else envelope[::self.size // 480][:480] + 1e-3
        starts = self.rng.choice(480, round(count), p=weight / weight.sum()) * (self.size // 480) + self.rng.integers(0, self.size // 480, round(count))
        for s in starts:
            seconds = life * self.rng.uniform(0.4, 2)
            n = round(rate * seconds * 5)
            t = np.arange(n) / rate
            f = np.exp(self.rng.uniform(np.log(low), np.log(high)))
            loud = level * min(6, self.rng.pareto(2.2) + 0.15)
            g = self.rng.standard_normal(n) * np.sin(tau * f * t) * np.exp(-t / seconds)
            g[:24] *= np.linspace(0, 1, 24)
            self.add(s / rate, g, loud)

    # Air, leaves, sand, fire.

    def air(self, level, low=90, high=700):
        gust = self.drift(0.25)
        x = level * 0.12 * self.noise(self.size, low, high) * (0.35 + gust)
        if self.once:
            edge = min(0.28, self.length * 0.22)
            x *= self.shape(self.size, edge, edge)
        self.out += x

    def leaves(self, level, hz=3800):
        gust = self.drift(0.35) ** 1.6
        self.grains(5200, hz * 0.45, hz * 2.1, 0.0035, 0.05 * level, gust)
        self.out += 0.03 * level * self.noise(self.size, hz * 0.4, hz * 1.7, 1) * gust

    def sand(self, level, hz=5200):
        gust = self.drift(0.2) ** 2
        self.out += 0.1 * level * self.noise(self.size, hz * 0.5, hz * 1.6) * gust * (0.8 + 0.2 * self.noise(self.size, 5, 40, 1))
        self.grains(1500, hz * 0.6, hz * 2, 0.0016, 0.05 * level, gust)

    def fire(self, level, hz=1800):
        flicker = self.drift(4)
        self.out += 0.04 * level * self.noise(self.size, 60, 300) * (0.3 + flicker) + 0.02 * level * self.noise(self.size, 500, 2600) * flicker
        self.grains(420, hz * 0.5, hz * 3, 0.0024, 0.3 * level, self.drift(1.2) ** 2)

    def pipe(self, level, *tones):
        """Wind across an opening: noise pressed through a narrow resonance, never a sine."""
        f = np.fft.rfftfreq(self.size, 1 / rate)
        for hz in tones:
            speech = np.clip(self.drift(0.22) * 1.7 - 0.45, 0, 1)
            source = np.fft.rfft(self.rng.standard_normal(self.size))
            tone = sum(np.fft.irfft(source * g / (1 + ((f - hz * k) / (hz * 0.021 * k ** 0.5)) ** 2), self.size)
                       for k, g in ((1, 1), (2, 0.4), (3, 0.3), (4.02, 0.12)))
            self.out += level * 0.075 / len(tones) ** 0.5 * tone / tone.std() * speech ** 1.5

    # Water.

    def bubbles(self, count, low, high, level, envelope=None):
        """Minnaert: small bubbles sing high, die sooner and rise in pitch as they reach the surface."""
        for s, gain in zip(self.rng.uniform(0, self.size, round(count)), self.rng.pareto(1.7, round(count)) + 0.05):
            if envelope is not None and self.rng.random() > envelope[int(s)]:
                continue
            f = np.exp(self.rng.uniform(np.log(low), np.log(high)))
            damp = 0.13 * f + 0.0072 * f ** 1.5 * 0.1
            t = np.arange(round(rate * min(0.25, 6 / damp))) / rate
            rise = self.rng.uniform(0, 0.12) * damp
            g = np.sin(tau * f * t * (1 + rise * t / 2)) * np.exp(-damp * t)
            self.add(s / rate, g, level * min(gain, 7))

    def brook(self, level, hz=900):
        self.bubbles(2600, hz * 0.45, hz * 3.6, 0.11 * level)
        self.out += 0.018 * level * self.noise(self.size, hz * 0.5, hz * 2.4, 1) * (0.7 + 0.3 * self.drift(1.5))
        self.out += 0.018 * level * self.noise(self.size, 120, 420)

    def lap(self, level, period=4.2, hz=420):
        """Small water against a wall: a slap, a gulp and the run back."""
        for at in self.times(self.length / period, 1.2):
            n = round(rate * 1.7)
            t = np.arange(n) / rate
            slap = self.noise(n, 160, hz * 3.4) * (1 - np.exp(-t * 30)) * np.exp(-t * self.rng.uniform(3, 6))
            self.add(at, slap, 0.16 * level * self.rng.uniform(0.4, 1))
            for _ in range(self.rng.integers(5, 14)):
                f = self.rng.uniform(0.6, 2.6) * hz
                u = np.arange(round(rate * 0.09)) / rate
                self.add(at + self.rng.gamma(2, 0.22), np.sin(tau * f * u * (1 + 2.5 * u)) * np.exp(-u * 55),
                         level * self.rng.uniform(0.03, 0.16))

    def swell(self, level, period=6.5, dark=900):
        """Open water breaking: weight first, then the hiss drawn back over the beach."""
        for at in self.times(self.length / period, 2):
            n = round(rate * 6.4)
            t = np.arange(n) / rate
            body = self.noise(n, 50, dark * 0.5) * np.exp(-((t - 1.3) / 0.7) ** 2)
            foam = self.noise(n, dark * 0.7, dark * 6, 1) * np.clip((t - 0.9) / 0.6, 0, 1) * np.exp(-np.clip(t - 1.2, 0, 9) * 0.95)
            self.add(at, 0.3 * body + 0.16 * foam, level * self.rng.uniform(0.5, 1))

    def fall(self, level, hz=700):
        beat = 0.85 + 0.15 * self.noise(self.size, 0.5, 9, 1)
        self.out += level * (0.07 * self.noise(self.size, 40, hz, 1) + 0.028 * self.noise(self.size, hz, hz * 7, 1)) * beat
        self.bubbles(1500, hz * 0.5, hz * 3, 0.07 * level)

    def drops(self, count, hz=900):
        """A drop is two sounds: the tick of the impact and the bubble it drags under."""
        for at in self.times(count):
            f = hz * self.rng.uniform(0.6, 1.7)
            t = np.arange(round(rate * 0.12)) / rate
            loud = self.rng.uniform(0.25, 0.8)
            self.add(at, self.rng.standard_normal(len(t)) * np.exp(-t * 900), 0.16 * loud)
            self.add(at + self.rng.uniform(0.008, 0.02), np.sin(tau * f * t * (1 + 1.6 * t)) * np.exp(-t * 48) * (1 - np.exp(-t * 900)), loud)

    def boil(self, level, hz=170):
        """Thick stuff: slow large bubbles that open and close."""
        for at in self.times(26 * level, 0.1):
            f = hz * self.rng.uniform(0.6, 1.9)
            t = np.arange(round(rate * 0.3)) / rate
            pop = np.sin(tau * f * t * (1 + 1.9 * t)) * np.exp(-t * 17) * (1 - np.exp(-t * 90))
            self.add(at, pop + 0.1 * self.noise(len(t), f, f * 5) * np.exp(-t * 34), self.rng.uniform(0.2, 0.7))

    # Struck things.

    def ring(self, body, count, hz, seconds, hard=0.5, spread=(1,)):
        for at in self.times(count):
            self.add(at, self.strike(body, hz * spread[self.rng.integers(len(spread))], seconds, hard), self.rng.uniform(0.35, 1))

    def bell(self, count, hz=220): self.ring("bell", count, hz, 9, 0.45)
    def gong(self, count, hz=110): self.ring("gong", count, hz, 11, 0.25)
    def bowl(self, count, hz=300): self.ring("bowl", count, hz, 8, 0.2, (1, 1.498))
    def anvil(self, count, hz=900): self.ring("iron", count, hz, 1.1, 0.95)
    def knock(self, count, hz=190): self.ring("wood", count, hz, 0.16, 0.55, (1, 1.12, 0.9))
    def stones(self, count, hz=700): self.ring("stone", count, hz, 0.14, 0.9, (1, 1.27, 0.8, 1.6))
    def door(self, count, hz=70):
        """A great leaf falling shut at the end of a street."""
        for at in self.times(count, 2):
            self.add(at, self.strike("skin", hz, 1.6, 0.1), 0.8)
            self.add(at + 0.01, self.strike("wood", hz * 2.7, 0.4, 0.3), 0.5)

    def chain(self, count, hz=640):
        for at in self.times(count, 1):
            for i in range(self.rng.integers(6, 16)):
                self.add(at + i * self.rng.uniform(0.06, 0.13), self.strike("iron", hz * self.rng.uniform(0.7, 1.5), 0.35, 0.8), 0.22 * self.rng.random())

    def drum(self, count, hz=62): self.ring("skin", count, hz, 0.9, 0.2)

    def chimes(self, count, hz=1100, steps=(1, 1.125, 1.333, 1.5, 1.688)):
        """Hung in the wind, so they come in flurries."""
        for at in self.times(count / 3, 1):
            for _ in range(self.rng.integers(2, 6)):
                at += self.rng.gamma(1.6, 0.13)
                self.add(at, self.strike("chime", hz * self.rng.choice(steps), 2.4, 0.7), self.rng.uniform(0.12, 0.5))

    def glass(self, count, hz=900):
        for at in self.times(count):
            self.add(at, self.strike("glass", hz * self.rng.choice((1, 1.2, 1.5, 1.78)), 1.6, 0.6), self.rng.uniform(0.1, 0.45))

    def clatter(self, count, body="wood", hz=900, pieces=9):
        """Bones, tiles, shells, scree: one thing strikes the next and the last one rolls."""
        for at in self.times(count, 1):
            for i in range(self.rng.integers(pieces // 2, pieces * 2)):
                at += self.rng.gamma(1.4, 0.045) * (1 + i * 0.05)
                self.add(at, self.strike(body, hz * self.rng.uniform(0.6, 1.9), 0.09, 0.8), self.rng.uniform(0.06, 0.4) * 0.94 ** i)

    def creak(self, count, hz=230, seconds=1.4):
        """Rope or timber that sticks and slips. The slips quicken until it lets go."""
        for at in self.times(count, 1.2):
            speed = self.curve(seconds * self.rng.uniform(0.6, 1.4), *self.rng.uniform(14, 46, 2), self.rng.uniform(50, 120), self.rng.uniform(16, 30))
            n = len(speed)
            turn = np.cumsum(speed * (1 + 0.16 * self.noise(n, 3, 60, 1))) / rate
            slips = np.flatnonzero(np.diff(np.floor(turn)) > 0)
            x = np.zeros(n + rate // 5)
            x[slips] = self.rng.uniform(0.4, 1, len(slips))
            body = sum(self.strike("wood", hz * r, 0.07, 0.6)[:3000] for r in (1, 2.3, 4.1))
            m = len(x) + len(body)
            x = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(body, m), m)
            x[:n] *= self.shape(n, 0.2, 0.3)
            x[n:] *= np.exp(-np.arange(m - n) / 900)
            self.add(at, x, 0.5 * self.rng.uniform(0.4, 1))

    def rumble(self, count, hz=46, seconds=4):
        for at in self.times(count, 2):
            n = round(rate * seconds)
            self.add(at, self.noise(n, hz * 0.6, hz * 2.4) * self.shape(n, seconds * 0.3, seconds * 0.6) * self.rng.uniform(0.05, 0.13))
            for _ in range(5):
                self.add(at + self.rng.uniform(0.2, 0.7) * seconds, self.strike("stone", hz * 6 * self.rng.uniform(0.7, 2), 0.2, 0.3), 0.1)

    def paper(self, count):
        """A leaf lifted, bent and laid down."""
        for at in self.times(count, 1):
            n = round(rate * self.rng.uniform(0.5, 0.9))
            u = np.linspace(0, 1, n)
            sweep = np.exp(-((u - 0.3) / 0.16) ** 2) + 0.8 * np.exp(-((u - 0.8) / 0.07) ** 2)
            crackle = np.abs(self.noise(n, 20, 160, 1)) ** 2
            self.add(at, self.noise(n, 900, 7000, 1) * sweep * (0.3 + 0.3 * crackle), 0.16 * self.rng.uniform(0.5, 1))

    def ticks(self, count, hz=2400):
        """Ice or salt giving way: a crack that runs, dispersing as it goes."""
        for at in self.times(count, 0.2):
            n = round(rate * 0.09)
            t = np.arange(n) / rate
            glide = hz * self.rng.uniform(0.5, 1.6) * (0.35 + 0.9 * np.exp(-t * 60))
            crack = np.sin(tau * np.cumsum(glide) / rate) * np.exp(-t * 75) + 0.5 * self.noise(n, hz * 0.6, hz * 4, 1) * np.exp(-t * 380)
            for step in range(self.rng.integers(1, 5)):
                self.add(at + step * self.rng.uniform(0.02, 0.11), crack, 0.3 * self.rng.uniform(0.2, 1) * 0.7 ** step)

    def shells(self, count): self.clatter(count, "glass", 1500, 12)

    def bones(self, count, hz=600):
        """Dry and hollow, and they take their time to settle."""
        self.clatter(count, "wood", hz * 1.6, 8)
        self.grains(60 * count, hz * 1.5, hz * 7, 0.003, 0.08, self.drift(0.6) ** 2)

    def gnaw(self, count):
        for at in self.times(count, 1):
            for i in range(self.rng.integers(3, 9)):
                n = round(rate * 0.13)
                scrape = self.noise(n, 700, 3400) * np.abs(self.noise(n, 60, 130)) * self.shape(n, 0.02, 0.05)
                bite = at + i * self.rng.uniform(0.2, 0.27)
                self.add(bite, scrape, 0.16)
                self.add(bite, self.strike("wood", 640, 0.05, 0.8), 0.07)

    def cicadas(self, level, hz=4600):
        for _ in range(3):
            buckle = np.maximum(0, np.sin(tau * np.cumsum(self.rng.uniform(95, 130) * (1 + 0.02 * self.noise(self.size, 0.3, 3, 1))) / rate)) ** 3
            self.out += 0.045 * level * self.noise(self.size, hz * 0.86, hz * 1.2, 4) * buckle * np.clip(self.drift(0.16) * 1.6 - 0.3, 0, 1)

    def wings(self, count, hz=700, beats=9):
        for at in self.times(count, 1):
            gap = self.rng.uniform(0.07, 0.11) * 700 / hz
            for i in range(self.rng.integers(beats // 2, beats * 2)):
                n = round(rate * gap * 1.4)
                t = np.linspace(0, 1, n)
                self.add(at + i * gap * (1 + 0.02 * i), self.noise(n, hz * 0.25, hz * 2.4, 1) * np.sin(np.pi * t) ** 2, 0.2 * 0.9 ** i)

    # Things that breathe.

    def call(self, count, seconds, mouth, points, breath, rough, attack=0.06, release=0.2, gain=0.3, flutter=0):
        for at in self.times(count, 1):
            scale = self.rng.uniform(0.9, 1.12)
            long = seconds * self.rng.uniform(0.75, 1.25)
            pitch = self.curve(long, *[p * scale * self.rng.uniform(0.96, 1.04) for p in points])
            x = self.throat(pitch, mouth, breath, rough) * self.shape(len(pitch), attack, release)
            if flutter:
                x *= 0.62 + 0.38 * np.sin(tau * flutter * np.arange(len(x)) / rate) * (1 + 0.2 * self.noise(len(x), 1, 8, 1))
            self.add(at, x, gain * self.rng.uniform(0.35, 1))

    def cats(self, count, hz=520):
        self.call(count, 0.75, ("cat", "u"), (hz * 0.8, hz * 1.25, hz * 1.1, hz * 0.7), 0.16, 0.012, 0.09, 0.28, 0.22)

    def sheep(self, count, hz=300):
        self.call(count, 0.85, "sheep", (hz, hz * 1.08, hz * 0.94), 0.22, 0.03, 0.04, 0.2, 0.26, 8.5)

    def oxen(self, count, hz=112):
        self.call(count, 1.7, ("u", "ox"), (hz * 0.8, hz * 1.2, hz * 1.15, hz * 0.75), 0.25, 0.03, 0.16, 0.5, 0.26)

    def howls(self, count, hz=390, seconds=3.4):
        self.call(count, seconds, ("howl", "u"), (hz * 0.62, hz, hz * 1.04, hz * 0.98, hz * 0.7), 0.2, 0.01, 0.35, 1.2, 0.3)

    def ghouls(self, count, hz=640):
        self.call(count, 0.24, ("ghoul", "e"), (hz * 0.8, hz * 1.4, hz * 0.9), 0.5, 0.06, 0.02, 0.09, 0.3)

    def gulls(self, count, hz=820):
        for at in self.times(count, 1):
            for i in range(self.rng.integers(1, 5)):
                pitch = self.curve(self.rng.uniform(0.22, 0.42), hz * 0.85, hz * 1.35, hz * 1.12, hz * 0.8)
                self.add(at + 0.42 * i, self.throat(pitch, "gull", 0.12, 0.05, harmonics=12) * self.shape(len(pitch), 0.03, 0.12), 0.16 * 0.85 ** i)

    def birds(self, count, hz=2600, notes=5):
        """Two membranes, so every note has a second voice a little off, and no phrase is a scale."""
        song = [(self.rng.uniform(0.05, 0.16), self.rng.uniform(0.75, 1.3), self.rng.uniform(0.7, 1.35)) for _ in range(round(notes))]
        for at in self.times(count, 1):
            tune = self.rng.uniform(0.94, 1.06)
            for seconds, a, b in song:
                pitch = self.curve(seconds, hz * tune * a, hz * tune * b, hz * tune * a * 0.96)
                n = len(pitch)
                phase = tau * np.cumsum(pitch * (1 + 0.004 * self.noise(n, 30, 160, 1))) / rate
                voice = np.sin(phase) + 0.32 * np.sin(2 * phase + 1) + 0.12 * np.sin(1.51 * phase) + 0.05 * self.noise(n, hz * 0.7, hz * 2)
                self.add(at, voice * self.shape(n, 0.012, 0.03), 0.1)
                at += seconds + self.rng.uniform(0.02, 0.07)

    def owls(self, count, hz=370):
        for at in self.times(count, 2):
            for wait, long in ((0, 0.24), (0.42, 0.16), (0.64, 0.62)):
                pitch = self.curve(long, hz * 0.94, hz, hz * 0.95)
                self.add(at + wait, self.throat(pitch, "u", 0.5, 0.01, harmonics=6) * self.shape(len(pitch), 0.05, 0.1), 0.2)

    def frogs(self, count, hz=900):
        for at in self.times(count, 0.2):
            f = hz * self.rng.uniform(0.7, 1.4)
            for i in range(self.rng.integers(5, 16)):
                self.add(at + i * 0.031, self.strike("wood", f, 0.028, 0.5), 0.22 * np.sin(np.pi * (i + 1) / 17))

    def crickets(self, level, hz=4300):
        for _ in range(4):
            f, at, step, gain = hz * self.rng.uniform(0.92, 1.08), self.rng.uniform(0, 1), self.rng.uniform(0.44, 0.7), self.rng.uniform(0.2, 1)
            t = np.arange(round(rate * 0.017)) / rate
            pulse = np.sin(np.pi * t / t[-1]) ** 2 * (np.sin(tau * f * t) + 0.3 * np.sin(tau * 2.01 * f * t) + 0.4 * self.noise(len(t), f * 0.8, f * 1.25))
            while at < self.length:
                for i in range(3):
                    self.add(at + i * 0.024, pulse, 0.045 * level * gain * (0.6 + 0.2 * i))
                at += step * self.rng.uniform(0.94, 1.07) + (self.rng.random() < 0.06) * 2

    def bees(self, level, hz=215):
        for _ in range(6):
            near = self.drift(0.3) ** 2.5
            pitch = hz * self.rng.uniform(0.85, 1.2) * (1 + 0.05 * (self.drift(0.5) - 0.5))
            phase = tau * np.cumsum(pitch * (1 + 0.012 * self.noise(self.size, 5, 50, 1))) / rate
            wing = sum(np.sin(k * phase + k) / k ** 0.8 for k in range(1, 16))
            self.out += 0.018 * level * near * (wing + 0.25 * self.noise(self.size, 900, 5000, 1))

    def purr(self, level, period=2.9):
        """Out and in, twenty-odd pulses a second, and the ribs of the cat around it."""
        t = np.arange(self.size) / rate
        half = round(self.length / period) * 2
        turn = (t / self.length * half) % 1
        out = np.floor(t / self.length * half) % 2
        beat = np.cumsum(23.5 + 2.4 * out) / rate
        pulse = np.maximum(0, np.sin(tau * beat)) ** 6 * np.sin(np.pi * turn) ** 0.6
        self.out += level * pulse * (0.26 * self.noise(self.size, 60, 280) + (0.05 + 0.03 * out) * self.noise(self.size, 400, 2200, 1))

    def snore(self, level, period=8, hz=58):
        """Something very large, asleep on the other side of a wall."""
        t = np.arange(self.size) / rate
        cycles = round(self.length / period)
        turn = (t / self.length * cycles) % 1
        inward = np.exp(-((turn - 0.22) / 0.13) ** 2)
        outward = np.exp(-((turn - 0.66) / 0.17) ** 2)
        flap = np.maximum(0, np.sin(tau * np.cumsum(hz * 0.35 * (1 + 0.1 * self.noise(self.size, 1, 9, 1))) / rate)) ** 3
        self.out += level * (inward * (0.2 * self.noise(self.size, hz, hz * 5) * (0.4 + flap) + 0.04 * self.noise(self.size, 400, 1700, 1))
                             + outward * (0.16 * self.noise(self.size, hz * 0.8, hz * 7, 1)))

    def crowd(self, level, hz=150, people=14):
        """Speech without words. Each speaker has a pitch, a pace and somebody to answer."""
        for _ in range(round(people)):
            base = hz * self.rng.choice((0.72, 0.85, 1, 1.12, 1.45, 1.6)) * self.rng.uniform(0.94, 1.06)
            at = self.rng.uniform(0, 5)
            far = self.rng.uniform(0.25, 1)
            while at < self.length:
                for _ in range(self.rng.integers(3, 11)):
                    long = self.rng.uniform(0.11, 0.26)
                    pitch = self.curve(long, *base * self.rng.uniform(0.85, 1.25, 3))
                    mouth = tuple(self.rng.choice(("a", "e", "o", "u"), 2))
                    self.add(at, self.throat(pitch, mouth, 0.16, 0.02, harmonics=20) * self.shape(len(pitch), 0.03, 0.05), 0.09 * level * far)
                    at += long + self.rng.uniform(0, 0.05)
                at += self.rng.gamma(2, 1.1)

    def chant(self, level, hz, *steps, vowel="o", men=5, slow=2.4):
        """The same few steps in unison, by men who do not start quite together."""
        for _ in range(men):
            at, own = self.rng.uniform(0, 0.12), hz * self.rng.uniform(0.993, 1.007)
            for step in steps:
                n = round(rate * slow * 1.04)
                pitch = np.full(n, own * 2 ** (step / 12)) * (1 + 0.006 * np.sin(tau * self.rng.uniform(4.4, 5.4) * np.arange(n) / rate))
                self.add(at, self.throat(pitch, vowel, 0.08, 0.006, harmonics=26) * self.shape(n, 0.22, 0.5), 0.1 * level)
                at += slow

    def play(self, program, text, tempo=60, level=1.0, bend=0):
        """A real instrument of FluidR3 for whatever is meant to be music."""
        font = importlib.import_module("tools.music.render")
        stem = Stem("", 0)
        voice = stem.voice(0, program, 110)
        if bend:
            voice.bend(-1, bend)
        plucked = program in range(0, 16) or program in range(24, 32) or program in (45, 46, 47, 104, 105, 106, 107, 108)
        line = " ".join(text.split())
        steady = type("Steady", (), {"gauss": lambda _, a, b: self.rng.normal(a, b), "uniform": lambda _, a, b: self.rng.uniform(a, b)})()
        (voice.pluck if plucked else voice.sing)(0, line, 74, steady, 1e6)
        with TemporaryDirectory(dir=font.SCRATCH) as folder:
            midi, raw = Path(folder, "a.mid"), Path(folder, "a.raw")
            midi.write_bytes(stem.midi(tempo, (4, 4)))
            subprocess.run([font.FS / "fluidsynth", "-niq", "-R", "0", "-C", "0", "-r", str(rate), "-T", "raw",
                            "-O", "float", "-F", raw, font.FONT, midi], check=True)
            x = np.fromfile(raw, "f").reshape(-1, 2).mean(axis=1)
        x = x[round(rate * 4 * 60 / tempo):]
        self.add(0, x / np.abs(x).max(), 0.32 * level)

    # Single things, for the calls of a scene.

    def hit(self, body, hz, ring, hard=0.5, gain=1.0):
        self.add(0.004, self.strike(body, hz * self.rng.uniform(0.998, 1.002), ring, hard), gain)

    def hum(self, body, hz, seconds):
        """Rubbed, not struck: the body fills slowly and is let go."""
        x = self.strike(body, hz, seconds * 1.4, 0.2)
        n = len(x)
        t = np.arange(n) / rate
        self.add(0, x * (1 - np.exp(-(t / (0.4 * seconds)) ** 2)) + 0.012 * self.noise(n, hz, hz * 6) * np.exp(-((t - 0.45 * seconds) / (0.3 * seconds)) ** 2))

    def beat(self, body, hz, step, pattern):
        """Clappers in a rhythm that need not fit anything else."""
        strokes = str(int(pattern))
        for i in range(int(self.length / step)):
            weight = int(strokes[i % len(strokes)])
            if weight:
                for late in (0, 0.021):
                    self.add(i * step + late + self.rng.uniform(0, 0.012), self.strike(body, hz * self.rng.uniform(0.95, 1.05), 0.07, 0.9), 0.05 * weight)

    def tread(self, hz=74):
        """Horn on stone: the weight, the edge, and the grit that rolls after."""
        self.add(0.003, self.strike("skin", hz * self.rng.uniform(0.9, 1.1), 0.16, 0.3), 0.8)
        self.add(0.003, self.strike("stone", 620 * self.rng.uniform(0.8, 1.25), 0.07, 0.9), 0.35)
        self.add(self.rng.uniform(0.028, 0.045), self.strike("stone", 940 * self.rng.uniform(0.8, 1.25), 0.05, 0.9), 0.2)
        n = round(rate * 0.16)
        self.add(0.02, self.noise(n, 900, 5200) * np.exp(-np.arange(n) / rate * 34), 0.07)

    def patter(self, hz=420):
        """Small bodies stirring through dry leaves, soft at both ends: sharp pats are heard as knocking."""
        at = 0.004
        for i in range(self.rng.integers(7, 11)):
            n = round(rate * 0.16)
            swell = np.sin(np.pi * np.linspace(0, 1, n)) ** 2
            self.add(at, self.noise(n, hz * 0.5, hz * 3, 1) * swell, 0.2 * 0.93 ** i)
            at += self.rng.uniform(0.05, 0.075) + 0.005 * i

    def shriek(self, hz=300, seconds=1.5):
        """Ground glass drawn over glass, in the throat of something larger than an elephant."""
        pitch = self.curve(seconds * self.rng.uniform(0.8, 1.2), *(hz * self.rng.uniform(0.8, 1.2, 4) * (0.7, 1.5, 1.25, 0.6)))
        n = len(pitch)
        slips = np.diff(np.floor(np.cumsum(pitch * 0.5 * (1 + 0.5 * self.noise(n, 20, 300, 1))) / rate), prepend=0) != 0
        glass = self.strike("glass", 2100 * self.rng.uniform(0.9, 1.1), 0.05, 0.9)
        m = n + len(glass)
        scrape = np.fft.irfft(np.fft.rfft(slips * self.rng.uniform(0.3, 1, n), m) * np.fft.rfft(glass, m), m)[:n]
        voice = self.throat(pitch, ("gull", "ghoul"), 0.4, 0.09)
        self.add(0, (0.5 * scrape / scrape.std() + voice / voice.std()) * self.shape(n, 0.08, 0.35), 0.12)

    def roar(self, hz=113, seconds=3):
        """A wet throat that closes on the end of the note, with a second voice that starts late."""
        for ratio, late, gain in ((1, 0, 1), (1.49, 0.15, 0.4)):
            pitch = self.curve(seconds, hz * ratio, hz * 2.1 * ratio, hz * 1.8 * ratio, hz * 1.35 * ratio, hz * ratio)
            pitch *= 1 + 0.03 * np.sin(tau * self.rng.uniform(5, 8) * np.arange(len(pitch)) / rate)
            x = self.throat(pitch, ("howl", "ox"), 0.35, 0.05) * self.shape(len(pitch), 0.35, 1.1)
            self.add(late, x * (0.7 + 0.3 * np.maximum(0, self.noise(len(x), 8, 34, 1))), 0.3 * gain)

    def laugh(self, hz=300, at=0.0):
        for i in range(self.rng.integers(4, 8)):
            pitch = self.curve(0.11, hz * 1.12 * 0.95 ** i, hz * 0.9 * 0.95 ** i)
            self.add(at, self.throat(pitch, ("a", "e"), 0.5, 0.02, harmonics=16) * self.shape(len(pitch), 0.02, 0.06), 0.1 * 0.9 ** i)
            at += self.rng.uniform(0.14, 0.19)

    def aria(self, *text, level=1.0, tempo=60, vowels="aou", breath=0.1, singers=1, at=0.0):
        """A line sung on open vowels: the pitch slides into each note and the vibrato arrives late."""
        line = [note for note in read(" ".join(map(str, text)), 1e6)]
        beat = 60 / tempo
        for _ in range(int(singers)):
            late, own = at + self.rng.uniform(0, 0.05), self.rng.uniform(0.996, 1.004)
            before = None
            for i, (t, long, keys) in enumerate(line):
                if not keys:
                    before = None
                    continue
                n = round(rate * (long * beat + 0.09))
                f = 440 * 2 ** ((keys[0] - 69) / 12) * own
                u = np.arange(n) / rate
                pitch = f * (1 + ((before or f * 0.965) / f - 1) * np.exp(-u * 26))
                pitch *= 1 + 0.0075 * np.minimum(1, np.maximum(0, u - 0.22) * 2.4) * np.sin(tau * self.rng.uniform(4.9, 5.6) * u)
                mouth = vowels[i % len(vowels)], vowels[(i + 1) % len(vowels)]
                self.add(late + t * beat, self.throat(pitch, mouth, breath, 0.006, harmonics=30) * self.shape(n, 0.09, 0.14), 0.11 * level)
                before = f

    # Where it all stands.

    def room(self, kind, far=0.0):
        early, seconds, dark, wet = ROOMS[kind]
        f = np.fft.rfftfreq(self.size, 1 / rate)
        impulse = np.zeros(self.size)
        impulse[0] = 1 - 0.7 * far
        for ms, gain in early:
            impulse[round(ms * rate / 1000 * self.rng.uniform(0.93, 1.07)) % self.size] += gain * (1 + far) * self.rng.choice((-1, 1))
        n = round(rate * seconds)
        t = np.arange(n) / rate
        tail = self.noise(n, 120, dark, 1) * np.exp(-6.9 * t / seconds) * (1 - np.exp(-t * 60))
        tail *= wet * (1 + far) / np.linalg.norm(tail)
        impulse[:min(n, self.size)] += tail[:self.size]
        spectrum = np.fft.rfft(self.out) * np.fft.rfft(impulse)
        air = 1 / np.sqrt(1 + (f / (14000 * (1 - far) + 700)) ** 4)
        if kind == "deep":
            air = air / (1 + (f / 620) ** 2)
        self.out = np.fft.irfft(spectrum * air, self.size)


def scene(name, line, seconds=length, take=None):
    """'cave .2 | drops 5 640; knock 3': the words are played in order and then placed in the room.
    A take is a single event; {a/b} gives the first take a, the second b, the third a again."""
    if take is not None:
        line = re.sub(r"\{([^}]*)\}", lambda m: m[1].split("/")[take % len(m[1].split("/"))], line)
        name += str(take)
    where, layers = line.split("|")
    result = Scene(name, seconds, take is not None)

    def value(word):
        try:
            return float(word)
        except ValueError:
            return word

    for layer in layers.split(";"):
        method, *words = layer.split()
        named = {key: value(v) for key, v in (w.split("=") for w in words if "=" in w)}
        words = [w for w in words if "=" not in w]
        if method == "play":
            result.play(int(words[0]), " ".join(words[1:]), **named)
        else:
            getattr(result, method)(*map(value, words), **named)
    kind, far = where.split()
    result.room(kind, float(far))
    return result.out
