# Dreamlands — Engineering Plan

Implements `docs/SPEC.md`. Content facts: `docs/world/`. The approved images in `concept/art-realms/` are the visual standard. Section 12 records the decisions taken after the engineering review and overrides earlier sections.

## 0. Stack and commands
TypeScript (strict), Vite 8, three 0.188.0 (WebGLRenderer, WebGL 2, GLSL3 `RawShaderMaterial`/`ShaderMaterial`), three-mesh-bvh, @gltf-transform + meshoptimizer, vitest, playwright-core. Node 24 runs `.ts` tools directly (type stripping, so tools use erasable syntax only). Blender 4.0.2 headless carves the figures.

| Command | Meaning |
| --- | --- |
| `pnpm check` | typecheck + unit tests + data checks; must be green on every integrated commit |
| `pnpm bake [target…]` | offline compiler, writes `build/assets/`, incremental by content hash |
| `pnpm dev` | Vite on 127.0.0.1:41800 |
| `pnpm shots <site…>` | deterministic screenshots + budget report |
| `pnpm verify:<ac>` | the checks in section 9 |
| `pnpm package:win` | offline Windows folder in `dist/` |

## 1. Repository layout and ownership
```
content/            passages, pronunciation, voices, sound list, licences                (orchestrator)
content/world/      coast, ridges, rivers, roads, placements of unmapped records          (world package)
content/music/      scores as code, one file per theme                                    (music package)
tools/world/        coast, height, realm field, water                                    (world package)
tools/bake/         compiler driver, mesh post-processing, LODs, stroke attributes       (foundation)
tools/sculpt/       shared Blender helpers                                               (sculpture package)
tools/verify/       one folder per check; stability/ belongs to the stroke lab           (foundation)
tools/narration/    speech synthesis                                                     (orchestrator)
tools/package/      Windows folder                                                       (foundation)
src/core/           coordinates, clock, seeded random, events, save, input
src/render/         frame graph, carved and oil materials, realm field, sky, water, clouds, post
src/terrain/        clipmap rendering, height and collision sampling
src/stream/         site loading, LOD, upload budget
src/travel/         controller, mounts, ships, flight, corridors
src/audio/          ambient, narration
src/ui/             sea chart, subtitles, settings, interface strings in zh and en
src/kits/<kit>/     shared building, flora and creature generators
src/regions/<site>/ one folder per site
src/routes/<id>/    one folder per layer route
```
A work package owns exact paths and edits nothing else. `src/core`, `src/render`, `src/terrain`, `src/stream`, `package.json`, the lockfile and the interfaces in section 3 are frozen after phase 1; changes go through the orchestrator. Regions and routes are discovered with `import.meta.glob`; there is no central registry to edit. Generated files live in `build/` and `dist/`, never in git.

## 2. World frame
- Metres. +X east, +Z south, +Y up. Surface: `x = (u - 0.5) * 32000`, `z = (v - 0.5) * 23008`. Two entries lie outside 0..1 (Mhor, Basalt Pillars) and keep their coordinates; the sea and terrain extend to cover them before the world's edge.
- Each layer is a `Realm frame` with its own origin, gravity direction and light: `surface` (including sea bed and clouds), `underworld`, `threshold`, `moon`, `void`. Underworld frame: Field Guide chart at 6 m per pixel (1720 x 1220 px). Its three exits do not line up with the surface, so they are joined by corridors, not by a shared frame.
- Positions are JS doubles in the frame of the current layer. Vertices are stored relative to their site or tile origin. Transforms are computed relative to the camera in double precision before upload. Shader patterns receive `origin mod period`, never absolute coordinates.
- Reversed float depth (`reversedDepthBuffer`, needs `EXT_clip_control`), near 0.2 m, far 60 km. If the extension is missing, near scales with altitude.

