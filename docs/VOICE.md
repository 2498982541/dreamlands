# Where each sighted passage begins

Measured with the game page on the render node (RTX 4060, 800×450, share of the screen is independent of size).
The traveller was carried along each way at its pace (walk 3.2, run 7.8, ship 22, flight 55 m/s) with the
camera facing the line of travel, and the sight's own counts were read at every sample. A passage begins
once its share has held for two seconds. The ways are point-to-point samples, not played input: collisions,
steering and a player's own glances are not in them. "Metres" is from the place's anchor. "Way s" is the time
along the recorded way at which it begins. "Reading s" is the length of the recording.

| Passage | Place | Way | Begins at | Share there (threshold) | Way s | Reading s |
|---|---|---|---|---|---|---|
| celephais-arrival | celephais | ship from Dylath-Leen, planned course | 842 m | 0.05% (≥ 0.04% of `skyline`) | 24 | 16 |
| celephais-aran | celephais | on foot from the quay up through the city (gpu:journey town) | not while looking ahead | — (≥ 5.0% of `ginkgo`) | — | 13 |
| giants-quarry | giant-quarry | yak, Onyx path from Inganok, then to the rim | 120 m | 48.7% (≥ 4.5% of `delvings`) | 125 | 44 |
| sentinels-revealed | sentinels | on foot through the rock desert to the cairn (gpu:journey) | 16 m | 4.1% (≥ 0.90% of `double-mitres`) | 134 | 36 |
| wood-iron-ring | enchanted-wood | on foot, wood trail from the Gate (gpu:journey) | 12 m | 1.4% (≥ 1.2% of `iron-ring-slab`) | 32 | 21 |
| ulthar-dusk | ulthar | on foot, old bridge road from the wood, dusk | 26 m | 3.9% (≥ 2.5% of `shell-0/0`) | 337 | 22 |
| skai-plain | nir | on foot from Ulthar over the bridge to Nir | 88 m | 0.93% (≥ 0.80% of `cot-1`) | 42 | 15 |
| thurai-tears | mt-thurai | on foot off the Hatheg-Kla road | 61 m | 4.1% (≥ 1.0% of `rain-house-granite`) | 133 | 27 |
| hatheg-kla-cloudships | hatheg-kla | climb of Hatheg-Kla (tools/verify/hatheg) | not while looking ahead | — (≥ 0.30% of `cloud-ship`) | — | 30 |
| dylath-basalt | dylath-leen | on foot, end of the Skai road (gpu:journey) | 289 m | 0.41% (≥ 0.40% of `rock-3-1`) | 191 | 31 |
| dylath-galley | dylath-leen | on foot from the city to the quay (gpu:journey) | 90 m | 0.40% (≥ 0.30% of `traveller/black-galley`) | 98 | 17 |
| sunken-temple | sunken-city | ship steered by hand from the Dylath side, full moon | 207 m | 1.0% (≥ 0.80% of `dome`) | 34 | 33 |
| baharna-lights | baharna | ship from Dylath-Leen, planned course, dusk | 335 m | 4.9% (≥ 1.0% of `houses`) | 58 | 30 |
| ngranek-face | ngranek | on foot, Oriab road from Baharna, then the climb to the view | not while looking ahead | — (≥ 20.0% of `likeness`) | — | 26 |
| thok-peaks | thok | open approach in the underworld | 1795 m | 2.0% (≥ 1.2% of `granite-pinnacles`) | 92 | 29 |
| gug-towers | gug-city | open approach in the underworld | 70 m | 3.9% (≥ 1.2% of `round-towers`) | 147 | 26 |
| kiran-temple | kiran | on foot, Garden road from the Oukranos | 279 m | 0.60% (≥ 0.60% of `pinnacle-jasper`) | 151 | 18 |
| thran-walls | thran | on foot over the meadow to Thran (tools/verify/thran) | 366 m | 1.2% (≥ 0.90% of `wall-alabaster`) | 93 | 18 |
| kuranes-england | tanarian-hills | on foot, Tanarian road from Celephais | 507 m | 0.97% (≥ 0.80% of `trevor-towers`) | 94 | 17 |
| serannian-noon | serannian | the sky galley arriving (route celephais-serannian) | 557 m | 0.12% (≥ 0.12% of `palace-of-the-west-wind`) | 25 | 15 |
| zar-terraces | zar | ship from Celephais, planned course | 514 m | 1.4% (≥ 1.0% of `white-roofs`) | 46 | 22 |
| thalarion-spires | thalarion | ship from Zar, planned course | 355 m | 0.25% (≥ 0.20% of `akariel`) | 48 | 26 |
| sonanyl-arch | sona-nyl | ship from Xura, planned course | 1972 m | 1.5% (≥ 1.5% of `crystal-arch`) | 22 | 15 |
| pillars-mist | basalt-pillars | ship steered west from Sona-Nyl | 2489 m | 1.8% (≥ 1.4% of `colonnade`) | 86 | 18 |
| worlds-edge | basalt-pillars | ship steered west past the Pillars | 1969 m | 0.32% (≥ 0.25% of `spindrift`) | 85 | 23 |
| aether-leap | outer-void | open approach in the void | 2878 m | 3.1% (≥ 3.0% of `lurker`) | 26 | 20 |
| moon-towers | moon-city | on foot, moon road out of the city | 789 m | 1.0% (≥ 0.60% of `towers`) | 145 | 27 |
| moon-earthrise | moon-fungi | on foot, moon road to the crest; the cats come | 742 m | 4.8% (≥ 3.5% of `earth`) | 92 | 22 |
| sarnath-gardens | sarnath | on foot, Mnar road into Sarnath | 219 m | 1.0% (≥ 1.0% of `feast`) | 1308 | 24 |
| olathoe-first-sight | olathoe | open approach from the south over the plateau | 322 m | 0.08% (≥ 0.07% of `gatehouses`) | 149 | 25 |
| banof-red-moon | banof | open approach from the south | 359 m | 3.8% (≥ 2.0% of `throat`) | 128 | 21 |
| inganok-onyx | inganok | ship from Celephais, planned course, to the quay | 396 m | 0.35% (≥ 0.30% of `onyx-upper`) | 54 | 31 |
| sentinels-walking | sentinels | flight north from the cairn by night, then turning to look back | 3119 m | 7.3% (≥ 0.40% of `silent-stride`) | 86 | 23 |
| leng-fires | leng | flight over the plateau | 54 m | 6.0% (≥ 0.40% of `granite`) | 16 | 22 |
| leng-monastery | monastery | open approach over Leng | 100 m | 2.0% (≥ 0.80% of `windowless`) | 147 | 21 |
| sarkomand-lions | sarkomand | ship from Celephais, then from the quay on foot | 42 m | 1.5% (≥ 0.15% of `architecture-granite-lions`) | 54 | 25 |
| nameless-rock-ledges | nameless-rock | ship from Celephais, planned course | 386 m | 0.07% (≥ 0.06% of `architecture-cyclopean-dwellings`) | 50 | 18 |
| kadath-mountain | kadath | flight from the sentinels to Kadath (gpu:journey) | 4994 m | 11.5% (≥ 3.0% of `crag`) | 18 | 28 |
| kadath-castle | kadath | flight from the sentinels to Kadath (gpu:journey) | 2370 m | 1.2% (≥ 1.2% of `donjon`) | 48 | 21 |
| kadath-empty-hall | kadath | on foot through the halls (gpu:journey) | 109 m | 0.90% (≥ 0.40% of `throne-1`) | 113 | 29 |
| sunset-city | sunset-city | from the leap: the glide onto the terrace, then down the stair | 428 m | 0.26% (≥ 0.20% of `bridge-1`) | 10 | 26 |
| ilek-vad-glass | ilek-vad | ship from Celephais, planned course | 997 m | 4.3% (≥ 1.2% of `glass-cliffs`) | 15 | 17 |
| kadath-herald, kadath-arch-dreamer | kadath | on foot into the audience | in the audience | not measured here | — | — |

