"""From the project root run python -m tools.ambience.render [name…]: the twelve shared fields,
the sound of each place and the calls of single scenes."""
from pathlib import Path
import re
import subprocess
import sys

import numpy as np

from content.ambience import field, kit

RATE = field.rate
FIELDS = "breeze mountain waste surf harbour bronze silver torrent drip ravens wings monolith".split()


def table(name, columns):
    rows = [line.split("|", columns) for line in Path(f"content/ambience/{name}.txt").read_text().splitlines() if line[0] != "#"]
    return {row[0].strip(): row[1:] for row in rows}


PLACES, SCENES = table("places", 1), table("scenes", 3)


def master(audio, path, bits, target=-30, ceiling=0.45, momentary=False):
    command = ["ffmpeg", "-hide_banner", "-nostats", "-y", "-filter_threads", "1",
               "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-"]

    def process(x, *args):
        return subprocess.run([*command, *args], input=x.astype("f").tobytes(), capture_output=True, check=True).stderr

    def loudness(x):
        log = process(x, "-af", "ebur128=framelog=" + ("info" if momentary else "verbose"), "-f", "null", "-")
        return max(map(float, re.findall(rb"M:\s*(-?[\d.]+)", log))) if momentary else float(re.findall(rb"I:\s+(-?[\d.]+) LUFS", log)[-1])

    audio = audio / np.abs(audio).max()
    for _ in range(3):  # a struck stone may stand 24 dB above the floor of its place, no more
        audio = audio * 10 ** ((target - loudness(audio)) / 20)
        audio = ceiling * np.tanh(audio / ceiling)
    process(audio, "-c:a", "libopus", "-b:a", bits, "-bitexact", path)
    print(path.stem, f"{loudness(audio):.1f} LUFS, peak {20 * np.log10(np.abs(audio).max()):.1f} dBFS", flush=True)


def scene(name):
    """The takes stand one after another in slots of equal length, each as loud at its loudest."""
    _, plan, layers = SCENES[name]
    kind, *numbers = plan.split()
    if kind == "loop":
        return kit.scene(name, layers, float(numbers[0]))
    takes, seconds = int(numbers[0]), float(numbers[1])
    slots = []
    for take in range(takes):
        x = kit.scene(name, layers, seconds, take)
        n = round(RATE * min(0.25, seconds * 0.2))
        x[-n:] *= np.linspace(1, 0, n) ** 2
        slots.append(x / np.sqrt(np.convolve(x * x, np.ones(9600) / 9600, "valid")[::480].max()))
    return np.concatenate(slots)


if __name__ == "__main__":
    folder = Path("build/ambience")
    for part in ("places", "scenes"):
        (folder / part).mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or [*FIELDS, *PLACES, *SCENES]:
        if name in FIELDS:
            master(field.render(name), folder / (name + ".opus"), "72k")
        elif name in PLACES:
            master(kit.scene(name, PLACES[name][0]), folder / "places" / (name + ".opus"), "56k")
        else:
            call = "call" in SCENES[name][1].split()
            master(scene(name), folder / "scenes" / (name + ".opus"), "64k", -24, 0.7, call)
