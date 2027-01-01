# Dreamlands

[中文](README.md)

![Celephaïs](docs/pictures/celephais.jpg)

Lovecraft's Dreamlands as a world one can walk into. Down the seventy steps and through the Gate of Deeper Slumber,
by the Enchanted Wood, Ulthar and Dylath-Leen, aboard the black galley over the edge of the world to the far side of the
moon, on a shantak to Kadath in its endless night, and at last the leap into the sunset city.

- All 129 places of the map are built. Six layers of the world join without a loading screen.
- Walk, ride, sail, mount a shantak or fly freely. Every place has its own hours, music and sounds. 71 passages of
  narration are spoken in English; the text is Chinese or English.
- Choose the story mode to follow the tale, or simply fall asleep and wander.
- Runs offline on Windows 11. An RTX 4060 or better is recommended.

| | |
| --- | --- |
| ![Kadath](docs/pictures/kadath.jpg) | ![The Enchanted Wood](docs/pictures/wood.jpg) |
| ![The far side of the moon](docs/pictures/moon.jpg) | ![The Sentinels](docs/pictures/sentinels.jpg) |
| ![Thran](docs/pictures/thran.jpg) | ![The sunset city](docs/pictures/sunset-city.jpg) |

## Play

Download `dreamlands-windows-x64.zip` from [Releases](../../releases), unpack all of it and start `幻梦境.exe`.
Settings has a switch for English.

## Build it from nothing

Ubuntu 24.04 or a similar Linux (x64 or ARM64; WSL 2 on Windows), 16 GB of memory, 20 GB of free disk. No graphics card.

```sh
git clone https://github.com/2498982541/dreamlands && cd dreamlands
tools/setup.sh                       # system packages: ffmpeg, Blender and others; needs root
corepack enable                      # takes pnpm as package.json names it; Node 24 or newer
pnpm install --frozen-lockfile
pnpm masters                         # surface photographs, recordings, music, castings: 650 MB, every file checked
pnpm bake                            # bakes the whole world, about twenty minutes on four cores
pnpm dev                             # open http://127.0.0.1:41800
```

```sh
pnpm browser                         # the headless browser of the checks
pnpm check                           # types, unit tests, quotations, basic pictures
pnpm package                         # makes dist/windows/幻梦境.zip
```

If a program lies elsewhere, write a `.env` after `.env.example`.

**Without a computer of your own:** Actions → build → Run workflow. A machine of GitHub's builds everything from this
repository and offers the Windows game for download.

## Where things are

| Place | What |
| --- | --- |
| `src/regions/<place>` | one folder for every place: its frame and views, the program that builds it, what moves in it |
| `src/render`, `src/terrain`, `src/flora`, `src/life` | strokes and materials, land, plants, people and animals |
| `src/travel`, `src/vehicles`, `src/routes` | walking, riding, flying, ships, voyages and passages |
| `src/story`, `src/ui`, `src/audio` | story mode, interface and sea chart, sound |
| `content` | texts, narration, world data, scores, recipes of sounds, programs of models |
| `tools/bake`, `tools/world`, `tools/package` | baking, composing the world, packaging |
| `tools/verify` | the checks, `verify:*` in `package.json` |
| `tools/node`, `tools/film` | drawing on a machine with a card; rendering and cutting the film |
| `docs` | guide, the world, decisions (`PLAN.md` section 12), known faults (`STATUS.md`) |

Read [AGENTS.md](AGENTS.md) before changing the program or adding a place.

## Where the material comes from

Programs in this repository make all of it. There is no need to run them: `pnpm masters` fetches the results.

| Material | Program | Command |
| --- | --- | --- |
| people, animals, ships, statues | `content/models/*` | `node content/models/<name>/build.ts content/masters/models/<name>.glb` |
| the herald of Kadath, the face on Ngranek and other sculpture | `src/regions/*/sculpt` | `build.sh` beside them, with Blender |
| music | `content/music`, `tools/music` | `python3 -m tools.music.render <theme>` |
| sounds | `content/ambience`, `tools/ambience` | `python3 -m tools.ambience.render <name>` |
| narration | `content/passages.json`, `tools/narration` | `KOKORO=<folder of the model> python3 tools/narration/speak.py <out>` |
| surface photographs | `content/materials.json` | from Poly Haven, CC0 |
| the film of 23 minutes | `content/film`, `tools/film` | [docs/影片工具.md](docs/影片工具.md) (Chinese) |

Music and sculpture need the programs of `tools/setup.sh masters`; narration needs
[kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) and its model.

The full texts of the tales, published translations and the published map are not here. One thing needs them: after
changing a quotation put the English original into `reference/en` to compare it again.

## Licence

[MIT](LICENSE) for the program and our own material; [THIRD_PARTY.md](THIRD_PARTY.md) for the rest. The tales are by
H. P. Lovecraft and in the public domain. The Chinese text is our own.
