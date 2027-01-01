"""The feast and its reflection. A sarabande, three quarters to a bar."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 62, (3, 4), 48
lufs, room, pickup_frames = -24, 5.2, 0
modes = [(0, "A B C D E F G"), (24, "Bb C D F G A"), (28, "A B C D E F G")]
intended = []
chart = """
Am  Am  Em  G   C   Am  Dm  Am
C   C   Dm  G   C   Em  F   F
Am  Am  Em  G   C   Am  Dm  F
Bb  Bb  Gm  Gm
E5  -
Am  Am  C   G   C   Am  G   C
Am  Am  C   G   C   Am  G   A5
A5  A5"""

# Every step of the dance has its opposite across C, so the city can dance with its own image.
DANCE = """A4:1 C5:1.5 B4:.5 | E5:2 D5:1 | C5:1 B4:1.5 A4:.5 | B4:3 |
           C5:1 E5:1.5 D5:.5 | A5:2 E5:1 | D5:1 C5:1.5 B4:.5 | A4:3"""
IMAGE = """E4:1 C4:1.5 D4:.5 | A3:2 B3:1 | C4:1 D4:1.5 E4:.5 | D4:3 |
           C4:1 A3:1.5 B3:.5 | E3:2 A3:1 | B3:1 C4:1.5 D4:.5 | E4:3"""
FEAST = """E5:1 G5:1.5 F5:.5 | E5:2 C5:1 | D5:1 F5:1.5 E5:.5 | D5:3 |
           C5:1 E5:1.5 D5:.5 | B4:2 G4:1 | A4:1 C5:1.5 B4:.5 | A4:3"""
HORN = "C4:2 A3:1 | C4:1 E4:2 | G3:3 | D4:2 B3:1 | E4:3 | C4:2 E4:1 | F4:2 D4:1 | C4:3"

LUTE = {
    "Am": "A2:1 E3+A3+C4:1.5 E4:.5", "Em": "E2:1 E3+G3+B3:1.5 E4:.5", "G": "G2:1 D3+G3+B3:1.5 D4:.5",
    "C": "C3:1 E3+G3+C4:1.5 E4:.5", "Dm": "D3:1 F3+A3+D4:1.5 A3:.5", "F": "F2:1 F3+A3+C4:1.5 A3:.5",
    "Bb": "Bb2:1 F3+Bb3+D4:1.5 F4:.5",
}


def dancers(melody, rng):
    oboe = melody.voice(0, 68, 104, 60)
    flute = melody.voice(1, 73, 92, 80)
    violins = melody.voice(2, 48, 82, 50)
    horn = melody.voice(3, 60, 84, 44)
    below = melody.voice(4, 71, 112, 72)
    oboe.sing(0, DANCE, 78, rng, 3)
    flute.sing(3 * 8, FEAST, 82, rng, 3)
    violins.sing(3 * 8, FEAST, 66, rng, 3, up=-12)
    oboe.sing(3 * 16, DANCE, 90, rng, 3)
    violins.sing(3 * 16, DANCE, 82, rng, 3)
    flute.sing(3 * 16, DANCE, 76, rng, 3, up=12)
    horn.sing(3 * 16, HORN, 76, rng, 3)
    # Shadows come down from the moon. Two revellers still try the step, in a key nobody chose.
    flute.sing(3 * 24, "Bb4:1 D5:1.5 C5:.5 | F5:3", 66, rng, 3)
    flute.sing(3 * 26, "G4:1 Bb4:1.5 A4:.5 | D5:2 r:1", 54, rng, 3)
    # The lake keeps the feast upside down: tune beneath, accompaniment above, and no ground at all.
    below.sing(3 * 30, IMAGE, 80, rng, 3)
    below.sing(3 * 38, IMAGE, 74, rng, 3)
    oboe.sing(3 * 38, DANCE, 66, rng, 3)
    below.sing(3 * 46, "E4:1 C4:1.5 D4:.5 | r:3", 56, rng, 3)


def feet(rhythm, rng):
    drum = rhythm.voice(9, 0, 100)
    lute = rhythm.voice(0, 24, 98, 88)
    drops = rhythm.voice(1, 11, 96, 60)
    chords = chart.split()
    for bar in range(26):
        full = 8 <= bar < 24
        lute.pluck(3 * bar, LUTE[chords[bar]], 64 + 10 * full, rng, 3, ring=0.9, spread=0.05)
        # The sarabande leans on two.
        for t, key, v in ((0, 64, 50), (1, 62, 66), (2, 63, 34), (2.5, 63, 40)):
            if full or bar >= 4 and t < 2:
                drum.note(3 * bar + t + rng.uniform(-0.02, 0.02), key, 0.4, v + rng.randint(-4, 4))
        if full:
            for t, v in ((0, 34), (1, 52), (1.5, 30), (2, 38), (2.75, 28)):
                drum.note(3 * bar + t + rng.uniform(-0.02, 0.02), 54, 0.3, v)
    # The feet go on for two bars after the tune has lost its way.
    for t, v in ((26 * 3 + 1, 44), (27 * 3 + 1, 32)):
        drum.note(t, 62, 0.4, v)
    # Rings on the water, falling upward.
    drops.pluck(3 * 28, "B4:1 E5:2 | r:3", 56, rng, 3, ring=4)
    rings = "A4 E5 A5|E5 A5 E6|E5 G5 D6|D5 G5 D6|E5 G5 D6|A4 E5 A5|D5 G5 D6|E5 G5 E6"
    for bar, ring in enumerate(rings.split("|") * 2):
        one, two, three = ring.split()
        drops.pluck(3 * (30 + bar), f"r:.5 {one} {two} {three}:1.5", 74, rng, 3, ring=2)
    drops.pluck(3 * 46, "r:2 E5:1 | A5:3", 44, rng, 3, ring=3)


def stone(bed, rng):
    strings = bed.voice(0, 48, 82, 54)
    bass = bed.voice(1, 42, 96, 62)
    harp = bed.voice(2, 46, 84, 78)
    deep = bed.voice(3, 43, 92, 60)
    inner = """E3+A3:3 | E3+A3:3 | E3+A3:1 E3+G3:2 | D3+G3:3 | E3+G3:3 | E3+A3:3 | F3+A3:3 | E3+A3:3"""
    ground = "A2:2 E2:1 | A2:2 G2:1 | E2:3 | G2:2 D2:1 | C3:2 G2:1 | A2:2 G2:1 | F2:2 D2:1 | A2:3"
    strings.sing(0, inner, 54, rng, 3)
    bass.sing(0, ground, 62, rng, 3)
    strings.sing(3 * 8, "E3+G3:3 | E3+G3:3 | F3+A3:3 | D3+G3:3 | E3+G3:3 | E3+G3:3 | F3+A3:3 | F3+A3:3", 64, rng, 3)
    bass.sing(3 * 8, "C3:2 G2:1 | C3:2 A2:1 | D3:2 A2:1 | G2:3 | C3:2 G2:1 | E2:3 | F2:2 C3:1 | F2:3", 74, rng, 3)
    strings.sing(3 * 16, inner.replace("F3+A3:3 | E3+A3:3", "F3+A3:3 | F3+A3:3"), 74, rng, 3)
    bass.sing(3 * 16, ground[:-4] + "F2:3", 80, rng, 3)
    for bar in range(8, 24):
        low, high = {"A": "A3 E4", "E": "G3 E4", "G": "B3 D4", "C": "G3 E4", "D": "A3 F4", "F": "A3 C4"}[chart.split()[bar][0]].split()
        harp.pluck(3 * bar, f"r:1 {low}:.5 {high} {low} {high}", 60, rng, 3)
    # A green mist, a semitone above everything that was safe.
    strings.sing(3 * 24, "D4+F4:6 | D4+G4:4 r:2", 62, rng, 3)
    deep.sing(3 * 24, "Bb1:6 | G1:5 r:1", 78, rng, 3)
    deep.sing(3 * 28, "E1+E2:5 r:1", 60, rng, 3)
    above = """C5+E5:3 | C5+A5:2 B4+G5:1 | C5+G5:1 B4+G5:2 | B4+G5:3 | C5+G5:3 | C5+A5:3 | B4+G5:1 C5+G5:2 | C5+G5:3"""
    strings.sing(3 * 30, above, 74, rng, 3)
    strings.sing(3 * 38, above[:-7] + "C5+E5:3", 66, rng, 3)
    strings.sing(3 * 46, "E4+A4:5 r:1", 40, rng, 3)


def score():
    melody = Stem("highpass=f=100,equalizer=f=2700:w=1.2:g=-3,lowpass=f=9600", 0.24)
    rhythm = Stem("highpass=f=70,equalizer=f=3600:w=1.2:g=-2,lowpass=f=9800", 0.24)
    bed = Stem("highpass=f=32,equalizer=f=250:w=0.9:g=-2,lowpass=f=8200", 0.22)
    dancers(melody, Random(16))
    feet(rhythm, Random(1000))
    stone(bed, Random(6))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
