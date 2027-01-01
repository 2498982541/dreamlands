"""The fruit on the quay. Six eighths to a bar."""
from random import Random
from tools.music.score import Stem

tempo, meter, bars = 144, (6, 8), 72
lufs, room, pickup_frames = -20, 1.55, 4314  # join inside the last A, clear of the drum attack

# Capitals start at middle C, lower case an octave up. All Fs are sharp.
PITCH = dict(zip("DEFGABcdefga", (62, 64, 66, 67, 69, 71, 72, 74, 76, 78, 79, 81)))
# Bass, alternate bass, then the four courses from low to high.
VOICINGS = {
    "D": (38, 45, 50, 57, 62, 66),
    "A": (33, 38, 50, 57, 62, 66),  # D/A
    "G": (43, 38, 55, 59, 62, 67),
    "E": (40, 47, 52, 59, 62, 67),
    "m": (33, 40, 52, 57, 60, 64),
    "O": (33, 40, 52, 57, 64, 69),
    "C": (36, 43, 55, 60, 64, 67),
    "S": (38, 45, 50, 57, 62, 69),
}
# Each character occupies an eighth. A dash holds the preceding pitch.
CALL = "DEGADGAD"
ANSWER = "OGEmGDED"
LINES = [
    (CALL,   "d-AB-d e-dB-A G-AB-d A--..A d-AB-d g-ed-B A-FE-F D---.A"),
    (ANSWER, "c--BAE G-AB-- A-GE-D E--.GA B-dg-e d-BA-F G-EB-A D---.A"),
    (CALL,   "d-AB-d e-dBAG G-dB-G A---FA d-ABde g--edB A-FDEF D--.EA"),
    (ANSWER, "c--BAE G-AB-d e-dBG- A--.GA B-dg-e d-fA-F G-EBAG D---.A"),
    ("ECSDECGG", "e----d c--G-- A--d-e f----. g--e-d c---Gc d--B-A G----."),
    ("GEmmGESX", "B--d-g e----d c--A-G E----. G--B-d e--g-e d----. d-----"),
    (CALL,   "d-AB-d e-dB-A G-AB-d A-.AFA d-ABde g-ed-B A-FE-F D--.FA"),
    (ANSWER, "c--BAG G-AB-d e-dB-G A--.GA B-dg-a f-ed-A G-EBAG D--.FA"),
    (CALL,   "d-AB-d e-dB-A G-AB-d A---.A d-fd-A B-dBG- A-FE-F D---.A"),
]


def tune(melody, lines, rng):
    flute = melody.voice(0, 73, 109, 59)
    hammer = melody.voice(1, 15, 111, 82)
    lute = melody.voice(2, 24, 80, 45)
    bells = melody.voice(3, 9, 73, 77)
    hammer.bend(0, -3)
    for bar, line in enumerate(lines):
        sailing = 32 <= bar < 48
        plucked = 8 <= bar < 12 or 16 <= bar < 24 or 50 <= bar < 52 or 64 <= bar < 68
        for i, letter in enumerate(line):
            if letter in ".-":
                continue
            t = 6 * bar + i + rng.uniform(-0.034, 0.034)
            pitch = PITCH[letter]
            tail = line[i + 1:]
            count = 1 + len(tail) - len(tail.lstrip("-"))
            length = count - (0.3 if count > 2 else rng.uniform(0.11, 0.23))
            v = (88, 74, 73, 83, 71, 78)[i] + rng.randint(-4, 4)
            if not plucked or (bar % 4 == 3 and i >= 4):
                # Tongue, then open the note up a little and let the air run out.
                flute.bend(t, rng.randint(-16, -5))
                flute.bend(t + 0.23, rng.randint(-3, 4))
                flute.expression(t, 94 if sailing else 107)
                flute.note(t, pitch, length, v - 10 if sailing else v)
                crest = (113, 109, 115, 105)[bar % 4]
                flute.expression(t + 0.28, crest)
                if count >= 2:
                    for step in range(1, 10):
                        flute.expression(t + length * (0.5 + step / 20), crest - 3 * step)
                    flute.bend(t + length * 0.91, -8)
            if plucked:
                lute.note(t + 0.052, pitch - 12, length, v + 4)
                hammer.note(t, pitch, 0.42, v + 9)
                if count >= 2:
                    hammer.note(t + rng.uniform(0.46, 0.55), pitch, 0.36, v - 12)
            elif not sailing and (i == 0 or (i == 3 and bar >= 24) or bar in (5, 13, 53, 60, 61)):
                hammer.note(t + 0.04, pitch, length, v - 2)
            if i == 0 and bar in (0, 5, 12, 21, 28, 36, 40, 47, 48, 53, 61, 68):
                bells.note(t + 0.07, pitch + 12, 2.7, rng.randint(55, 67))


