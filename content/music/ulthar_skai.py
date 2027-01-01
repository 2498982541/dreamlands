"""Lights floating up one by one. Three quarters to a bar."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 78, (3, 4), 50
lufs, room, pickup_frames = -24, 3.4, 0
modes = [(0, "F G A Bb C D E")]
intended = [
    (4, 4, "A Bb", "the walk down the hill passes through A while the harmony stands on B flat"),
    (40, 40, "A Bb", "the same step on the way home"),
]
chart = """
F5  F5
F   Bb  Gm  Am  Bb  F/A Gm  Cs
F   Am  Bb  F/A Gm  Dm  Bb  Bb
Dm  Dm  C   Dm  Dm  Gm  Am  Dm
Dm  Dm  C   Dm  Dm  Gm  Am  -
Dm  C   Bb  F/A
F   Bb  Gm  Am  Bb  F/A Gm  Bb
F5  F5  Cs  Cs"""

# Two bells, high then low, and the hill walked down between them.
EVENING = """C5:2 A4:1 | Bb4 A4 F4 | G4:2 A4:1 | C4:3 | D4:1 F4 G4 | A4:2 C5:1 | Bb4 A4 F4 | G4:3"""
LAMPS = """C5:2 D5:1 | E5 D5 C5 | D5:2 F5:1 | A4:2 C5:1 | Bb4 C5 D5 | A4:2 F4:1 | G4 F4 D4 | F4:3"""
# The dark wanderers and the boy who prayed. It circles its own last note.
CARAVAN = """A4:2 D5:.5 E5 | F5:1 E5:.5 D5 C5:1 | E5:1 D5:.5 C5 G4:1 | A4:3 |
             D5:1.5 E5:.5 F5:1 | D5:1 Bb4 G4 | A4:.5 Bb4 A4 G4 E4:1 | D4:3"""
PRAYER = """A4:2 D5:.5 E5 | F5:1 E5:.5 D5 C5:1 | E5:1 D5:.5 C5 G4:1 | A4:3 |
            D5:1.5 E5:.5 F5:1 | G5:1 F5 D5 | E5:3 | r:3"""
# Both at once at the end: the prayer has become a descant over the evening hymn.
ABOVE = """A5:2 G5:.5 F5 | F5:1 D5 F5 | D5:2 E5:.5 F5 | G5:1 E5 C5 | D5:2 Bb4:1 | C5:1 F5 A5 | G5:1 F5 D5 | D5:3"""

BASS = {
    "evening": "F2:3 | Bb2:2 F2:1 | G2:3 | A2:2 G2:1 | Bb2:3 | A2:2 F2:1 | G2:3 | C2:2 G2:1",
    "lamps": "F2:3 | A2:3 | Bb2:2 C3:1 | A2:3 | G2:3 | D2:2 C2:1 | Bb1:3 | Bb1:2 C2:1",
    "home": "F2:3 | Bb2:2 F2:1 | G2:3 | A2:2 G2:1 | Bb2:3 | A2:2 F2:1 | G2:3 | Bb1:3",
}
INNER = {
    "evening": """A3+C4:3 | Bb3+D4:3 | Bb3+D4:2 G3+D4:1 | A3+E4:3 | Bb3+D4:2 F3+D4:1 | A3+C4:3 | G3+D4:3 | G3+C4:3""",
    "lamps": """A3+C4:3 | A3+E4:2 G3+C4:1 | Bb3+D4:3 | A3+C4:3 | Bb3+D4:3 | F3+D4:3 | D3+Bb3:3 | D3+Bb3:3""",
    "home": """A3+C4:3 | Bb3+D4:3 | Bb3+D4:2 G3+D4:1 | G3+C4:3 | Bb3+D4:2 F3+D4:1 | A3+C4:3 | G3+D4:3 | F3+D4:3""",
}
LUTE = {
    "Dm": "D3:.5 A3 D4 F4 D4 A3", "C": "C3:.5 G3 C4 E4 C4 G3", "Gm": "G2:.5 D3 G3 Bb3 G3 D3",
    "Am": "A2:.5 E3 A3 C4 A3 E3", "Bb": "Bb2:.5 F3 Bb3 D4 Bb3 F3", "F/A": "A2:.5 F3 A3 C4 A3 F3",
}


def singers(melody, rng):
    recorder = melody.voice(0, 74, 92, 56)
    oboe = melody.voice(1, 68, 108, 76)
    horn = melody.voice(2, 60, 84, 50)
    recorder.sing(3 * 2, EVENING, 80, rng, 3)
    recorder.sing(3 * 10, LAMPS, 84, rng, 3)
    horn.sing(3 * 10, "F3:3 | E3:3 | F3:3 | F3:3 | G3:3 | F3:3 | D3:3 | D3:3", 58, rng, 3)
    oboe.sing(3 * 18, CARAVAN, 78, rng, 3)
    oboe.sing(3 * 26, PRAYER, 88, rng, 3)
    # Bar 34 belongs to the cats. Nobody plays.
    horn.sing(3 * 38, EVENING.replace("G4:3", "F4:3"), 80, rng, 3)
    recorder.sing(3 * 38, ABOVE, 78, rng, 3)


def tower(rhythm, rng):
    bell = rhythm.voice(0, 14, 120, 40)
    small = rhythm.voice(1, 9, 80, 84)
    paws = rhythm.voice(2, 45, 86, 92)
    drum = rhythm.voice(9, 0, 112)
    bell.pluck(0, "C5:3 | A4:3", 92, rng, 3, ring=6)
    for bar, key in ((2, "F4"), (6, "F4"), (10, "C5"), (14, "G4"), (38, "F4"), (42, "F4"), (45, "F4")):
        bell.pluck(3 * bar, key + ":3", 80, rng, 3, ring=5)
    # Little yellow lights.
    for bar, line in ((5, "r:1 E6:.5 A6 r:1"), (9, "r:2 G6:.5 C6"), (12, "r:1.5 F6:.5 D6 F5"), (17, "r:1 D6:1 F6"),
                      (41, "r:1 G6:.5 E6 r:1"), (45, "r:2 F6:.5 D6")):
        small.pluck(3 * bar, line, 52, rng, 3, ring=2)
    for bar in range(18, 33):
        drum.note(3 * bar + rng.uniform(-0.01, 0.02), 64, 0.4, 62)
        drum.note(3 * bar + 1.5, 63, 0.3, 40)
        drum.note(3 * bar + 2 + rng.uniform(-0.02, 0.02), 63, 0.3, 48)
        if bar >= 26:
            drum.note(3 * bar + 1, 54, 0.3, 30)
            drum.note(3 * bar + 2.5, 54, 0.3, 26)
    # They pace round the cottage two abreast, and the evening tune is in their feet.
    paws.pluck(3 * 34, """D4+F4:1 r:.5 A3+D4 D4+F4:1 | C4+E4:1 r:.5 G3+C4 A3+C4:1 |
                          D4+F4:1 r:.5 D4+F4 Bb3+D4:1 | A3+C4:1 A3+C4 C4+F4""", 72, rng, 3)
    # Two bells again. The last one falls onto the first evening.
    bell.pluck(3 * 46, "C5:3 | A4:3 | r:3 | G4:3", 88, rng, 3, ring=5)


def valley(bed, rng):
    cello = bed.voice(0, 42, 94, 60)
    strings = bed.voice(1, 48, 82, 66)
    lute = bed.voice(2, 24, 92, 38)
    harp = bed.voice(3, 46, 76, 92)
    purr = bed.voice(4, 44, 92, 64)
    chords = chart.split()
    strings.sing(0, "F3+C4:6", 50, rng, 3)
    for start, name, loud in ((2, "evening", 62), (10, "lamps", 66), (38, "home", 70)):
        cello.sing(3 * start, BASS[name], loud + 4, rng, 3)
        strings.sing(3 * start, INNER[name], loud, rng, 3)
    for bar in range(10, 38):
        if bar < 18 and bar % 2 or chords[bar] not in LUTE:
            continue
        line = LUTE[chords[bar]]
        if bar % 4 == 1:
            # The lutanist catches the neighbour of the third and lets it go.
            line = line.replace("F4", "E4") if chords[bar] == "Dm" else line
        lute.pluck(3 * bar, line, 66 if bar < 26 else 74, rng, 3, ring=1.4)
    cello.sing(3 * 18, "D2+A2:6 C2+G2:3 D2+A2:6 D2+G2:3 A2:3 D2+A2:3 | D2+A2:6 C2+G2:3 D2+A2:6 D2+G2:3 A2:3", 58, rng, 3)
    strings.sing(3 * 26, "F4:3 | F4:3 | E4:3 | D4:3 | F4:3 | G4:3 | E4:3", 60, rng, 3)
    # Sonorous with purring.
    purr.sing(3 * 33, "D2:3 | D2:3 | C2:3 | Bb1:3 | A1:3", 62, rng, 3, legato=1)
    for bar in range(38, 46):
        harp.pluck(3 * bar, {"F": "F3:.5 C4 F4 A4 C5 A4", "Bb": "Bb2:.5 F3 Bb3 D4 F4 D4", "Gm": "G2:.5 D3 G3 Bb3 D4 Bb3",
                             "Am": "A2:.5 E3 A3 C4 E4 C4", "F/A": "A2:.5 F3 A3 C4 F4 C4"}[chords[bar]], 60, rng, 3, ring=1)
    strings.sing(3 * 46, "F3+C4:6 | F3+C4:3 | G3+C4:3", 56, rng, 3)
    cello.sing(3 * 46, "F2:6 | C2:6", 56, rng, 3)


def score():
    melody = Stem("highpass=f=120,equalizer=f=2800:w=1.2:g=-3,lowpass=f=10000", 0.2)
    rhythm = Stem("highpass=f=70,equalizer=f=3000:w=1.2:g=-2,lowpass=f=11000", 0.24)
    bed = Stem("highpass=f=38,equalizer=f=250:w=0.9:g=-2,lowpass=f=7800", 0.17)
    singers(melody, Random(12))
    tower(rhythm, Random(8))
    valley(bed, Random(21))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
