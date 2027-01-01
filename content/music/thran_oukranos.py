"""The song of the god or the chant of the priests. Twelve eighths to a bar."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 84, (12, 8), 28
lufs, room, pickup_frames = -24, 3.8, 0
modes = [(0, "Eb F G Ab Bb C D"), (10, "Eb F G A Bb C D"), (14, "Eb F G Ab Bb C D"),
         (15, "Eb F G A Bb C D"), (17, "Eb F G Ab Bb C D")]
intended = []
chart = """
Eb9 Eb9
Eb  Cm7 Fm7 Bbs Eb/G Bb/D Fm7 Cm7
F/A Gm  Eb  Bb
Eb  F   Gm  Ab  Eb/Bb Bbs
Eb  Cm7 Fm7 Bbs Eb/G Bb/D Fm7 Ab6"""

# One long step up out of the river, and the water runs back down it.
GOD = "Eb4:6 F4:2 G4:1 Bb4:3 | C5:6 Bb4:3 G4 | Ab4:5 G4:1 F4:3 Eb4 | F4:12"
SINGS = "G4:6 Ab4:1 Bb4:2 Eb5:3 | D5:6 C5:3 Bb4 | C5:5 Bb4:1 Ab4:3 F4 | G4:9 r:3"
RETURN = "G4:6 Ab4:1 Bb4:2 Eb5:3 | F5:6 D5:3 Bb4 | C5:5 Bb4:1 Ab4:3 F4 | Eb4:9 r:3"
# The priests know one interval and how long to hold it.
CHANT = """F3+C4:3 F3+C4 F3+C4 G3+C4 | G3+D4:9 D3+D4:3 | Eb3+Bb3:3 Eb3+Bb3 F3+Bb3 G3+Bb3 | F3+Bb3:9 r:3"""
PRIESTS = """G3+Bb3:3 G3+Bb3 G3+Bb3 F3+Bb3 | G3+C4:9 G3+Bb3:3 | Ab3+C4:3 Ab3+C4 F3+C4 F3+C4 | F3+Bb3:9 r:3 |
             G3+Bb3:3 G3+Bb3 Bb3 Eb4 | F3+D4:9 F3+Bb3:3 | Ab3+C4:3 Ab3+C4 F3+C4 F3+C4 | F3+C4:9 r:3"""
# Terrace over terrace; each begins where the last one ended.
TERRACES = """Eb4:3 F4:1 G4:2 Bb4:6 | F4:3 G4:1 A4:2 C5:6 | G4:3 A4:1 Bb4:2 D5:6 | Ab4:3 Bb4:1 C5:2 Eb5:6 |
              G5:6 F5:3 Eb5 | F5:9 r:3"""

RIVER = {  # six rising, six falling: the current under everything
    "Eb": "Eb3 Bb3 Eb4 G4 Bb4 G4 F4 Bb4 G4 Eb4 Bb3 G3", "Eb9": "Eb3 Bb3 F4 G4 Bb4 G4 F4 Bb4 G4 F4 Bb3 G3",
    "Cm7": "C3 G3 Eb4 G4 Bb4 G4 Eb4 Bb4 G4 Eb4 C4 G3", "Fm7": "F3 C4 Eb4 Ab4 C5 Ab4 Eb4 C5 Ab4 Eb4 C4 Ab3",
    "Bbs": "Bb2 F3 Bb3 C4 F4 Bb4 F4 Bb4 F4 C4 Bb3 F3", "Eb/G": "G2 Eb3 Bb3 Eb4 G4 Bb4 G4 Eb5 Bb4 G4 Eb4 Bb3",
    "Bb/D": "D3 Bb3 D4 F4 Bb4 F4 D4 Bb4 F4 D4 Bb3 F3", "F/A": "A2 F3 C4 F4 A4 F4 C4 A4 F4 C4 A3 F3",
    "Gm": "G2 D3 Bb3 D4 G4 D4 Bb3 G4 D4 Bb3 G3 D3", "Bb": "Bb2 F3 Bb3 D4 F4 D4 Bb3 F4 D4 Bb3 F3 D3",
    "F": "F3 C4 F4 A4 C5 A4 F4 C5 A4 F4 C4 A3", "Ab": "Ab2 Eb3 Ab3 C4 Eb4 Ab4 Eb4 C5 Ab4 Eb4 C4 Ab3",
    "Eb/Bb": "Bb2 G3 Bb3 Eb4 G4 Bb4 G4 Eb5 Bb4 G4 Eb4 Bb3", "Ab6": "Ab2 Eb3 C4 Eb4 F4 Ab4 F4 C5 Ab4 F4 Eb4 C4",
}


def voices(melody, rng):
    horn = melody.voice(0, 60, 112, 58)
    choir = melody.voice(1, 52, 100, 70)
    cello = melody.voice(2, 42, 100, 48)
    violins = melody.voice(3, 48, 88, 78)
    horn.sing(12 * 2, GOD + " | " + SINGS, 78, rng, 12)
    choir.sing(12 * 10, CHANT, 72, rng, 12)
    cello.sing(12 * 14, TERRACES.replace("4", "3").replace("5", "4"), 82, rng, 12)
    violins.sing(12 * 16, "r:12 | r:6 C5:3 Eb5 | G5:6 F5:3 Eb5 | F5:9 r:3", 76, rng, 12)
    # Whether that music be the song of the god or the chant of the priests: both.
    horn.sing(12 * 20, GOD, 88, rng, 12)
    horn.sing(12 * 24, RETURN, 90, rng, 12)
    choir.sing(12 * 20, PRIESTS, 74, rng, 12)
    violins.sing(12 * 20, "r:9 Bb5:3 | G5:6 Eb5:6 | r:9 Ab5:3 | F5:6 Bb5:6 | r:9 G5:3 | F5:6 D5:6 | r:9 Ab5:3 | C5:9 r:3",
                 58, rng, 12)


def gold(rhythm, rng):
    """Rowing time below, and the spires catching the sun one after another."""
    skin = rhythm.voice(9, 0, 76)
    strings = rhythm.voice(0, 45, 90, 44)
    glint = rhythm.voice(1, 9, 66, 88)
    vibes = rhythm.voice(2, 11, 84, 78)
    chords = chart.split()
    for bar in range(2, 28):
        if 10 <= bar < 14:
            continue
        root = RIVER[chords[bar]].split()[0]
        strings.pluck(12 * bar, f"{root}:6 {root}:4 {root}:2", 66, rng, 12)
        for t, key, v in ((0, 64, 44), (4, 63, 28), (6, 64, 36), (9, 63, 30), (11, 63, 24)):
            skin.note(12 * bar + t + rng.uniform(-0.05, 0.05), key, 0.5, v + rng.randint(-4, 4))
        if bar >= 14:
            for t in range(0, 12, 3):
                skin.note(12 * bar + t + 2 + rng.uniform(-0.04, 0.04), 70, 0.4, 24)
    for bar, line in ((3, "r:9 G5:1 Bb5 C6"), (5, "r:6 F5:1 Bb5 F6:4"), (7, "r:9 F5:1 Bb5 D6"), (9, "r:6 Eb6:1 Bb5 G5:4"),
                      (14, "r:6 Bb5:1 Eb6 G6:4"), (15, "r:6 C6:1 F6 A6:4"), (16, "r:6 D6:1 G6 Bb6:4"),
                      (17, "r:6 Eb6:1 Ab6 C7:4"), (18, "Bb6:1 G6 Eb6 Bb5:3 r:6"), (21, "r:9 G5:1 Bb5 C6"),
                      (23, "r:6 F5:1 Bb5 F6:4"), (27, "r:6 F6:1 C6 Ab5:4")):
        (glint if 14 <= bar < 19 else vibes).pluck(12 * bar, line, 58, rng, 12, ring=2.5)


def river(bed, rng):
    harp = bed.voice(0, 46, 96, 74)
    strings = bed.voice(1, 48, 74, 54)
    bass = bed.voice(2, 43, 88, 60)
    for bar, chord in enumerate(chart.split()):
        swell = 6 if bar >= 14 else 0
        harp.pluck(12 * bar, " ".join(n + ":1" for n in RIVER[chord].split()), 56 + swell - 6 * (10 <= bar < 14),
                   rng, 12, ring=2, loose=0.04)
    bass.sing(0, """Eb2:24 | Eb2:12 | C2:12 | F2:9 Eb2:3 | Bb1:12 | G2:9 F2:3 | D2:12 | F2:9 Eb2:3 | C2:12 |
                    A1:12 | G1:12 | Eb2:9 C2:3 | Bb1:12 | Eb2:12 | F2:12 | G2:12 | Ab2:9 Ab1:3 | Bb1:12 | Bb1:12 |
                    Eb2:12 | C2:12 | F2:9 Eb2:3 | Bb1:12 | G2:9 F2:3 | D2:12 | F2:9 Eb2:3 | Ab1:9 Bb1:3""", 62, rng, 12)
    strings.sing(12 * 2, """Bb3+G4:9 Bb3+Eb4:3 | Bb3+Eb4:12 | Ab3+C4:6 Ab3+Eb4:6 | Bb3+Eb4:6 Bb3+D4:6 |
                            Bb3+Eb4:12 | Bb3+F4:12 | Ab3+C4:6 Ab3+Eb4:6 | G3+Eb4:12""", 52, rng, 12)
    strings.sing(12 * 14, """G3+Bb3:12 | A3+C4:12 | Bb3+D4:12 | C4+Eb4:12 | Bb3+Eb4:6 Bb3+G4:6 | Bb3+Eb4:6 Bb3+D4:6 |
                             Bb3+G4:9 Bb3+Eb4:3 | Bb3+Eb4:12 | Ab3+C4:6 Ab3+Eb4:6 | Bb3+Eb4:6 Bb3+D4:6 |
                             Bb3+Eb4:12 | Bb3+F4:12 | Ab3+C4:6 Ab3+Eb4:6 | Ab3+Eb4:12""", 62, rng, 12)


def score():
    melody = Stem("highpass=f=95,equalizer=f=2700:w=1.2:g=-2,lowpass=f=10500", 0.22)
    rhythm = Stem("highpass=f=60,equalizer=f=3400:w=1.2:g=-2,lowpass=f=12000", 0.2)
    bed = Stem("highpass=f=38,equalizer=f=260:w=0.9:g=-2,lowpass=f=8600", 0.18)
    voices(melody, Random(9))
    gold(rhythm, Random(14))
    river(bed, Random(40))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