def strings(bed, chords, rng):
    bass = bed.voice(0, 32, 94)
    gut = bed.voice(1, 24, 85, 40)
    harp = bed.voice(2, 46, 87, 86)
    gut.bend(0, 3)
    for bar, chord in enumerate(chords):
        t = bar * 6
        if chord == "X":
            # The oars stop. Keep D in the air over Bb major seven with a raised fourth.
            bass.note(t, 34, 4.6, 66)
            for i, key in enumerate((53, 57, 62, 76)):
                harp.note(t + 0.048 * i, key, 5.1, 78 - i * 3)
            continue

        root, alternate, low, middle, high, top = VOICINGS[chord]
        sailing = 32 <= bar < 47
        weight = (81, 74, 76, 72)[bar % 4] + rng.randint(-4, 4)
        bass.note(t + rng.uniform(-0.03, 0.03), root, 4.5 if sailing else 2.1, weight)
        if sailing:
            # Three pairs against two long beats as the hull lifts.
            order = (low, middle, high, top, high, middle)
            for i, key in enumerate(order):
                harp.note(t + i + rng.uniform(-0.04, 0.04), key, min(1.84, 5.88 - i),
                          rng.randint(61, 67) + (9 if i % 2 == 0 else 0))
            continue

        bass.note(t + rng.uniform(2.93, 3.01), alternate if bar % 4 != 3 else root, 1.43, weight - 9)
        gut.note(t + 0.04, low, 1.52, weight)
        brushes = ((2, 5), (2, 4.5), (1.5, 4), (2, 5))
        for beat in brushes[bar % 4]:
            brush = t + beat + rng.uniform(-0.06, 0.035)
            gut.note(brush, middle, 0.65, rng.randint(63, 73))
            gut.note(brush + 0.067, high, 0.62, rng.randint(65, 76))

        if bar % 4 == 3:
            for i, key in enumerate((middle, high, top, middle)):
                harp.note(t + 2 + i + rng.uniform(-0.04, 0.04), key, 0.86, 71 - i * 3)
        else:
            harp.note(t + rng.uniform(0.94, 1.05), high, 1.7, rng.randint(61, 68))
            harp.note(t + rng.uniform(3, 3.08), top, 1.46, rng.randint(65, 74))


def hands(rhythm, rng):
    drum = rhythm.voice(9, 0, 99)
    # Open palm, heel, rim, two fingertips. Lowercase strokes are ghosts.
    skin = {"D": (63, 93), "K": (62, 91), "R": (60, 83), "B": (61, 88), "T": (64, 85)}
    grooves = (
        "D..kB.K..rB.", "D.r.K.B..kRr", "D..bR.K.B..k", "D..r..K.BkR.",
        "D..kk.B.r.K.", "D.B..rK..bR.", "D..kB.D.K.rk", "D...R.BkR.Bk",
    )
    for bar in range(bars):
        if bar == 47:
            continue
        quiet = 32 <= bar < 44
        pattern = grooves[(bar + 2 * (bar // 8)) % 8]
        if bar % 8 == 7:
            pattern = "D...K.BkR.Br" if bar != 71 else "D..bK.R....."
        if quiet:
            pattern = "T.....b....." if bar % 2 else "D..........."
        if bar == 46:
            pattern = "D...k......."
        for i, stroke in enumerate(pattern):
            if stroke == ".":
                continue
            key, v = skin[stroke.upper()]
            delay = (0.0, 0.035, 0.026, -0.024, 0.018, -0.018)[i // 2]
            t = bar * 6 + i / 2 + delay + rng.uniform(-0.042, 0.042)
            drum.note(t, key, 0.31, v + rng.randint(-6, 6) - 26 * stroke.islower() - 19 * quiet)

        if quiet or bar == 46:
            continue
        for i, weight in enumerate((66, 47, 55, 74, 48, 60)):
            if (bar == 71 and i >= 4) or (i == 1 and bar % 2):
                continue
            key = 54 if i == 3 and bar % 4 in (1, 3) else 82
            drum.note(bar * 6 + i + rng.uniform(-0.07, 0.035), key, 0.4, weight + rng.randint(-5, 5))


def score():
    melody = Stem("highpass=f=140,equalizer=f=2600:w=1.3:g=-2,lowpass=f=11600", 0.13)
    rhythm = Stem("highpass=f=95,equalizer=f=9200:w=1:g=-3,lowpass=f=13200", 0.075)
    bed = Stem("highpass=f=44,equalizer=f=250:w=0.9:g=-2,lowpass=f=8200", 0.095)
    tune(melody, [line for _, phrase in LINES for line in phrase.split()], Random(70))
    strings(bed, "".join(chords for chords, _ in LINES), Random(80))
    hands(rhythm, Random(7))
    return {"rhythm": rhythm, "melody": melody, "bed": bed}