## 3. Contracts
```ts
type LayerId = 'surface' | 'underworld' | 'threshold' | 'moon' | 'void'
type RealmId = 'carved' | 'impasto' | 'sublime'

interface SiteDef {                       // src/regions/<site>/site.ts
  id: string                              // folder name
  scene: number | null                    // number in 01-场景总典.md
  owns: readonly string[]                 // ids from locations.json; every id owned exactly once
  layer: LayerId
  radius: number                          // metres; authority over terrain inside it
  realm: RealmStyle                       // realm id, 2–3 inks, paper, shadow floor, light
  light: { mode: 'fixed'; hour: number } | { mode: 'clock' }
  terrain?: TerrainPatch                  // pure (x, z, baseHeight) => height, ground, wetness
  bake(ctx: BakeContext): Promise<void>   // offline: emits meshes, colliders, placements, silhouettes
  attach?(rt: SiteRuntime): () => void    // events, wrongness, animation; returns its own cleanup
  views: readonly View[]                  // named cameras; view 0 is the iconic one
  must: readonly Fact[]                   // binding facts → scene-graph names that prove them
}
interface RouteDef { id: string; from: Anchor; to: Anchor; sample(s: number): Pose; length: number
  preload: readonly string[]; attach?(rt: RouteRuntime): () => void }
interface Passage { id: string; owner: string; source: string; lines: { en: string; zh: string }[]
  trigger: { on: 'enter'; radius: number } | { on: 'seen'; view: string } | { on: 'route'; at: number }
  audio: string; seconds: number; cues: number[] }   // English speech; start second of each line
```
Mesh convention, enforced by the bake post-process: `position` (int16 quantised), `normal` (oct), `color` (ink index, tone), `flow` (oct tangent along which strokes run, plus signed curvature), `strokeUv` (continuous stroke phase in metres; seams on creases). Every mesh has LOD0–LOD3; every site has a silhouette mesh of at most 1500 triangles that is always resident. Names used by `must` survive the bake.

## 4. Rendering
Forward shading with 4x MSAA. Strokes are evaluated in the surface shader. Passes: shadow cascades (2048², 2 near cascades, off where there is no sun) → opaque with MRT (HDR colour, oct normal + linear depth + object id) → resolve → water with half-resolution planar reflection where a site asks for it → half-resolution fog and clouds → composite (ink outlines from normal, depth and id; oil smoothing guided by flow) → bloom, grade, paper grain, UI.

**Stroke density.** From phase `h` in metres take `f = |∇h|` in screen space, choose octave `k = log2(1 / (spacing · f))`, evaluate the two neighbouring integer octaves and cross-fade. Lines are nested: lines of octave k are a subset of k+1, so walking closer inserts new lines between old ones and never moves an existing one. Width comes from tone. Filter analytically by `fwidth`; fade a hatch family to its mean tone before its period reaches 2 px. The mean must be exact, so distant regions keep their brightness.

**Carved.** Near-black ground. Light decides line width. Two or three inks per place chosen by tone and light side. Secondary hatching only in half-tones. Silhouettes get a cut line. Large uninterrupted blacks are part of the style and must be preserved.

**Impasto and sublime.** Dabs are cells in `strokeUv`, oriented by `flow`, each with one colour sampled at the dab centre and a small height for the light to catch. Shadows shift hue instead of going grey. Sublime adds glazed distance, light shafts and softened far edges.

**Realm field.** A world texture gives realm weights and ink palette per point; borders are 150–400 m wide, perturbed by noise and placed in fog, canopy, sunset or cloud. A shader variant that evaluates two realms is used only for objects overlapping a border. A distant object is drawn in its own realm.

**Sky, cloud, sea** are drawn per realm and count as hero assets.

## 5. Terrain and streaming
- `content/world/*.json`: coast (extracted from the reference bitmap, simplified, checked by eye), ridges, rivers, roads, sea names. `tools/world` produces a 4096 x 2945 height field (7.8 m), erosion, rock strata direction, realm field, distance to coast. Overhangs, cliffs, the hanging face and the world's edge are meshes.
- Clipmap rings around the camera with geometric morphing; height is sampled from the resident base field plus site patches at 1 m.
- Always resident: base field, all silhouettes, sea. Streamed by distance and by predicted path: site LODs. Decode in workers. Upload at most 2 MB per frame. All shader programs are compiled before control is given.
- Corridors keep both ends resident.

