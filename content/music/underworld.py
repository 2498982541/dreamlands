"""Nothing anywhere but blackness. Six quarters to a bar, over a ground that only goes down."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 76, (6, 4), 24
lufs, room, pickup_frames = -24, 6.2, 0
intended = []
NAMES = "C C# D Eb E F F# G Ab A Bb B".split()
KEYS = [0, -2, -4, -6, -8, -10]  # six falls of a whole tone, and one is where one began


def minor(up):
    return " ".join(NAMES[(5 + up + step) % 12] for step in (0, 2, 3, 5, 7, 8, 10))


modes = [(4 * i, minor(up)) for i, up in enumerate(KEYS)]
chart = " ".join(f"{NAMES[(5 + k) % 12]}m {NAMES[k % 12]}m/3 {NAMES[(10 + k) % 12]}m/3 {NAMES[k % 12]}m" for k in KEYS)

GROUND = "F2:6 | Eb2:6 | Db2:6 | C2:6"
# The lament: a third, then a longer drop each time it tries to hold on.
FALL = "Ab4:3 G4:1 F4 C4 | Eb4:4 C4:2 | Db4:3 Bb3:1 Ab3 F3 | G3:5 r:1"
# The ivory flute from the far side of the moon. It fits above, and it is not kind.
IVORY = "C5:3 Eb5:1 C5 Ab4 | G4:2 C5:4 | Bb4:3 Ab4:1 F4 Db4 | Eb4:5 r:1"
SHADE = "F3+C4:6 | G3+C4:6 | F3+Bb3:6 | Eb3+G3:6"
BONES = """r:.5 C5 Ab4 C5 r:1 F4:.5 r Ab4 F4 r:1 | r:1 G4:.5 Eb4 G4 r r:1 C5:.5 G4 r:1 |
           r:.5 Bb4 F4 Bb4 r:1 Db4:.5 r F4 Db4 r:1 | r:1 G4:.5 Eb4 r:2 C4:.5 r r:1"""


def fallers(melody, rng):
    cello = melody.voice(0, 42, 112, 56)
    ivory = melody.voice(1, 73, 88, 88)
    ghost = melody.voice(2, 75, 60, 100)
    bassoon = melody.voice(3, 70, 108, 46)
    viola = melody.voice(4, 41, 92, 74)
    ivory.bend(-1, -11)
    ghost.bend(-1, 17)
    cello.sing(0, FALL, 78, rng, 6)
    ivory.sing(6 * 4, IVORY, 76, rng, 6, up=-2)
    ghost.sing(6 * 4, IVORY, 50, rng, 6, up=-2, loose=0.09)
    bassoon.sing(6 * 8, FALL, 84, rng, 6, up=-4)
    # The fourth fall has lost the tune. It keeps only the places where the tune used to rest.
    viola.sing(6 * 12, "r:5 C4:1 | Eb4:4 r:2 | r:5 F3:1 | G3:4 r:2", 62, rng, 6, up=-6)
    cello.sing(6 * 16, FALL, 88, rng, 6, up=-8)
    ivory.sing(6 * 16, IVORY, 78, rng, 6, up=-8)
    viola.sing(6 * 20, IVORY, 72, rng, 6, up=-10)
    bassoon.sing(6 * 20, "F3:3 G3:1 Ab3 F3 | G3:6 | F3:3 Db3:3 | C3:5 r:1", 66, rng, 6, up=-10)


def bones(rhythm, rng):
    dry = rhythm.voice(0, 13, 92, 34)
    wood = rhythm.voice(1, 12, 96, 96)
    skin = rhythm.voice(2, 47, 104, 64)
    chips = rhythm.voice(9, 0, 88)
    for section, loud in ((2, 70), (4, 58), (5, 44)):
        dry.pluck(24 * section, BONES, loud, rng, 6, up=KEYS[section], loose=0.03)
        wood.pluck(24 * section + 0.25, BONES, loud - 10, rng, 6, up=KEYS[section] - 12, loose=0.05)
        for i in range(34):
            t = 24 * section + rng.uniform(0, 23)
            chips.note(t, rng.choice((75, 76, 77)), 0.2, rng.randint(18, 40))
    # Something with no name goes by under the bones.
    for bar, v in ((1, 44), (5, 52), (9, 56), (12, 72), (15, 60), (17, 58), (21, 46)):
        up = KEYS[bar // 4]
        skin.pluck(6 * bar + 3, "C2:3", v, rng, 6, up=(up + 12 if up < -5 else up))


def depth(bed, rng):
    upper = bed.voice(0, 43, 96, 60)
    lower = bed.voice(1, 43, 96, 66)
    strings = bed.voice(2, 49, 80, 50)
    choir = bed.voice(3, 53, 84, 78)
    # The ground sinks for two minutes. As it leaves by the floor its own octave comes in overhead.
    for section, up in enumerate(KEYS):
        start = 24 * section
        if section < 4:
            lower.sing(start, GROUND, (80, 80, 80, 66)[section], rng, 6, up=up, legato=1)
        if section > 1:
            upper.sing(start, GROUND, (0, 0, 44, 64, 76, 80)[section], rng, 6, up=up + 12, legato=1)
        voice = choir if section in (1, 3) else strings
        voice.sing(start, SHADE, (52, 54, 58, 66, 66, 52)[section], rng, 6, up=up + (12 if section > 3 else 0))
    # Death-fires, very high, seen once from each fall.
    fire = bed.voice(4, 92, 62, 90)
    for section in (0, 2, 5):
        fire.sing(24 * section + 12, "Bb5:6 | G5:6", 46, rng, 6, up=KEYS[section] + (12 if section == 5 else 0))


def score():
    melody = Stem("highpass=f=70,equalizer=f=2400:w=1.2:g=-3,lowpass=f=8800", 0.27)
    rhythm = Stem("highpass=f=45,equalizer=f=1600:w=1.1:g=-3,lowpass=f=7600", 0.3)
    bed = Stem("highpass=f=30,equalizer=f=230:w=0.9:g=-2,lowpass=f=6400", 0.24)
    fallers(melody, Random(13))
    bones(rhythm, Random(66))
    depth(bed, Random(700))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
