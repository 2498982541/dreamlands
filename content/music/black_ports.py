"""Three banks of oars. Five quarters to a bar, and no hand that is ever early or late."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 108, (5, 4), 42
lufs, room, pickup_frames = -24, 2.3, 1200
modes = [(0, "E F G A B C D")]
intended = [
    (1, 42, "E F", "the stench under the quay: F leans on the rowers' E and never moves off it"),
    (3, 42, "B C", "the third step of the tune drags across its own bass"),
]
chart = """
E5  E5
Em  Am  G   Em  C   Am  Dm  Em
Em  Am  G   Em  C   Am  Dm  Em
Am  Em  F   Em  F   Am  G   Am
F/E F/E E5  E5  F/E F/E
Em  Am  G   Em  C   Am  Dm  Em
E5  -"""

# A stroke, a hitch, a stroke. It comes back to E as a hull comes back to its berth.
GALLEY = "E4:1.5 F4:.5 E4:1 B3 D4 | C4:2 B3:1 A3:2 | G3:1.5 A3:.5 B3:1 D4 C4 | B3:5"
WATCHED = "G4:1.5 A4:.5 G4:1 E4 F4 | E4:2 D4:1 C4:2 | D4:1.5 E4:.5 F4:1 E4 D4 | E4:5"
# What they sing in the taverns, a little too loudly, with their backs to the harbour.
TAVERN = """A4:1 C5 B4:.5 A4 E4:2 | G4:1 B4 A4:.5 G4 E4:2 | F4:1 A4 C5 D5:.5 C5 A4:1 | B4:4 r:1 |
            F5:1 E5 D5:.5 C5 A4:2 | C5:1 E5 D5:.5 C5 A4:2 | B4:1 D5 C5:.5 B4 G4:2 | A4:4 r:1"""
# The third bank, the tavern's harmony, and the first tune heard above all of it.
OVER = """r:3 B4:2 | E4:3 A4:1 C5 | B4:3 G4:2 | G4:4 r:1 | r:3 C5:1 B4 | A4:3 E4:2 | F4:3 A4:2 | G4:5"""

ROOT = {"E": "E2", "A": "A1", "G": "G1", "C": "C2", "D": "D2", "F": "F1"}


def quay(melody, rng):
    bassoon = melody.voice(0, 70, 112, 52)
    english = melody.voice(1, 69, 92, 78)
    squeeze = melody.voice(2, 21, 122, 88)
    clarinet = melody.voice(3, 71, 112, 74)
    bassoon.sing(5 * 2, GALLEY + " | " + WATCHED.replace("4", "3"), 86, rng, 5)
    bassoon.sing(5 * 10, GALLEY, 88, rng, 5)
    english.sing(5 * 14, WATCHED, 86, rng, 5)
    bassoon.sing(5 * 14, "C3:3 E3:2 | A2:3 C3:2 | D3:3 F3:2 | E3:5", 72, rng, 5)
    squeeze.sing(5 * 18, TAVERN, 98, rng, 5, legato=0.9)
    # One of them comes ashore.
    clarinet.sing(5 * 26, "r:2 C4:1 B3 A3 | F3:5 | r:2 E3:1 G3 F3 | E3:5 | r:2 C4:1 B3 A3 | F3:4 r:1", 76, rng, 5)
    bassoon.sing(5 * 32, GALLEY + " | " + WATCHED.replace("4", "3"), 92, rng, 5)
    english.sing(5 * 32, OVER, 80, rng, 5)
    # The tune gets as far as its hitch.
    bassoon.sing(5 * 40, "E3:1.5 F3:.5 r:3", 84, rng, 5)


def oars(rhythm):
    first = rhythm.voice(0, 47, 98, 64)
    second = rhythm.voice(1, 45, 100, 40)
    third = rhythm.voice(2, 45, 92, 88)
    drum = rhythm.voice(9, 0, 80)
    chords = chart.split()
    for bar, chord in enumerate(chords):
        if chord == "-":
            continue  # they stop together, and nobody comes ashore
        t = 5 * bar
        full = 10 <= bar < 26 or bar >= 32
        for beat, touch in ((0, 78), (3, 66)):
            first.note(t + beat, 40, 0.8, touch)
            drum.note(t + beat, 41, 0.5, touch - 30)
        for beat in (1, 2, 4):
            second.note(t + beat, 47, 0.4, 70)
        for beat in (0.5, 1.5, 2.5, 3.5, 4.5) if full else (2.5, 4.5):
            third.note(t + beat, 53 if beat == 4.5 else 52, 0.3, 62)
        if bar >= 32 or 18 <= bar < 26:
            for beat in (1, 2, 4):
                drum.note(t + beat, 77, 0.3, 36)


def water(bed, rng):
    bass = bed.voice(0, 43, 100, 62)
    low = bed.voice(1, 48, 80, 58)
    guitar = bed.voice(2, 24, 88, 36)
    ruby = bed.voice(3, 8, 66, 92)
    chords = chart.split()
    bass.sing(0, "E2:5 | E2:5", 66, rng, 5)
    for start in (2, 10, 32):
        bass.sing(5 * start, """E2:5 | A1:3 C2:2 | G1:3 B1:2 | E2:3 D2:2 | C2:3 B1:2 | A1:5 | D2:3 F2:2 | E2:5""", 74, rng, 5)
        low.sing(5 * start, """G3+B3:5 | E3+A3:5 | D3+G3:3 D3+B3:2 | E3+G3:5 |
                               E3+G3:5 | E3+A3:5 | F3+A3:3 D3+A3:2 | E3+B3:5""", 58 if start == 2 else 66, rng, 5)
    for bar in range(18, 26):
        chord = chords[bar]
        a, b, c = {"Am": ("A2", "E3+A3", "C4+E4"), "Em": ("E2", "E3+G3", "B3+E4"),
                   "F": ("F2", "F3+A3", "C4+F4"), "G": ("G2", "D3+G3", "B3+D4")}[chord]
        guitar.pluck(5 * bar, f"{a}:1 {b}:.5 {c} {b}:1 {a}:1 {c}:1", 74, rng, 5)
    bass.sing(5 * 18, "A1:3 E2:2 | E2:5 | F2:3 C2:2 | E2:5 | F2:3 A1:2 | A1:5 | G1:3 D2:2 | A1:5", 68, rng, 5)
    # A single hollowed ruby, turned in lamplight.
    low.sing(5 * 26, "A3+C4:5 | A3+C4:5 | B3:5 | B3:5 | A3+C4:5 | A3+C4:4 r:1", 56, rng, 5)
    bass.sing(5 * 26, "E1+E2:10 | E1+E2:10 | E1+F2:5 | E1+F2:4 r:1", 72, rng, 5)
    for bar, line in ((26, "r:3 C6:.5 F6 A5:1"), (28, "r:3 B5:.5 E6 G5:1"), (30, "r:3 C6:.5 F6 A5:1")):
        ruby.pluck(5 * bar, line, 58, rng, 5, ring=2)
    bass.sing(5 * 40, "E2:4 r:1", 66, rng, 5)


def score():
    melody = Stem("highpass=f=80,equalizer=f=2400:w=1.2:g=-3,lowpass=f=9000", 0.17)
    rhythm = Stem("highpass=f=45,equalizer=f=1800:w=1.2:g=-2,lowpass=f=7600", 0.18)
    bed = Stem("highpass=f=30,equalizer=f=230:w=0.9:g=-2,lowpass=f=6800", 0.16)
    quay(melody, Random(33))
    oars(rhythm)
    water(bed, Random(4))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