## 6. Travel, time, narration
- Running 6.5 m/s, walking 3.2, mount 14, ship 20, flight 55. Capsule against BVH colliders, height field elsewhere. If the dreamer is below ground, stuck for 10 s, or presses the key, they can wake at the Gate.
- `travel.free` in settings enables flight anywhere; otherwise vehicles are found in the world.
- The dream clock runs 24 h in 48 min; waiting advances it to dusk, moonrise or dawn. A site with fixed light overrides it, blended over its border.
- **Narration** (`src/audio/narration.ts`, `content/passages.json`). One queue, one voice at a time. A passage fires once, after its trigger has held for 1.5 s, never during another passage and never within 20 s of the last. `seen` triggers require the named view target on screen, unobstructed, for 2 s. Ambient bus drops by 9 dB while speaking. Speech is always English. Text follows `settings.language` (`zh` | `en`) and switches at once, also mid-passage; it fades in line by line using `cues`. Heard passages are listed under their place on the sea chart for replay. Settings: voice on/off, text on/off, automatic on/off. Audio is generated offline with Kokoro-82M v1.0 (Apache-2.0) on CPU, with a pronunciation list for invented names in `content/pronunciation.json`, and shipped as Opus.
- The `en` lines joined by spaces must be found verbatim in the English source text (whitespace normalised); `zh` is our own translation, line for line. Places known only from the map have no passage.

## 7. Making models
Order for every hero asset: reference sheet (GPT Image: front, side, detail) → blockout judged by silhouette only → structure → surface detail → stroke flow → LODs → side-by-side with the sheet at fixed cameras → review.
- **Generated in TypeScript**: architecture kits, terrain features, flora, repeated parts, simple creatures in crowds. Real mouldings, reveals, roof thickness, window depth; no bare boxes.
- **Generated through Blender scripts**: faces, sentinels, creatures, statues, figures. Control cage + metaball or SDF volumes → voxel remesh → displacement → decimate → UV → bake normal, occlusion and curvature from the dense mesh.
- The slice builds one sentinel head both ways from the same sheet with the same triangle limit; the comparison decides the default for sculpture.
- Gods, the people of Inganok and the Ngranek face: long narrow eyes, very long earlobes, thin nose, pointed chin.
- Sheet and iconic frame are compared for silhouette, proportion, value structure and stroke direction, not pixel by pixel.

## 8. Budgets (checked by `pnpm shots` and `pnpm verify:budget`)
| Item | Usual | Never above |
| --- | --- | --- |
| Triangles per frame, all passes | 1.5 M | 2.5 M |
| Draw calls per frame, all passes | 500 | 800 |
| GPU memory (textures + geometry + targets), our own accounting | 1.0 GB | 1.4 GB |
| Opaque overdraw / transparent overdraw (diagnostic shader) | 1.8 / 1.0 | 2.5 / 1.5 |
| Main thread per frame here, excluding SwiftShader (rule 42) | 9 ms | 14 ms |
| Upload per frame | 2 MB | 2 MB |
| Hero asset LOD0 | 60 k | 150 k |
| Package | 600 MB | 1 GB |
Frame rate is only ever claimed from the user's own machine.

## 9. Acceptance
| AC | Command | Proof |
| --- | --- | --- |
| 1 | `verify:places` | visits all 129; owned id present in the scene graph, non-blank image, contact sheet |
| 2 | `verify:routes` | drives each of the seven routes by input or scripted carriage; frame captures; no blank frame, no missing geometry at arrival |
| 3 | `verify:fuzz` | 500 starts per layer, 60 simulated seconds each at fixed step without rendering |
| 4 | `verify:facts` + review | every `must` name present and visible from a view; image review against 01-场景总典 by a model that did not build it |
| 5 | `verify:stability` | reproject frame n into n+1 for orbit, dolly and pan; residual on stable surfaces under the threshold set by the lab; user judges the slice |
| 6 | benchmark on the user's PC | probe after phase 1, flight at the slice and at delivery; report file written next to the executable |
| 7 | `verify:package` | size here, start time in the benchmark report |
| 8 | `verify:package` | offline: no request leaves the folder; the report names the GPU in use |
| 9 | `verify:quotes` | exact match against the English texts |
| 10 | `verify:audio` | manifest: every sound has source and licence, every region a signature sound |
| 11 | `verify:save` | reload restores the state listed in the SPEC |
| 12 | `verify:narration` | data coverage; scripted arrival at each trigger: text in both languages, single play, ducking, switches, replay, no overlap |