## Not while looking ahead

- **celephais-aran**: from the seaward wall (town way, step 15) a glance up and north gives 11–13% of `ginkgo`,
  Aran's wooded slopes. Level and facing along the way it stays under 4%, and from the sea under 3.3%.
- **hatheg-kla-cloudships**: on the summit the ship hangs 45 m away, off the line of the climb. Turning
  west to north-west gives 10–21%. It comes only at night near the full moon, as before.
- **ngranek-face**: looking ahead on the climb gives at most 3.8%, under the 20% threshold. Turning north at the
  view point gives up to 87%. `src/regions/ngranek` was left to its builder.

## Conditions

- **sunken-temple**: night near the full moon, and only for a ship steered by hand. No planned course passes
  within 395 m of the city, and the sea clears only within 310 m.
- **sentinels-walking**: the walkers rise behind a northbound flight. It begins when the traveller looks back.
- **sentinels-revealed**: the ridges hide the watchers until the cairn.
- **moon-earthrise**: after the cats' ritual at the crest.
- **wood-iron-ring**: the slab is in sight for a moment while `wood-tunnels` (33 s) is still being read. A walker
  who does not stop to look misses it until they come again.
- **worlds-edge, pillars-mist, thok-peaks, gug-towers, moon-towers, aether-leap, banof, olathoe, leng**: there is no
  road or course. The way is a straight line to the view's own point.

Passages triggered by entering a place or by a point on a route are not in this table.
