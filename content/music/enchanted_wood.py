"""The fluttering behind. Seven eighths to a bar, 2 + 2 + 3."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 98, (7, 8), 56
lufs, room, pickup_frames = -24, 2.6, 0
modes = [(0, "E F# G A B C D"), (40, "E F G A B C D"), (42, "E F# G A B C D")]
intended = [(first, first, "B C", "the same walk over new ground: its first step leans on C") for first in (7, 15, 47)]
chart = """
Em  Em  C   D     Em  Bm  C   D     Am  Em  Bm  C
Em  Bm  C   D     Am  Em  Am6 Em
G   D   Em  C     Bm  G   Am  D
G   D   Em  C     Bm  G   Am  D
E5  E5  C   C     F   F   E5  -
Em  Bm  C   D     Am  Em  Bm  C
E5  E5  E5  E5"""

# A step, a stumble, and the note one stands still on. The clarinet walks.
WALK = "B4:2 A4:1 F#4 G4:3 | E4:2 F#4 B3:3 | B4:2 A4:1 F#4 G4:3 | A4:2 B4 F#4:3"
ON = "E5:2 D5:1 B4 C5:3 | A4:2 B4 G4:3 | F#4:2 G4:1 A4 B4:3 | E4:6 r:1"
HOME = "E5:2 D5:1 B4 C5:3 | A4:2 B4 G4:3 | F#4:2 E4:1 C4 A3:3 | B3:6 r:1"
# The council in the great tree: the walk upside down, in G.
COUNCIL = """G4:2 A4:1 C5 B4:3 | D5:2 C5 A4:3 | B4:2 C5:1 E5 D5:3 | G5:2 F#5:1 E5:4 |
             D5:2 E5:1 G5 F#5:3 | E5:2 D5 B4:3 | C5:2 B4:1 A4 E4:3 | F#4:4 A4:3"""
UNDER = """B3:4 G4:3 | F#4:7 | G4:4 B4:3 | C5:4 G4:3 | F#4:4 D4:3 | G4:7 | E4:4 C4:3 | D4:7"""

BASS = {
    "walk": "E2:4 B2:3 | D2:4 F#2:3 | C2:4 G2:3 | D2:4 A2:3 | A2:4 E2:3 | G2:4 B2:3 | B2:4 F#2:3 | C2:4 E2:3",
    "home": "E2:4 B2:3 | D2:4 F#2:3 | C2:4 G2:3 | D2:4 A2:3 | A2:4 E2:3 | G2:4 B2:3 | F#2:4 A2:3 | E2:4 B2:3",
    "council": "G2:4 D3:3 | F#2:4 A2:3 | E2:4 B2:3 | C2:4 E2:3 | B1:4 F#2:3 | G2:4 B2:3 | A2:4 E2:3 | D2:4 F#2:3",
}
# Two inner voices that move by step while the bass strides.
INNER = {
    "walk": """G3+B3:7 | F#3+B3:7 | E3+G3:4 E3+C4:3 | F#3+A3:4 D3+A3:3 |
               E3+A3:4 E3+C4:3 | E3+B3:7 | D3+B3:4 F#3+B3:3 | E3+G3:7""",
    "home": """G3+B3:7 | F#3+B3:7 | E3+G3:4 E3+C4:3 | F#3+A3:4 D3+A3:3 |
               E3+A3:4 E3+C4:3 | E3+B3:7 | C3+A3:4 E3+A3:3 | E3+G3:7""",
    "council": """D3+B3:7 | D3+A3:4 F#3+A3:3 | G3+B3:7 | G3+C4:4 E3+C4:3 |
                  F#3+B3:7 | D3+B3:7 | E3+C4:4 C3+A3:3 | D3+A3:7""",
}


def flutter(voice, bar, key, rng, at=4.2, strokes=5):
    """Something stirs in the dark when the walker stops, and is still a moment too late. It only swells:
    separate strokes here are heard as hammering."""
    t, long = 7 * bar + at + rng.uniform(-0.03, 0.03), 0.42 * strokes
    voice.note(t, key - 12, long + 0.3, 96)
    voice.note(t + 0.72, key - 5, long - 0.6, 78)
    for i in range(5):  # it comes in from nothing
        voice.expression(t + 0.07 * i - 0.02, 24 + 24 * i)
    for i in range(strokes):
        if i:
            voice.expression(t + 0.42 * i, 127 - 9 * i)
        voice.expression(t + 0.42 * i + 0.21, 82 - 8 * i)
    voice.expression(t + long + 0.3, 36)


