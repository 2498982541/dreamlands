"""Three blasts and an empty throne. Four quarters to a bar. No voice ever sounds the third above D."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 66, (4, 4), 34
lufs, room, pickup_frames = -24, 6.6, 0
modes = [(0, "D E G A B C")]  # the seat between E and G stands empty
intended = [(25, 32, "B C", "the thin, monotonous whine of accursed flutes")]
chart = """
D5  D5  D5  D5  D5  D5  D5  D5
D5  C   Am  G   Am  A5  C   D5
Em  G   C   Em  Am  G   Am  Em
D5  D5  D5  D5  D5  D5  D5  D5
C   D5"""

# The brazen scream: a grace note on the throne, a leap, and each time a higher leap.
BLASTS = ("D4:.75 A4:.25 A4:2 r:1", "D4:.75 A4:.25 E5:2 r:1", "D4:.75 A4:.25 G5:2.5 r:.5")
STAIR = "D4:2 A4 | G4:3 E4:1 | A4:2 E5 | D5:4 | C5:2 A4:1 G4 | A4:3 E4:1 | G4:2 E4:1 C4 | D4:4"
# The song of the night and the stars. Lovelier with every leap, and every leap is farther out.
STARS = "B4:1 E5:3 | D5:1 B4:3 | C5:1 G5:3 | E5:4 | A4:1 E5:3 | D5:1 G5:3 | A5:3 G5:1 | E5:4"
UNDER = "G4:4 | G4:4 | E4:4 | G4:4 | C5:4 | B4:4 | C5:3 B4:1 | B4:3 r:1"
# Five beats, always the same five, for as long as anyone has been listening.
WHINE = "C5:.5 B4 C5:1 B4:.5 C5 G4 B4"
WHINE_HIGH = "E5:1 D5:.5 E5 D5 E5:1 C5:.5"


def throne(melody, rng):
    trumpet = melody.voice(0, 56, 104, 60)
    trombone = melody.voice(1, 57, 92, 70)
    horn = melody.voice(2, 60, 104, 50)
    choir = melody.voice(3, 52, 100, 66)
    upper = melody.voice(4, 53, 78, 40)
    for i, blast in enumerate(BLASTS):
        trumpet.sing(4 * (2 + 2 * i), blast, 88 + 4 * i, rng, 4, arch=8)
        trombone.sing(4 * (2 + 2 * i), blast, 74 + 4 * i, rng, 4, up=-12, arch=8)
    horn.sing(4 * 8, STAIR, 78, rng, 4)
    choir.sing(4 * 16, STARS, 76, rng, 4)
    upper.sing(4 * 16, UNDER, 62, rng, 4)
    horn.sing(4 * 20, "A3:4 | G3:3 A3:1 | C4:3 D4:1 | E4:4", 64, rng, 4)
    # The call is tried again among the flutes, and there is no one left to call.
    trumpet.sing(4 * 26, "D4:.75 A4:.25 r:3", 66, rng, 4)
    trumpet.sing(4 * 29, "D4:.75 A4:.25 r:3", 80, rng, 4)
    horn.sing(4 * 32, "G4:2 E4:1 C4 | D4:4", 64, rng, 4)


def drums(rhythm, rng):
    vile = rhythm.voice(0, 116, 104, 60)
    deep = rhythm.voice(1, 47, 110, 68)
    star = rhythm.voice(2, 8, 74, 92)
    for i in range(3):
        deep.pluck(4 * (2 + 2 * i), "r:1 D2:3", 76 + 8 * i, rng, 4)
    for bar, line in ((8, "D2:4"), (12, "A1:4"), (15, "D2:4")):
        deep.pluck(4 * bar, line, 54, rng, 4)
    for bar, line in ((16, "r:2 B5:.5 E6 B6:1"), (18, "r:2 G5:.5 E6 G6:1"), (20, "r:2 A5:.5 E6 A6:1"),
                      (21, "r:2 G5:.5 D6 A6:1"), (22, "r:1 A5:.5 E6 G6 A6:1.5"), (23, "r:1 E6:.5 B5 G5 E5:1.5")):
        star.pluck(4 * bar, line, 56, rng, 4, ring=3)
    # Muffled, maddening: seven strokes against four, and it does not matter who keeps count.
    for i in range(15 * 4):
        t = 4 * 24 + i * 0.5
        if t >= 4 * 31 + 2:
            break
        weight = (1, 0, 0.55, 0.7, 0, 0.8, 0.4)[i % 7]
        if weight:
            vile.note(t + rng.uniform(-0.01, 0.01), 38 if weight > 0.75 else 45, 0.6, round((44 + 0.62 * i) * weight + 12))


def void(bed, rng):
    abyss = bed.voice(0, 43, 100, 64)
    strings = bed.voice(1, 48, 80, 54)
    ice = bed.voice(2, 92, 74, 84)
    flute = bed.voice(3, 73, 84, 34)
    piccolo = bed.voice(4, 72, 72, 98)
    shadow = bed.voice(5, 73, 74, 72)
    shadow.bend(-1, 38)
    abyss.sing(0, "D1+D2:8 | D1+A1:8 | D1+A1:8 | D1+D2:8", 66, rng, 4, legato=1)
    ice.sing(0, "D5+A5:8 | r:4 E5+A5:4 | r:4 A5+E6:4 | r:4 G5+D6:4", 50, rng, 4)
    abyss.sing(4 * 8, "D2:4 | C2:4 | A1:4 | G1:4 | A1:4 | A1:4 | C2:4 | D2:4", 72, rng, 4)
    strings.sing(4 * 8, "D3+A3:4 | E3+G3:4 | E3+C4:4 | D3+B3:4 | E3+C4:4 | E3+A3:4 | E3+G3:4 | D3+A3:4", 62, rng, 4)
    abyss.sing(4 * 16, "E2:4 | G2:4 | C2:4 | E2:4 | A1:4 | G1:4 | A1:4 | E1+E2:4", 70, rng, 4)
    strings.sing(4 * 16, """G3+B3:4 | D3+B3:4 | E3+G3:4 | E3+B3:4 | E3+C4:4 | D3+B3:4 | E3+C4:3 E3+B3:1 | E3+B3:4""", 60, rng, 4)
    ice.sing(4 * 16, "E5+B5:4 | D5+G5:4 | r:8 | A5+E6:4 | G5+D6:4 | A5+E6:4 | r:4", 46, rng, 4)
    abyss.sing(4 * 24, "D1+D2:30 r:2", 78, rng, 32, legato=1)
    strings.sing(4 * 24, "D3+A3:30 r:2", 56, rng, 32, legato=1)
    for turn in range(6):
        swell = 9 * turn
        flute.sing(4 * 24 + 5 * turn, WHINE, 46 + swell, rng, 5, arch=3)
        if turn:
            shadow.sing(4 * 24 + 5 * turn + 0.5, WHINE.replace(" G4 B4", " G4:1") if turn == 5 else WHINE, 36 + swell, rng, 5, arch=3)
        if turn > 1:
            piccolo.sing(4 * 24 + 5 * turn, WHINE_HIGH, 30 + swell, rng, 5, arch=3)
    # Cut off. Then the last stair, from very far below.
    abyss.sing(4 * 32, "C2:4 | D2:4", 58, rng, 4)
    strings.sing(4 * 32, "E3+G3:4 | D3+A3:4", 50, rng, 4)


def score():
    melody = Stem("highpass=f=90,equalizer=f=2600:w=1.2:g=-3,lowpass=f=9400", 0.3)
    rhythm = Stem("highpass=f=38,equalizer=f=1500:w=1:g=-2,lowpass=f=9800", 0.3)
    bed = Stem("highpass=f=28,equalizer=f=230:w=0.9:g=-2,lowpass=f=8600", 0.24)
    throne(melody, Random(3))
    drums(rhythm, Random(77))
    void(bed, Random(90))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
