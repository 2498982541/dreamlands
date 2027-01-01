"""The bell and its three answers. Four quarters to a bar."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 64, (4, 4), 32
lufs, room, pickup_frames = -24, 5.6, 2400  # the seam lies before the bell, not in it
modes = [(0, "C D Eb F G Ab Bb"), (15, "C Db Eb F G Ab Bb"), (22, "C D Eb F G Ab Bb")]
intended = [(16, 22, "C Db", "the pipes of Leng, which know no other step")]
chart = """
C5
Cm  Cm  Fm  Gm
Cm  Eb  Ab  Cm
Cm  Cm  Fm  Gm
C5  -
C5  C5  C5  C5  C5  C5  C5
Cm  Cm  Fm  Gm  Cm  Bb  Ab  Eb
C5  -"""

# Horns first: up from the dark fifth, then a step down for every step up.
HORNS = "G3:3 C4:1 | Eb4:2 D4:1 C4 | F4:3 Eb4:1 | D4:4"
VIOLS = "Eb4:3 F4:1 | G4:2 F4:1 Eb4 | C5:3 Bb4:1 | G4:4"
VOICES = """G3+C4:1.5 G3+C4:.5 F3+C4:1 G3+C4 | G3+C4:3 r:1 | F3+C4:1.5 F3+C4:.5 Ab3+C4:1 F3+C4 | G3+Bb3:3 r:1"""
HORNS_LAST = "G3:3 C4:1 | F4:2 Eb4:1 D4 | Eb4:3 F4:1 | G4:4"
VIOLS_LAST = "Eb4:3 F4:1 | D5:2 C5:1 Bb4 | C5:3 D5:1 | Eb5:4"
VOICES_LAST = """G3+C4:1.5 G3+C4:.5 F3+C4:1 G3+C4 | F3+Bb3:3 r:1 | Ab3+C4:1.5 Ab3+C4:.5 Ab3+C4:1 Ab3+D4 | G3+Bb3+Eb4:4"""


def answers(melody, rng):
    horns = melody.voice(0, 60, 110, 46)
    viol = melody.voice(1, 42, 96, 84)
    second = melody.voice(2, 41, 88, 92)
    voices = melody.voice(3, 52, 92, 64)
    horns.sing(4, HORNS, 82, rng, 4)
    viol.sing(4 * 5, VIOLS, 80, rng, 4)
    second.sing(4 * 5, "C4:3 C4:1 | Bb3:4 | Eb4:3 F4:1 | Eb4:4", 66, rng, 4)
    voices.sing(4 * 9, VOICES, 80, rng, 4)
    # All together, as it is heard inside the temple.
    for start, lines in ((22, (HORNS, VIOLS, VOICES)), (26, (HORNS_LAST, VIOLS_LAST, VOICES_LAST))):
        lift = 6 if start == 26 else 0
        horns.sing(4 * start, lines[0], 84 + lift, rng, 4)
        horns.sing(4 * start, lines[0], 66 + lift, rng, 4, up=-12)
        viol.sing(4 * start, lines[1], 86 + lift, rng, 4)
        second.sing(4 * start, lines[1], 70 + lift, rng, 4)
        voices.sing(4 * start, lines[2], 78 + lift, rng, 4)


def bronze(rhythm, rng):
    """One strange clang, which the whole city stops to hear out."""
    bell = rhythm.voice(0, 14, 124, 60)
    sour = rhythm.voice(1, 14, 104, 72)
    skin = rhythm.voice(2, 47, 108, 64)
    rattle = rhythm.voice(9, 0, 124)
    sour.bend(-1, -31)
    for bar, v in ((0, 100), (5, 78), (9, 78), (13, 92), (22, 104), (26, 98), (30, 100)):
        bell.pluck(4 * bar, "C3+G3:4", v, rng, 4, ring=8, spread=0.004)
        sour.pluck(4 * bar, "C4:4", v - 22, rng, 4, ring=7)
        skin.pluck(4 * bar, "C2:4", v - 24, rng, 4)
    for start in (22, 26):
        skin.pluck(4 * start, "r:3 G2:1 | C2:3 r:1 | F2:3 r:1 | G2:3 G2:.5 G2", 66, rng, 4)
    # Crotala, seven strokes long, laid across fives.
    for i in range(7 * 7):
        if i % 7 in (0, 2, 3, 5) and i < 46:
            rattle.note(4 * 15 + i * 0.5 + rng.uniform(-0.015, 0.015), 85, 0.2, (112, 0, 84, 100, 0, 90, 0)[i % 7])


def dusk(bed, rng):
    strings = bed.voice(0, 48, 80, 58)
    bass = bed.voice(1, 43, 98, 62)
    pipe = bed.voice(2, 111, 60, 30)
    other = bed.voice(3, 75, 82, 100)
    choir = bed.voice(4, 53, 70, 70)
    other.bend(-1, 34)
    bass.sing(0, "C2:4 | C2:8 F2:4 G2:4 | C2:4 Eb2:4 Ab1:4 C2:4 | C2:8 F2:4 G2:4 | C2:4", 66, rng, 4)
    strings.sing(4, "C3+G3:4 | G3+C4:4 | Ab3+C4:4 | G3+Bb3:4", 48, rng, 4)
    strings.sing(4 * 5, "Eb3+G3:4 | Eb3+G3:4 | Eb3+Ab3:4 | Eb3+G3:4", 54, rng, 4)
    strings.sing(4 * 9, "G2+Eb3:4 | G2+Eb3:4 | Ab2+C3:4 | Bb2+D3:4", 46, rng, 4)
    # Far off, over the grey peaks: one phrase of five beats, and nobody ever tires of it.
    drone = "C5:1 Db5:.5 C5 Bb4:1 C5:1.5 r:.5"
    for turn in range(5):
        loud = (50, 62, 72, 72, 58)[turn]
        pipe.sing(4 * 15 + 5 * turn, drone, loud, rng, 5, arch=4)
        other.sing(4 * 15 + 5 * turn, drone, loud + 8, rng, 5, arch=4)
    bass.sing(4 * 15, "C2+G2:25 r:3", 62, rng, 28)
    bass.sing(4 * 22, "C2:8 F2:4 G2:4 | C2:4 Bb1:4 Ab1:4 Eb2:4", 78, rng, 4)
    strings.sing(4 * 22, """C3+G3:4 | G3+C4:4 | Ab3+C4:4 | G3+Bb3:4 |
                            G3+C4:4 | Bb3+F4:4 | Ab3+C4:4 | G3+Bb3:4""", 66, rng, 4)
    choir.sing(4 * 26, "G4:4 | Bb4:4 | C5:4 | Eb5:4", 58, rng, 4)
    # The bell again. This once, nothing answers.
    bass.sing(4 * 30, "C2:5 r:3", 48, rng, 4)


def score():
    melody = Stem("highpass=f=80,equalizer=f=2500:w=1.2:g=-3,lowpass=f=9000", 0.24)
    rhythm = Stem("highpass=f=48,equalizer=f=1400:w=1:g=-2,lowpass=f=9400", 0.3)
    bed = Stem("highpass=f=30,equalizer=f=240:w=0.9:g=-2,lowpass=f=6800", 0.2)
    answers(melody, Random(80))
    bronze(rhythm, Random(17))
    dusk(bed, Random(2))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