## 10. Phases and work packages
**P1 Foundation.** Exit: whole map flyable; journey times match SPEC; stroke lab passes AC5 metric on a sculpted head, trees and a distant tower in both pipelines; 15 eye-level panoramas from towns judged; 30 s probe package sent.
- P1a skeleton: tooling, contracts in section 3 as real code, core, frame loop, shots and budget harness. *Alone and first.*
- P1b stroke lab: `src/render` materials and stability check.
- P1c world: `tools/world`, `src/terrain`, `content/world`, silhouettes as grey proxies for all 129.
- P1d travel and streaming: `src/travel`, `src/stream`, corridors with proxies.
- P1e probe: Electron folder with a fixed stress scene, writes a report.

**P2 Slice (user gate 3).** Celephais with harbour, city, Naraxa bridge, Mount Aran; ship leaving the water into the cloud sea; giant quarry approach and the sentinels; narration (voices `dread` and `warm`, chosen by the user) and music for both; benchmark flight; Windows folder. Packages: architecture kit `celephais`; city layout; ships and cloud sea; sentinel sculpture (both ways); quarry and mountain approach; narration, subtitles and sea chart.

**P3 Whole world coarse.** Every place gets its own silhouette and landform; all seven routes run end to end.

**P4–P7 Regions.** Midlands (1 2 3 4 5); South and East (7 9 11 12 13 16 17); North (18 19 20 21 22); Below and beyond (6 8 14 15 23). Two or three packages at a time, one site per package, shared kits first.

**P8 Completion.** 46 map-only places each with an own landform and oddity, soundscapes, peoples, sky events, endings, remaining passages.

**P9 Delivery.** Optimisation on benchmark data, quality tiers, package, `docs/STATUS.md`.

Each package: builder session → a Sonnet 5.6 subagent runs its checks, compares the images with the sheets and reports in at most 200 words with evidence paths; the orchestrator decides → separate reviewer session (never the author) for code, budget and facts → fixes → merge. Gemini reviews at the end of each phase.

## 11. Rules for agents
See AGENTS.md.

## 12. Decisions after the engineering review

**Frames and placement**
1. `FrameId = surface | underworld | threshold | moon | void | sunset`. A frame has origin, up vector, gravity, vertical bounds and named zones (`surface`: sea bed, ground, clouds). `SiteDef.layer` becomes `frame` + `zone`. A site has `origin` and `yaw`, occupies one frame and one bounded locality. A hero scene may be made of several sites; facts, iconic views and completion aggregate per scene. Each location has exactly one owning site and a named anchor.
2. The seven records without coordinates and the two hidden ones get authored placements in `content/world/placements.json`. Cavern and Gate: `threshold`. Moon city and fungi: `moon`. Outer void: `void`. Sunset city: `sunset`. Bronze gate: an unmarked valley on the surface, never shown on the chart, not even after it has been found.
3. Mapped bounds stay 32,000 x 23,008 m. Baked bounds are x −20,480…20,480, z −14,336…14,336 for every field (height 5120 x 3584 at 8 m, realm, coast distance), one shared transform, texel centres documented in code.
4. Connections: the seven AC2 routes plus threshold → Enchanted Wood, diving at the Sunken City, Kadath → void by shantak, and the well at Leng. `src/routes` holds all of them. A route is a list of segments, each with a frame, a curve parameterised in metres and endpoint transforms; position and tangent are continuous at hand-over. Sarkomand works both ways.

**Site modules**
5. A site folder has `site.ts` (pure data), `bake.ts` (Node only) and `runtime.ts` (browser only). Node enumerates folders, sorted; the browser uses a literal glob; `pnpm check` compares the two lists.
6. P1a implements all contracts of section 3 as code together with one fixture site that bakes, loads, attaches, renders and unloads. The manifest lists frame, origin, bounds, meshes with decoded bytes, LODs, colliders, anchors, patch and dependencies. The loader owns geometry and textures, the site owns only what it creates in `attach`.

