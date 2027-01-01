"""From the project root run python -m tools.music.render <theme>."""
import importlib
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory, gettempdir

import numpy as np

FLUIDSYNTH = os.environ.get("FLUIDSYNTH", "fluidsynth")
FONT = Path(os.environ.get("SOUNDFONT", "/usr/share/sounds/sf2/FluidR3_GM.sf2"))
SCRATCH = Path(gettempdir()) / "dreamlands-music"
RATE = 48000
PCM = ["-f", "f32le", "-ar", str(RATE), "-ac", "2"]


def ffmpeg(*args, level="error"):
    return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-loglevel", level,
                           "-filter_threads", "1", "-filter_complex_threads", "1", "-y", *args],
                          check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE if level == "info" else None)


def space(loop, seconds, send):
    """Circular convolution makes even the last reflections part of the next downbeat."""
    rng = np.random.default_rng(73)
    mono = np.fft.rfft(loop.mean(axis=1))
    t = np.arange(round(seconds * RATE)) / RATE
    envelope = np.exp(-7 * t / seconds) * (1 - np.exp(-45 * t / seconds))
    for channel in loop.T:
        noise = rng.standard_normal(len(t)) * envelope
        tail = np.convolve(noise, [1, 3, 4, 3, 1])
        tail /= np.sqrt((tail * tail).sum())
        impulse = np.pad(tail, (round(RATE * 0.021 * seconds), 0))
        wet = np.fft.irfft(mono * np.fft.rfft(impulse, len(loop)), len(loop))
        channel += send * wet


def synthesize(theme, stem, path):
    mid, raw = path.with_suffix(".mid"), path.with_suffix(".raw")
    mid.write_bytes(stem.midi(theme.tempo, theme.meter))
    subprocess.run([FLUIDSYNTH, "-niq", "-R", "0", "-C", "0", "-r", str(RATE),
                    "-T", "raw", "-O", "float", "-F", raw, FONT, mid], check=True)
    filtered = ffmpeg(*PCM, "-i", raw, "-af", stem.eq, "-f", "f32le", "-").stdout
    bar = theme.meter[0] * 4 / theme.meter[1] * 60 / theme.tempo
    start = round(RATE * bar) - theme.pickup_frames
    audio = np.frombuffer(filtered, dtype="f").reshape(-1, 2)[start:]
    n = round(theme.bars * bar * RATE)
    loop = np.zeros((n, 2), dtype="f")
    loop[:len(audio)] = audio[:n]
    tail = audio[n:]
    loop[:len(tail)] += tail
    space(loop, theme.room, stem.wet)
    loop[np.abs(loop) < 1e-8] = 0  # Keep FFT roundoff out of silent Opus frames.
    loop.tofile(path)


def render(name, work):
    theme = importlib.import_module("content.music." + name)
    out = Path("build/music") / name
    out.mkdir(parents=True, exist_ok=True)
    inputs = []
    stems = theme.score()
    for label, stem in stems.items():
        path = work / label
        synthesize(theme, stem, path)
        inputs.extend([*PCM, "-i", path])

    result = ffmpeg(*inputs, "-filter_complex", "amix=inputs=3:normalize=0,ebur128=framelog=verbose",
                    "-f", "f32le", work / "mix", level="info")
    measured = float(re.findall(rb"I:\s+(-?[\d.]+) LUFS", result.stderr)[-1])
    # One constant gain preserves the rests and the additive stem balance.
    gain = f"volume={theme.lufs - measured:.2f}dB"
    for label in [*stems, "mix"]:
        ffmpeg(*PCM, "-i", work / label, "-af", gain, "-c:a", "libopus", "-b:a", "112k", "-bitexact", out / f"{label}.opus")
    ffmpeg(*PCM, "-i", work / "mix", "-af", gain, "-c:a", "libmp3lame", "-b:a", "160k", out / "mix.mp3")
    print(name, measured, "LUFS,", gain)


if __name__ == "__main__":
    with TemporaryDirectory(dir=SCRATCH) as folder:
        render(sys.argv[1], Path(folder))
