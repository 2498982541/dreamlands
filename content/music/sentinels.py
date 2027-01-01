"""The hands above the cloud. One quarter note is one second."""
from tools.music.score import Stem

tempo, meter, bars = 60, (3, 4), 30
lufs, room, pickup_frames = -26, 6.8, 0


def swell(voice, key, velocity, points):
    start = points[0][0]
    voice.expression(start, 0)
    voice.note(start, key, points[-1][0] - start, velocity)
    for (t, a), (end, b) in zip(points, points[1:]):
        for i in range(1, abs(b - a) + 1):
            u = i / abs(b - a)
            voice.expression(t + (end - t) * u, a + (b - a) * u)


def score():
    bed = Stem("highpass=f=29,asplit[l][h];[l]bass=f=60:g=7,lowpass=f=135,lowpass=f=160[low];"
               # Overtones of the pedals, so the theme also exists on laptop speakers.
               "[h]volume=18dB,asoftclip=type=tanh,highpass=f=140,highpass=f=140,lowpass=f=420,volume=-17dB[over];"
               "[low][over]amix=inputs=2:normalize=0", 0.15)
    left = bed.voice(0, 19, 108, 52)
    right = bed.voice(1, 19, 95, 77)
    # The second head is almost, but never quite, in unison with the first.
    for start, height, cents in [(2, 99, 6), (32, 112, -4), (63.5, 92, 9)]:
        right.bend(start, cents)
        swell(left, 31, height, [(start, 0), (start + 5, 95), (start + 11, 110),
                                 (start + 15, 79), (start + 19, 0)])
        swell(right, 31, height, [(start + 1.8, 0), (start + 7, 104),
                                  (start + 12, 91), (start + 17.5, 0)])

    stone = Stem("firequalizer=gain_entry='entry(0,-25);entry(70,0);entry(155,0);"
                 "entry(270,-9);entry(1200,-12);entry(2800,-14);entry(4300,-6);entry(10500,-32)',volume=3dB", 1.25)
    rock = stone.voice(0, 47, 89, 88)
    crown = stone.voice(1, 14, 100, 37)
    for t, touch in [(13.72, 60), (43.08, 51), (68.65, 43)]:
        rock.note(t, 43, 2.6, touch)
        crown.note(t + 0.086, 67, 4.7, touch + 4)

    air = Stem("firequalizer=gain_entry='entry(0,-42);entry(65,0);entry(130,-3);"
               "entry(230,-16);entry(900,-13);entry(2800,-15);entry(3900,-3);entry(8100,-11);entry(16000,-50)',volume=12dB", 0.49)
    far = air.voice(0, 122, 92, 28)
    near = air.voice(1, 122, 86, 96)
    for t, level in [(8.3, 55), (36, 63), (74.7, 59), (87.1, 49)]:
        swell(far, 44, level, [(t, 0), (t + 2.7, 95), (t + 7.5, 0)])
        swell(near, 67, level, [(t + 1, 0), (t + 3.8, 96), (t + 6.3, 0)])
    return {"rhythm": stone, "melody": air, "bed": bed}