**Rendering**
7. Two geometry passes. (a) Visibility, single sample, nearest: object id `R32UI`, positive view distance `R32F`, oct normal + oct flow `RGBA16F`, own `D32F`. (b) Colour, `RGBA16F`, 4x MSAA with its own depth, resolved. Outlines, fog, oil smoothing and reprojection read only (a). If the Windows probe shows (b) too dear, fall back to single-sample colour with an edge filter; P1b keeps both switchable.
8. Float depth is attached explicitly. One shader include provides `viewDistance()` and `fromDepth()` for both depth conventions; no shader decodes depth by itself. CSM frustum, reflection clip plane and water use the same helper; a numeric test covers each.
9. Stroke phase: baked charts with `P0` = 0.32 m; `k = log2(P0 / (s·f))` with `s` the wanted spacing in pixels and `f` metres per pixel; lines integer-centred so octaves nest; coverage from the periodic antiderivative over the pixel footprint; combined coverage of two hatch families is defined and inverted, so tone in linear light equals the requested tone. Derivatives are taken before wrapping.
10. Closed forms cannot carry one seamless field. Charts may have cuts and singular points; the bake puts them into creases, undersides and shadowed places, aligns phase where charts meet, and transfers the field from LOD0 to the other LODs. Tested on the lab head.
11. Impasto: the dab centre is reached by first-order extrapolation of position, normal and base colour with screen derivatives along `strokeUv`, then colour and light are evaluated there. Large colour breaks come from a baked per-vertex colour, not from the texture of the dab.
12. The realm field is stored per frame and zone with at most two non-zero realms per texel, enforced by the bake. One authority for light: `SiteDef.light`, a named light profile (sky visible or not, sun or not, colours), independent of the clock hour.
13. Position is quantised per mesh chunk of at most 128 m (2 mm). Custom vertex data uses custom glTF semantics (`_INK_TONE`, `_FLOW`, `_STROKE_UV`); standard semantics stay standard. Colliders and bounds use decoded metres.
14. Reflection: one plane per frame, own culled list, at most 150 k triangles and 120 calls, no shadows, no recursion, counted in the frame budget. Same for Sarnath's reflected city.
15. Budgets of section 8 count visibility, colour, shadow and reflection passes together. `renderer.info.autoReset = false`. Render targets have a byte table in code; P1 keeps them under 520 MB at 1440p including MSAA storage.

**Terrain, streaming, travel**
16. Patches have local bounds, priority and a feather band, and are composed once by `tools/world` into the same samples used by CPU and GPU. Mesh-replaced ground (caves, overhangs, stairwells) uses an exclusion mask; BVH colliders win there. Collision near the dreamer always uses full resolution.
17. Streamed geometry and textures are cut into units of at most 1 MB at bake time. The 2 MB per frame cap applies after control is given. States: requested → decoded → uploaded → collision-ready → active; a route opens only when its far end is collision-ready, and both ends stay pinned until hand-over.
18. Travel is one state machine: walk, run, mounted, aboard, flying mount, free flight, carried, waking. Free flight switched on during a carried journey starts after arrival. Named interiors have entry and exit anchors.
19. The clock stores absolute dream time, from which the lunar phase follows. Waiting goes to the next dusk, full moon or dawn.
20. Scene 23: the save keeps a set of visited hero scenes, separate from discovered places and heard passages. The stair opens when scenes 1–22 are in it. The bronze gate has its own quiet ending into white. Both return to play.

