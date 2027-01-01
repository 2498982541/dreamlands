"""Speak passages in English. Usage: speak.py <out dir> [--tone name...] [--only passage id...]
Writes <id>.opus and cues.json: {id: {seconds, cues}}, cues = start second of each line.
A passage's `tone` names an entry of content/voices.json; --tone overrides it for auditions.
Needs kokoro-onnx; KOKORO points at the folder with kokoro-v1.0.onnx and voices-v1.0.bin."""
import argparse, hashlib, json, os, re, subprocess
from pathlib import Path
import numpy as np
from kokoro_onnx import Kokoro

RATE = 24000
root = Path(__file__).resolve().parents[2]
model = Path(os.environ["KOKORO"])
args = argparse.ArgumentParser()
args.add_argument("out", type=Path)
args.add_argument("--tone", nargs="*")
args.add_argument("--only", nargs="*")
args = args.parse_args()
kokoro = Kokoro(str(model / "kokoro-v1.0.onnx"), str(model / "voices-v1.0.bin"))
names = json.loads((root / "content/pronunciation.json").read_text())
tones = json.loads((root / "content/voices.json").read_text())
split = re.compile("(" + "|".join(sorted(map(re.escape, names), key=len, reverse=True)) + ")")

def phonemes(text):
    parts = [names[p] if p in names else kokoro.tokenizer.phonemize(p, "en-gb") if re.search(r"\w", p) else p.strip()
             for p in split.split(text)]
    return re.sub(r"\s+([,.;:])", r"\1", " ".join(filter(None, parts)))

def speak(line, tone):
    """Clean speech, cached beside the model because synthesis is the slow part."""
    key = hashlib.sha1(json.dumps([phonemes(line), tone["blend"], tone["speed"]]).encode()).hexdigest()
    cached = model / "cache" / f"{key}.npy"
    if not cached.exists():
        cached.parent.mkdir(exist_ok=True)
        style = sum(kokoro.get_voice_style(v) * w for v, w in tone["blend"].items())
        np.save(cached, kokoro.create(phonemes(line), voice=style, speed=tone["speed"], is_phonemes=True)[0])
    return np.load(cached)

def smooth_noise(n, hz, seed):
    """Unit-variance noise band-limited to `hz`."""
    rng = np.random.default_rng(seed)
    points = rng.normal(size=int(n / RATE * hz * 2) + 4)
    return np.interp(np.arange(n) * hz * 2 / RATE, np.arange(len(points)), points)

def age(pcm, tone):
    """An old throat: slow uneven tremor and a rough edge on loud sounds."""
    tremor = 1 + tone["tremor"] * np.sin(2 * np.pi * np.cumsum(4.6 + 0.8 * smooth_noise(len(pcm), 1, 1)) / RATE)
    rough = 1 + tone["rough"] * np.clip(smooth_noise(len(pcm), 42, 2), -2, 2)
    return pcm * tremor * rough

def hall(pcm):
    """The same voice in a dark stone room, 2.6 s, without the direct sound."""
    n = int(2.6 * RATE)
    tail = np.random.default_rng(3).normal(size=n) * np.exp(-np.arange(n) / RATE * 2.3)
    f = np.fft.rfftfreq(n, 1 / RATE)
    tail = np.fft.irfft(np.fft.rfft(tail) / (1 + (f / 1100) ** 2) * (f > 90), n)
    tail /= np.sqrt((tail ** 2).sum())
    size = len(pcm) + n
    wet = np.fft.irfft(np.fft.rfft(pcm, size) * np.fft.rfft(tail, size), size)
    return np.roll(wet, int(0.045 * RATE))[:len(pcm)]

def master(pcm, tone, target):
    shift = f"rubberband=pitch={tone['pitch']}:formant=shifted:pitchq=quality"
    graph = (f"[0]channelsplit=channel_layout=stereo[a][b];[a]{shift},asplit[v][u];[b]{shift},volume={tone['room']}[room];"
             f"[u]rubberband=pitch=0.5:formant=shifted,lowpass=f=420,adelay=30,volume={tone['under']}[under];"
             "[v][under][room]amix=inputs=3:normalize=0,highpass=f=38,bass=g=3:f=110,"
             "equalizer=f=3600:t=q:w=0.9:g=-3,asoftclip=type=tanh:threshold=0.9,"
             "loudnorm=I=-19:TP=-2,aresample=48000,aformat=channel_layouts=mono[o]")
    both = np.stack([pcm, hall(pcm)], 1).astype(np.float32)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-",
                    "-filter_complex", graph, "-map", "[o]", "-c:a", "libopus", "-b:a", "56k", str(target)],
                   input=both.tobytes(), check=True)

passages = [p for p in json.loads((root / "content/passages.json").read_text()) if not args.only or p["id"] in args.only]
for name in args.tone or [None]:
    out = args.out / name if name else args.out
    out.mkdir(parents=True, exist_ok=True)
    cues_file = out / "cues.json"
    index = json.loads(cues_file.read_text()) if args.only and cues_file.exists() else {}
    for passage in passages:
        tone = tones[name or passage["tone"]]
        at, chunks, cues = 0.3, [np.zeros(int(0.3 * RATE))], []
        # An excerpt may stop at a comma in the book; the voice still has to come to rest.
        spoken = [line["en"] for line in passage["lines"]]
        spoken[-1] = re.sub(r"[,;:]?$", "", spoken[-1]).rstrip(".") + "."
        for line in spoken:
            cues.append(round(at, 2))
            chunks += [speak(line, tone), np.zeros(int(tone["pause"] * RATE))]
            at = sum(map(len, chunks)) / RATE
        chunks.append(np.zeros(int(1.6 * RATE)))
        master(age(np.concatenate(chunks), tone), tone, out / f"{passage['id']}.opus")
        index[passage["id"]] = {"seconds": round(at + 1.6, 2), "cues": cues}
        print(name or passage["tone"], passage["id"], index[passage["id"]], flush=True)
    cues_file.write_text(json.dumps(index, indent=1))
