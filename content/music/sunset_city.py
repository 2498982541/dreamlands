"""The sum of what was seen and loved. Four quarters to a bar, D major, and the first true cadence of the world."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 72, (4, 4), 42
lufs, room, pickup_frames = -24, 3.6, 0
modes = [(0, "D E F# G A B C#")]
intended = []
chart = """
D   Em7 G   -
D   Bm7 Em7 As
D   Bm7 Em7 A
D   Bm7 D   Em7
D   D   D   A7
D   G   D/F# A  Em7 D/A
D   As
D   Em7 G   D/F#
D   Bm7 Em7-A7 D
G   G
G/D D   G/D D"""

# Every phrase was heard somewhere else, in another mode, by someone who had not come home yet.
QUAY_BROKEN = "D5:1.5 A4:.5 B4:1 D5 | E5:1.5 D5:.5 B4:1 A4 | G4:1 A4 B4:2 | r:4"   # Celephais, unfinished
RIVER = "D4:2 E4:.5 F#4 A4:1 | B4:2 A4:1 F#4 | G4:2 F#4:.5 E4 D4:1 | E4:4"        # the god of Oukranos
BELL = "A3:3 D4:1 | F#4:2 E4:1 D4 | G4:3 F#4:1 | E4:4"                            # the horns of Inganok, in the light
WOOD = "A4:1.5 G4:.5 E4:1 F#4 | D4:1 E4 A3:2"                                     # the walk, arriving
ULTHAR = "A4:2 F#4:1 G4:.5 F#4 | D4:1 E4:3"                                       # two bells
FEAST = "D5:1 F#5:2 E5:1 | A5:3 G5:1 | F#5:1 E5:2 D5:1 | E5:4"                    # Sarnath and, below it,
IMAGE = "A4:1 F#4:2 G4:1 | D4:3 E4:1 | F#4:1 G4:2 A4:1 | G4:4"                    # its image in the lake
GALLEY = "D4:1.5 E4:.5 D4:1 A3:.5 C#4 | B3:2 A3:1 G3"                             # the hitch in the stroke is gone
RISING = "A3:1 D4 E4 F#4 | E4:2 A4 | B4:1 D5 E5 G5 | F#5:2 A5"                    # the endless fall, backward
THRONE = "D4:.75 A4:.25 F#5:3 | G5:2 E5:2"                                        # three blasts, and the seat is taken
QUAY = "D5:1.5 A4:.5 B4:1 D5 | E5:1.5 D5:.5 B4:1 A4 | G4:1 A4 B4 D5 | A4:4"       # Celephais, whole
HOME = "D5:1.5 E5:.5 F#5:1 A5 | B5:1.5 A5:.5 F#5:1 D5 | G5:1.5 F#5:.5 E5:1 C#5 | D5:4"

HARP = {
    "D": "D3 A3 D4 F#4 A4 F#4 D4 A3", "Bm7": "B2 F#3 A3 D4 F#4 D4 A3 F#3", "Em7": "E3 B3 D4 E4 B4 E4 D4 B3",
    "As": "A2 E3 A3 D4 E4 D4 A3 E3", "A": "A2 E3 A3 C#4 E4 C#4 A3 E3", "A7": "A2 E3 A3 E4 G4 E4 A3 E3",
    "G": "G2 D3 B3 D4 G4 D4 B3 D3", "D/F#": "F#2 D3 A3 D4 F#4 D4 A3 D3", "D/A": "A2 D3 A3 D4 F#4 D4 A3 D3",
    "Em7-A7": "E3 B3 E4 B3 A2 E3 A3 E4", "G/D": "D3 G3 B3 D4 G4 D4 B3 G3",
}


def memories(melody, rng):
    oboe = melody.voice(0, 68, 92, 74)
    horn = melody.voice(1, 60, 108, 50)
    clarinet = melody.voice(2, 71, 104, 60)
    flute = melody.voice(3, 73, 100, 82)
    violins = melody.voice(4, 48, 92, 46)
    cello = melody.voice(5, 42, 106, 58)
    trumpet = melody.voice(6, 56, 84, 66)
    oboe.sing(4 * 4, RIVER, 76, rng, 4)
    horn.sing(4 * 8, BELL, 80, rng, 4)
    clarinet.sing(4 * 12, WOOD, 80, rng, 4)
    flute.sing(4 * 14, ULTHAR, 78, rng, 4, up=12)
    violins.sing(4 * 16, FEAST, 80, rng, 4)
    cello.sing(4 * 16, IMAGE, 78, rng, 4)
    clarinet.sing(4 * 20, GALLEY, 82, rng, 4)
    cello.sing(4 * 20, GALLEY, 74, rng, 4, up=-12)
    cello.sing(4 * 22, RISING, 84, rng, 4)
    violins.sing(4 * 24, "B4:1 D5 E5 G5 | F#5:2 A5", 80, rng, 4)
    trumpet.sing(4 * 26, THRONE, 86, rng, 4)
    violins.sing(4 * 26, "A4:4 | D5:2 A4:2", 82, rng, 4)
    violins.sing(4 * 28, QUAY + " | " + HOME, 94, rng, 4)
    flute.sing(4 * 28, QUAY + " | " + HOME, 82, rng, 4, up=12)
    horn.sing(4 * 28, "F#4:3 A4:1 | B4:2 G4:2 | D4:2 G4:2 | F#4:4 | A4:4 | D4:2 F#4:2 | E4:2 G4:1 E4 | F#4:4", 78, rng, 4)
    clarinet.sing(4 * 38, "B4:2 A4:1 G4 | F#4:3 r:1", 62, rng, 4)


def bells(rhythm, rng):
    piano = rhythm.voice(0, 0, 122, 60)
    box = rhythm.voice(1, 10, 104, 84)
    tower = rhythm.voice(2, 14, 112, 40)
    drum = rhythm.voice(3, 47, 100, 64)
    # A child at the piano, who knows how it begins.
    piano.pluck(0, QUAY_BROKEN, 80, rng, 4, ring=1.5)
    piano.pluck(0, "D3+A3:4 | E3+B3:4 | G3+D4:4 | r:4", 50, rng, 4)
    box.pluck(4 * 6, "r:2 G5:.5 F#5 E5:1 | r:2 D5:.5 E5 A5:1", 58, rng, 4)
    for bar, line in ((8, "A3:4"), (14, "A4:2 F#4"), (30, "D4:4"), (35, "D4:4")):
        tower.pluck(4 * bar, line, 78, rng, 4, ring=4)
    for bar, v in ((16, 44), (22, 48), (24, 58), (26, 84), (28, 80), (32, 74), (35, 76)):
        drum.pluck(4 * bar, "A2:4" if bar in (22, 24) else "D2:4", v, rng, 4)
    drum.pluck(4 * 25, "r:2 A2:.5 A2 A2 A2", 60, rng, 4)
    drum.pluck(4 * 34, "r:2 A2:1 A2", 70, rng, 4)
    # Somebody has gone to stand at the window. The hands are heard once more, very far away.
    for t, v in ((36, 46), (37, 32)):
        drum.pluck(4 * t, "G2:4", v, rng, 4)
    box.pluck(4 * 38, "B5:1 D6 B5 G5 | A5:4 | r:1 B5 G5 E5 | F#5:4", 58, rng, 4, ring=1)
    piano.pluck(4 * 39, "D3+A3:4 | G2+D3:4 | D3+A3:2 A4:1 B4", 48, rng, 4, ring=1.5)


def light(bed, rng):
    strings = bed.voice(0, 48, 82, 56)
    bass = bed.voice(1, 43, 92, 62)
    harp = bed.voice(2, 46, 92, 78)
    organ = bed.voice(3, 19, 60, 52)
    beside = bed.voice(4, 19, 52, 78)
    for bar, chord in enumerate(chart.split()):
        if 4 <= bar < 16 or 20 <= bar < 36:
            harp.pluck(4 * bar, " ".join(n + ":.5" for n in HARP[chord].split()), 52 + 10 * (bar >= 26), rng, 4, ring=1)
        elif bar >= 38:
            harp.pluck(4 * bar, " ".join(n + ":.5" for n in HARP[chord].split()), 44, rng, 4, ring=1)
    strings.sing(4 * 4, """F#3+A3:4 | F#3+B3:4 | E3+B3:4 | E3+A3:4 | F#3+A3:4 | D3+B3:4 | E3+B3:4 | E3+C#4:4 |
                           D3+A3:4 | D3+B3:4 | F#3+A3:4 | E3+B3:4""", 56, rng, 4)
    bass.sing(4 * 4, """D2:4 | B1:4 | E2:4 | A1:4 | D2:4 | B1:4 | E2:4 | A1:4 | D2:4 | B1:4 | D2:4 | E2:4 |
                        D2:4 | F#2:3 E2:1 | D2:4 | A1:4 | D2:4 | G1:4 | F#2:4 | A2:4 | B2:2 E2:2 | A1:4 |
                        D2:4 | A1:4 | D2:4 | E2:4 | G2:2 G1:2 | F#2:4 | D2:4 | B1:4 | E2:2 A1:2 | D2:4 | G1:8""", 68, rng, 4)
    strings.sing(4 * 20, """F#3+A3:4 | G3+B3:4 | F#3+A3:4 | E3+C#4:4 | E3+B3:4 | F#3+D4:4 |
                            A3+F#4:4 | A3+D4:4 | A3+F#4:4 | B3+E4:4 | B3+D4:4 | A3+D4:4 | A3+F#4:4 | B3+D4:4 |
                            B3+E4:2 A3+E4:2 | A3+F#4:4 | B3+G4:4 | B3+D4:4""", 72, rng, 4)
    # The two heads above the cloud, no longer out of tune.
    beside.bend(4 * 35, 7)
    organ.sing(4 * 36, "G1+G2:7 r:1", 62, rng, 8)
    beside.sing(4 * 36, "G1:7 r:1", 58, rng, 8)
    for i in range(20):
        beside.bend(4 * 36 + i * 0.3, 7 * (1 - i / 19))
    strings.sing(4 * 38, "D4+G4:4 | D4+F#4:4 | D4+G4:4 | A3+F#4:4", 48, rng, 4)
    bass.sing(4 * 38, "D2:8 | D2:7 r:1", 50, rng, 8)


def score():
    melody = Stem("highpass=f=95,equalizer=f=2700:w=1.2:g=-2,lowpass=f=11000", 0.22)
    rhythm = Stem("highpass=f=50,equalizer=f=3000:w=1.2:g=-2,lowpass=f=11500", 0.24)
    bed = Stem("highpass=f=32,equalizer=f=250:w=0.9:g=-2,lowpass=f=8600", 0.18)
    memories(melody, Random(1))
    bells(rhythm, Random(1926))
    light(bed, Random(10))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