**Narration, music, chart**
21. `content/passages.json` is source; audio, seconds and cues are joined at bake time. Triggers: `enter` (radius around a named anchor), `seen` (named target, minimum share of the screen, unobstructed, seen by the player's own camera), `route` (fraction 0–1). An arrival is latched once and queued; a reveal is checked again just before it is spoken. Nothing is dropped because something else is playing. With voice and text both off a passage does not count as heard.
22. `content/coverage.json` lists every hero scene and every region that has descriptive prose, with passage ids. Map-only places are rejected.
23. Language switches replace the text only; the voice does not restart. Audio starts after the first key or click.
24. Music: one theme per region family, scored in code (`content/music`), rendered offline with FluidSynth and FluidR3_GM (MIT) to Opus stems, cross-faded with the realm field, lowered while the narrator speaks. Celephais: cheerful and lively. Dark places: sparse, low, long silences.
25. The sea chart draws our own coast, rivers and place marks as ink lines revealed by discovery; replay buttons sit at the places. Passages of the bronze gate are listed without a location.

**Verification**
26. The first commit already checks: strict types; 129 unique ids, 46 map-only, 23 scenes, 7 without coordinates, 2 out of range; quotations; fixture bake, load, non-blank shot; budget report that fails on hard limits.
27. AC1 compares each landmark's frame position with its anchor and measures its projected coverage. AC4 facts carry an evidence type: geometry or count, absence, event sequence, sound, reviewed view.
28. Simulation is stepped without rendering; route and fuzz checks assert pose continuity, frame, input authority and readiness at every step and capture images only at reveals, hand-overs and streaming borders.
29. AC5 metric: line displacement in pixels, temporal contrast and mean-tone drift on stable surfaces, disocclusions masked, paths fixed in code. Limits are frozen before the lab is accepted: displacement at most 0.35 px, mean-tone drift at most 1.5 % across octave and LOD changes.
30. All routes are traversable with proxies at the end of P1, and the slice benchmark includes a route run. The benchmark records versioned path, real drawing-buffer size, every frame interval, average, 1 % low, start-up time from process launch, renderer string and Electron GPU information, and prints pass or fail.
31. Electron is pinned; the game is served from a custom standard scheme with fetch and worker support. `verify:package` resolves every manifest path inside the folder and rejects reference material.

**Phases**
32. P1 order: P1a alone → P1b, P1c, P1d in parallel against the fixture → integration with proxies for all places and routes → P1e. P1b makes its own simple lab head. Render-pass and site extension points are part of P1a, so P2 adds water, clouds and sites without touching frozen files. In P2 the architecture kit precedes the city, and the sentinel comparison precedes the final sentinels.
33. Worktrees get `reference/` and `concept/` as read-only links to the main checkout, and `build/` copied from the last accepted bake. Bakes are keyed by content, code, parameters and tool versions.
34. Browser checks use `/opt/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux-arm64/chrome-headless-shell` through Playwright's pipe connection (never a remote debugging port) with `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`. Vite uses `strictPort`. At most two workers for tests and bakes. Nested commands share the current queue slot.

**The night in the north** (user decision, replaces every mention of land or ice beyond the Rim)
35. Land ends on the north side of the Rim, whose walls plunge without a foot and are gone within 2.5 km. A baked value `nightfall` runs from 0 about 2 km south of the crest to 1 on it; sky, light, haze, music, ambience and chart read it, and it overrides the clock: beyond the crest it is night at every hour.
36. In the night: stars above and below, no horizon; the constellations draw together towards the north like the folds of a bag; the great moon of the map hangs low; Kadath's one pale window is the only light made by anyone. Music thins to a single tone and stops, wind and footsteps lose their echo, at last there is no sound. Now and then a patch of stars goes out and comes back, as if something of enormous size had passed; it is never explained and never seen.
37. A current draws every flyer slowly north. However far one flies, nothing comes nearer, and whoever turns round finds the crest at most 3 km behind (distance flown north is folded back without a visible jump, both positions being empty). Falling ends at the Gate of Deeper Slumber. The shantak route from Kadath to the outer void starts here.
38. On the sea chart the range is the upper border of the drawn land; above it the paper is printed black with stars, planets and the great moon, as on the old map. No name stands there.
39. Way to the sunset city: Kadath → shantak → outer void → the leap from the shantak → the high marble terrace above the city, as in the book. The stair from the terrace has no end until `stairOpen()`; before that the only way on is waking at the Gate. The surface entrance at Zakarion from P1d is dropped. The city also shows for three seconds on the horizon at certain dusks from certain heights and cannot be approached.
40. Visit radii: hero places 250 m (or the site's own arrival volume), regions 400 m, minor places 80 m; underworld, moon and threshold by site volume.
41. The dreamer is a real adult, slightly taller than the townspeople (user, 2026-12-22): crown 1.85 m, eyes 1.73 m, hood ≤ 1.96 m; collision height 1.96 m, radius 0.31 m. Townspeople 1.62–1.84 m. Doors and arches that can be passed are ≥ 2.2 m clear, stairs and corridors ≥ 2.4 m. The figure is an Opus hero model (content/models/dreamer).
42. Speed is judged on the client's PC only: `pnpm gpu:flight` must reach AC6 (average ≥ 60 fps, 1% low ≥ 45 fps at 1440p) on every course, and that line never moves. The main-thread time measured on the shared ARM server is only an alarm for sudden regressions: median of nine warmed frames, reported above 9 ms, failing above 14 ms. One frame there varies by up to 4 ms between runs of the same view, and the PC needs about a third of the time (city flight 2026-12-22: p99 2.7–5.0 ms). Dense places may use the wider range; crowds and detail are not cut for the server's figure. Triangle, call, memory and upload limits stay.
43. Playtest of the slice (client, 2026-12-23). Camera on foot 4.5 m (wheel 3.5-8). Mouse look without a button. F does every interaction, Space jumps on foot and rises in flight, C sinks. Walk 3.2 m/s at a slower rhythm, run 7.8 m/s. Footsteps are events of the animation, at least 0.30 s apart, soft; none while falling. Deliberate jumps carry over edges; a fall of more than about 40 m or three seconds darkens and returns the traveller to the edge they left. Places already visited show their name again on return, without speech.
44. Water has a style of its own: real waves, transparency and reflection in a painter's few colours, no brush strokes (concept/options/water/A2.png). In carved lands and at night the same water is black ink with cold reflections.
45. The giants' quarry follows concept/options/quarry/B1.png above and B2.png below: worn vacancies as large as cathedrals, terraces sinking into breathing dark mist with a violet light from an unseen source.
46. Nothing may shimmer in motion: patterns are filtered by their projected footprint, and a temporal resolve accumulates the frames.
47. Guidance is weak and rare: one line at a time, for the device in use, each kind taught at most twice; roads, light and landmarks do the rest.
48. Picture quality follows the machine (client, 2026-12-23; replaces the fixed limits of rule 15 and section 8 for the running game). The dedicated video memory is read at the start and sets a memory budget; the measured frame time decides how much of it is spent in each frame. Tiers low, medium, high, ultra, and "auto" as the default. Budgets for everything on the card: integrated or under 2 GB 0.6 GB; 2-4 GB 0.9; 4-6 GB 1.3; 6-8 GB 1.8; 8-12 GB 3.0; from 12 GB 4.5.
49. "High" is the tier in which places are built and checked: 9 ms, 1.5 M triangles, targets at most 640 MB and 1.4 GB in all at 1440p. Check pages and render-node tools use it unless told otherwise. AC6 must hold in the tier that auto chooses on the client's PC.
50. The game draws at the screen's real pixels (CSS size times devicePixelRatio), reduced only by the tier's render scale.

**Materials and light** (client, 2026-12-23: houses, mountains and floors look cheap; concept/options/materials; replaces the stroke-only surfaces of sections 5 and 12)
51. Bright lands (towns, fields, mountains): real materials with a painter's touch, street-1.png and rock-1.png. Celephais with its gardens, quays, orchards, Aran slope and Serannian: thick oil on real relief with cast shadows, street-3.png and rock-3.png.
52. Dark lands. Towns and wastes (Dylath-Leen, Leng, the monastery, the spiders' valley, Sarkomand, Inganok, the Enchanted Wood): real dark materials with a trace of white cuts on lit edges, dark-2.png. The most mysterious places (the sentinels and the giants' quarry, Kadath and the night behind it, the underworld, the moon and the outer void): the wood engraving stays but masterly, dark-1.png with its green sky (the client likes it, 2026-12-25; the earlier "without" was the orchestrator's mistake): deep black masses, cuts of very different weight only where light grazes real relief, no even hatching over whole surfaces.
53. Every surface has a material of its own from one shared library (albedo, relief, roughness, cavity), true joints, worn edges, dirt and moisture where they gather, no visible repeat. Ambient occlusion and sun shadows work everywhere on the surface, not only where a site asks. Paths and ground blend by height, never along triangles.
54. The installed package may take 2 GB (AC7 said 1 GB).
55. The orchestrator judges the five samples (street, climb, Leng, Celephais, sentinels) against the concept pictures and, when they hold, carries the change to all places without waiting (client, 2026-12-23 08:55); the client sees the comparison afterwards.
56. Beauty before speed on the client's PC: the ultra tier may spend up to 13 ms in the median at 1440p, about 75 fps on average; the floor stays 60 fps on average and 45 fps in the slowest one per cent. This replaces the 9 ms of single places: with materials and light a view may take 13 ms in the high tier, 11 ms is the aim.
57. Final round (2026-12-25): the pictures' own memory and geometry follow what the client's card shows, not the estimates of the first plan. Render targets up to 800 MB (measured 683 to 749, nearly all shared by the whole world; the total stays under 1.4 GB, measured 872 MB) and up to 3 M drawn triangles, because the heaviest such places (the quay of Dylath-Leen, the sunset city) take 7 to 9 ms there. The times of rule 56 are the limit that counts.
