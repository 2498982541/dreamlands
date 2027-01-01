"""Type 0 MIDI. Times are in units of the lower number of the time signature."""
from math import pi, sin
import struct


def pitch(name):
    return 12 * int(name[-1]) + 12 + "C D EF G A B".index(name[0]) + name.count("#") - name.count("b")


def read(text, bar):
    """'D4:2 E4 r:1 | G3+B3:4': a length holds until the next one, | must fall on a bar line."""
    t, length = 0, 1
    for word in text.split():
        if word == "|":
            assert abs((t + 1e-6) % bar) < 1e-4, f"{t % bar} of {bar} beats before | in {text}"
            continue
        names, _, beats = word.partition(":")
        length = float(beats or length)
        yield t, length, [] if names == "r" else [pitch(n) for n in names.split("+")]
        t += length


def delta(n):
    data = [n & 127]
    while n > 127:
        n >>= 7
        data.append(128 | (n & 127))
    return bytes(reversed(data))


class Stem:
    def __init__(self, eq, wet):
        self.eq = eq
        self.wet = wet
        self.events = []
        self.notes = []

    def voice(self, channel, program, volume, pan=64):
        return Voice(self, channel, program, volume, pan)

    def timeline(self):
        """A key struck again ends its earlier note, else that note's release would silence the new one."""
        events = list(self.events)
        struck = sorted(self.notes)
        for note, following in zip(struck, [*struck[1:], None]):
            channel, key, start, end, velocity = note
            if following and following[:2] == (channel, key):
                end = min(end, following[2] - 0.02)
            if end <= start:
                continue
            events += [(start, (0x90 | channel, key, velocity)), (end, (0x80 | channel, key, 0))]
        return sorted(events, key=lambda e: e[0])

    def midi(self, tempo, meter):
        beats, unit = meter
        ticks = 960 * 4 // unit
        track = bytearray(b"\0\xff\x51\x03" + round(60_000_000 / tempo).to_bytes(3))
        track.extend([0, 255, 88, 4, beats, unit.bit_length() - 1, 36 if unit == 8 else 24, 8])
        last = 0
        for time, data in self.timeline():
            tick = round((time + beats) * ticks)  # lead-in for anticipations
            track.extend(delta(tick - last))
            track.extend(data)
            last = tick
        track.extend(b"\0\xff\x2f\0")
        return b"MThd" + struct.pack(">IHHH4sI", 6, 0, 1, 960, b"MTrk", len(track)) + track


class Voice:
    def __init__(self, stem, channel, program, volume, pan):
        self.events = stem.events
        self.notes = stem.notes
        self.channel = channel
        self.send(-1, 0xc0, program)
        self.send(-1, 0xb0, 7, volume)
        self.send(-1, 0xb0, 10, pan)

    def send(self, time, kind, *values):
        self.events.append((time, (kind | self.channel, *values)))

    def note(self, time, key, length, velocity):
        self.notes.append((self.channel, key, time, time + length, velocity))

    def expression(self, time, value):
        self.send(time, 0xb0, 11, round(value))

    def bend(self, time, cents):
        value = round(8192 + 8192 * cents / 200)
        self.send(time, 0xe0, value & 127, value >> 7)

    def sing(self, start, text, loud, rng, bar, up=0, legato=0.97, arch=16, loose=0.014):
        """One breath: it leans toward the middle, and every long note opens and closes."""
        line = list(read(text, bar))
        span = line[-1][0] + line[-1][1]
        for t, length, keys in line:
            if not keys:
                continue
            crest = 100 + arch * sin(pi * min(1, (t + length / 2) / span) ** 0.8)
            at = start + t + rng.gauss(0, loose)
            touch = loud + arch * (sin(pi * t / span) - 0.5) / 2 + 5 * (t % bar == 0) + rng.uniform(-3, 3)
            for key in keys:
                self.note(at, key + up, length * legato, round(touch))
            if length < bar / 4:
                self.expression(at, crest - 4)
                continue
            for i in range(13):
                u = i / 12
                self.expression(at + u * length * legato, crest * (0.8 + 0.2 * sin(pi * min(1, 0.12 + u) ** 0.7)))

    def pluck(self, start, text, loud, rng, bar, up=0, ring=0, loose=0.014, spread=0.03):
        """Struck and left to sound."""
        for t, length, keys in read(text, bar):
            for i, key in enumerate(keys):
                touch = loud + 6 * (t % bar == 0) - 2 * i + rng.uniform(-5, 5)
                self.note(start + t + i * spread + rng.gauss(0, loose), key + up, max(length, ring), round(touch))
