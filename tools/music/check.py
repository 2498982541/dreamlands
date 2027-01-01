"""From the project root run python -m tools.music.check <theme>…: what sounds together, bar by bar."""
from collections import defaultdict
import importlib
import sys

NAMES = "C C# D Eb E F F# G Ab A Bb B".split()
DRUMS = 9


def pc(name):
    return ("C D EF G A B".index(name[0]) + name.count("#") - name[1:].count("b")) % 12


def notes(stem):
    """Every note of a stem as (start, end, key, channel, program)."""
    program, struck, out = {}, {}, []
    for t, (status, *data) in stem.timeline():
        kind, channel = status & 0xF0, status & 15
        if kind == 0xC0:
            program[channel] = data[0]
        if kind == 0x90:
            struck[channel, data[0]] = t
        if kind == 0x80:
            out.append((struck.pop((channel, data[0])), t, data[0], channel, program[channel]))
    return out


def check(name, table=True):
    theme = importlib.import_module("content.music." + name)
    bar, second = theme.meter[0], 240 / theme.tempo / theme.meter[1]
    chart = theme.chart.split()
    assert len(chart) == theme.bars, f"{len(chart)} chords for {theme.bars} bars"
    played = [(*n, label) for label, stem in theme.score().items() for n in notes(stem) if n[3] != DRUMS]
    modes = [next(m.split() for first, m in reversed(theme.modes) if b >= first) for b in range(theme.bars)]
    faults = 0
    pairs, who = defaultdict(float), defaultdict(set)
    for i, (a, b, key, channel, program, label) in enumerate(played):
        at = min(theme.bars - 1, max(0, int((a + 0.1) // bar)))
        if key % 12 not in {pc(n) for n in modes[at]}:
            faults += 1
            print(f"  bar {at + 1}: {NAMES[key % 12]} is not in the mode ({label})")
        for c, d, other, _, second_program, _ in played[i + 1:]:
            shared = (min(b, d) - max(a, c)) * second
            if shared > 0.5 and (key - other) % 12 in (1, 11):
                where = max(a, c) + 0.1
                pair = int(where // bar) + 1, *sorted((NAMES[key % 12], NAMES[other % 12]))
                pairs[pair] += shared
                who[pair].add(tuple(sorted((program, second_program))))
    for (at, *pair), shared in sorted(pairs.items()):
        reason = next((why for first, last, two, why in theme.intended
                       if first <= at <= last and {pc(n) for n in two.split()} == {pc(n) for n in pair}), None)
        faults += reason is None
        print(f"  bar {at}: {' against '.join(pair)} for {shared:.1f} s,",
              reason or f"NOT INTENDED {sorted(who[at, *pair])}")
    if table:
        for b, chord in enumerate(chart):
            weight = defaultdict(float)
            for s, e, key, *_ in played:
                weight[key % 12] += max(0, min(e, (b + 1) * bar) - max(s, b * bar))
            low = min((key for s, e, key, *_ in played if s < (b + 0.6) * bar and e > b * bar + 0.2), default=0)
            heard = " ".join(NAMES[k] for k, w in sorted(weight.items(), key=lambda x: -x[1]) if w > 0.12 * bar)
            print(f"  {b + 1:3} {chord:10} bass {NAMES[low % 12]:3} heard {heard}")
    print(name, f"{theme.bars * bar * second:.1f} s,", len(played), "notes,", faults, "faults")
    return faults


if __name__ == "__main__":
    raise SystemExit(sum(check(name) for name in sys.argv[1:]) > 0)