def walker(melody, rng):
    clarinet = melody.voice(0, 71, 104, 70)
    flute = melody.voice(1, 73, 100, 44)
    bassoon = melody.voice(2, 70, 104, 60)
    clarinet.sing(7 * 4, WALK + " | " + ON, 84, rng, 7)
    clarinet.sing(7 * 12, WALK + " | " + HOME, 88, rng, 7)
    flute.sing(7 * 20, COUNCIL, 78, rng, 7)
    flute.sing(7 * 28, COUNCIL, 86, rng, 7)
    clarinet.sing(7 * 28, UNDER, 74, rng, 7)
    # The slab with the iron ring: the walk at half its pace, two octaves down, then nobody breathes.
    bassoon.sing(7 * 36, "B2:7 | A2:4 F#2:3 | G2:7 | E2:7 | A2:4 C3:3 | F2:7 | E2:6 r:1", 80, rng, 7)
    clarinet.sing(7 * 44, WALK + " | " + ON, 86, rng, 7)
    flute.sing(7 * 44, "r:4 E5:3 | D5:7 | r:4 C5:3 | A4:4 D5:3 | r:4 A5:3 | G5:4 E5:3 | D5:4 F#5:3 | G5:7", 66, rng, 7)
    # Home is one note away. The walker does not take the last step; it is taken for him.
    clarinet.sing(7 * 52, "B4:2 A4:1 F#4 G4:3 | E4:2 F#4:2 r:3", 74, rng, 7)


def followers(rhythm, rng):
    bark = rhythm.voice(0, 44, 127, 24)
    breath = rhythm.voice(1, 75, 124, 100)
    drum = rhythm.voice(9, 0, 84)
    roots = {"E": 64, "B": 59, "C": 60, "D": 62, "A": 57, "G": 67, "F": 65}
    # Half as many flutters, spaced irregularly so no steady rustle pulses through the wood.
    bark_bars = {1, 6, 9, 14, 17, 23, 27, 31, 35, 45, 49}
    breath_bars = {0, 4, 7, 11, 16, 20, 25, 29, 34, 40, 46}
    for bar, chord in enumerate(chart.split()):
        if bar >= 52 or chord == "-":
            continue
        if bar not in bark_bars and bar not in breath_bars:
            continue
        key = roots[chord[0]]
        ahead = 44 <= bar < 52  # by now they are in front
        is_bark = bar in bark_bars
        strokes = rng.choice((3, 4))
        at = rng.uniform(0.8, 2.5) if ahead and is_bark else rng.uniform(2.5, 4.7 - 0.3 * (strokes - 3))
        flutter(bark if is_bark else breath, bar, key + 12 * (bar in (1, 17, 45)), rng,
                at=at, strokes=strokes)
    # Something large turns over under the slab, twice.
    drum.note(7 * 38 + 0.1, 41, 2, 58)
    drum.note(7 * 42 + 3.6, 41, 2, 44)
    # One of them finishes the tune.
    breath.expression(7 * 53 + 4.3, 100)
    breath.note(7 * 53 + 4.3, 59, 1.4, 70)
    flutter(breath, 54, 59, rng, at=2.1, strokes=4)
    flutter(bark, 55, 71, rng, at=3.7, strokes=3)


def undergrowth(bed, rng):
    bass = bed.voice(0, 32, 98, 64)
    strings = bed.voice(1, 48, 74, 50)
    harp = bed.voice(2, 46, 82, 90)
    low = bed.voice(3, 43, 88, 58)
    bass.pluck(0, "E2:4 B2:3 | E2:4 D2:3 | C2:4 G2:3 | D2:4 F#2:3", 78, rng, 7, ring=3)
    harp.pluck(0, "E4:1 B4 G4 E4 B3:3 | r:7 | C4:1 G4 E4 C4 G3:3 | D4:1 A4 F#4 D4 A3:3", 60, rng, 7, ring=4)
    for start, name, loud in ((4, "walk", 66), (12, "home", 70), (20, "council", 64), (28, "council", 74), (44, "walk", 72)):
        bass.pluck(7 * start, BASS[name], loud + 14, rng, 7, ring=3)
        strings.sing(7 * start, INNER[name], loud, rng, 7, legato=0.99)
    # Phosphorescence, only where the fungi crowd the old stones.
    glow = {"G": "D5:1 G5 B5 G5 D6:3", "D": "D5:1 F#5 A5 F#5 D6:3", "E": "E5:1 G5 B5 G5 E6:3",
            "C": "C5:1 E5 G5 E5 C6:3", "B": "B4:1 D5 F#5 D5 B5:3", "A": "A4:1 C5 E5 C5 A5:3"}
    for bar in range(20, 36):
        if bar < 28 and bar % 2:
            continue
        harp.pluck(7 * bar, glow[chart.split()[bar][0]], 48, rng, 7, ring=4)
    low.sing(7 * 36, "E1+E2:7 | E1+E2:7 | C2:7 | C2:7 | F1+F2:7 | F1+F2:7 | E1+E2:6 r:1", 74, rng, 7, legato=0.99)
    strings.sing(7 * 36, "B3:14 G3:14 A3:7 C4:7 | B3:6 r:1", 54, rng, 7)
    low.sing(7 * 52, "E2:14 B1+E2:12 r:2", 62, rng, 7)


def score():
    melody = Stem("highpass=f=90,equalizer=f=2600:w=1.2:g=-2,lowpass=f=10500", 0.17)
    rhythm = Stem("highpass=f=60,equalizer=f=1100:w=1:g=-2,lowpass=f=9000,volume=-3dB", 0.2)
    bed = Stem("highpass=f=34,equalizer=f=260:w=0.9:g=-2,lowpass=f=7600", 0.16)
    walker(melody, Random(3))
    followers(rhythm, Random(11))
    undergrowth(bed, Random(5))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
