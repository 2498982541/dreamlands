# Dreamlands builders

Read README.md, docs/SPEC.md, docs/PLAN.md (section 12 takes precedence), docs/STATUS.md and the docs/world entries
you need first. Mood comes before the letter of the tales. The concept pictures (`pnpm masters` fetches them) show the look.
Use strict lean TypeScript, explicit .ts imports and erasable syntax. No catch-all recovery,
redundant checks, compatibility layers, speculative options or trivial tests. Explain only why.
Keep the texts of the tales, published translations, published maps, masters and secrets out of git.
Use our Chinese translations, public-domain English and licensed assets. No runtime network.

## Commands

Use Node 24 and pnpm install --frozen-lockfile, then pnpm masters. Pin exact versions. Paths of your machine go into .env.
Run every command that renders, bakes or bundles through the queue: tools/heavy.sh pnpm check. Three run at once.
- pnpm check runs tsc, Vitest, data checks, fixture bakes, verify:foundation and both orrery views.
- pnpm bake [site…] writes build/assets. pnpm build bundles the app and baked sites.
- PORT=41800 pnpm dev serves 127.0.0.1. Use your allocated port. Checks bind a free port
  in 41800–41889 themselves. Stop every server.
- ?fly uses drag, WASD, E/Q and Shift. ?shot=_fixture&view=0&w=1280&h=720 sets window.__READY__.
- pnpm shots _fixture writes PNGs and JSON in build/shots. pnpm verify:budget [site…] checks
  1440p, controlled reloads and uploads. Defaults to _fixture, _fixture-city and _fixture-wood.
- pnpm gpu [--size 2560x1440] [--time] 'index.html?shot=<site>&view=0&w=1920&h=1080' out.png [more pairs]
  draws this worktree on a machine with a real graphics card in seconds, prints frame times and console errors.
  Start the queue with pnpm queue; a card joins it with tools/node/worker.ts, or rent one with tools/node/cloud/rent.sh.
  GPU commands queue their local bundle automatically and release the slot before remote rendering.
  Use a card for every picture you judge. Exit code 3 means none is connected. Automated checks stay on SwiftShader.
- pnpm gpu:journey runs from the Gate through the leap, marble terrace and waking. pnpm gpu:resume
  checks six saves from that run. For a section use
  `pnpm gpu:journey --from ulthar --to dylath-leen --size 1280x720 --out dir`.
  All four flags are optional. Ranges include both legs and default to a separate output directory.
  The first leg starts at its departure point with the mode, vehicle and hour of the full trip.
  Labels in order are Gate, Wood, ulthar, Skai, dylath-leen, celephais, city-0 through city-35,
  ascent, Serannian, descent, inganok, onyx, desert, sentinels, Kadath, night, void, leap, terrace, wake.
- pnpm verify:places [site…] checks landmark positions and visible shares, then writes a sheet.
- pnpm verify:quotes checks data and quotations. pnpm verify:save exercises browser reload.

content/coverage.json maps scenes (number strings) and regions (location ids) to passage id arrays.
The orchestrator owns this inventory. Don’t assign prose to map-only locations.

## Adding content

Copy src/regions/_fixture into src/regions/<id>. Discovery is automatic.
- site.ts exports pure SiteDef data. Use frame-local metres, +X east, +Z south, +Y up.
  Set origin, yaw, light.hazeDistance in metres and local views and anchors. View 0 is iconic.
  Map owned ids to anchors at named landmark pivots. Match mapped XZ or the frame and position
  in content/world/placements.json keyed by id for unmapped records.
- bake.ts exports bake (Bake). Emit named BufferGeometry surfaces with normals, one ≤1500-triangle
  silhouette, optional site-local colliders and RGBA8 textures. Declare extra input globs in
  exported inputs. Use random(stableName) from core/random. Packed planes are in core/mesh.ts.
  Author flow XYZ + signed curvature, nonsingular strokeUv in metres and inkTone index + linear
  tone. Split vertices at chart cuts. The last triangle corner selects the ink.
- Baked `.bin` files use gzip. Manifest bytes are decoded lengths. Several LODs can share a path.
  Use `readBinary` from `tools/bake/binary.ts` in Node and `loadBinary` from `src/stream/binary.ts` in the game.
- Call mesh(surface, { repeated: true }) once, then place(name, matrices) with local Matrix4
  transforms relative to the pivot. Cells share LODs and have seeded ink and tone variation.
- runtime.ts exports attach (Attach). Return cleanup for subscriptions and your own objects.
  The loader owns baked geometry and textures. Tile keys are name/x/y. Attach can be async.
- Routes export route from src/routes/<id>/route.ts. Segment distances are in metres.
- Add src/render/extensions/<name>.ts exporting a default (gpu) => RenderExtension. Install
  materials by realm or staged passes. Frame supplies frame, zone, eye in frame metres, gpu,
  camera, shared uniforms, depth include and renderer. Use the same renderer for all passes.
- MaterialFactory receives site, object, optional packed chunk, textures, uniforms and depth.
  Return one Description with vertex (deform), surface (linear RGB), side and discard (clipped).
  Both programs share coverage. See render/material.ts and render/shaders.ts.
- Sites, routes, terrain and passes use graph.gpu. Await gpu.mesh(object, { site, textures, factory })
  and gpu.texture(image, bytes) before use. Dispose owned resources on release.
  Use gpu.queue.schedule(bytes, upload) for updates and
  gpu.queue.reserve(kind, bytes) for other live storage including targets. Call its release
  function on resize/disposal. Stream ≤1 MB per unit. Only the frame loop drains the queue.
- Put checks in tools/verify/<name>/index.ts with real pnpm scripts. Reuse browser.ts.
  Fail hard limits, inspect images, report failures and assumptions. Never weaken a check.

## Several at once

One worktree per package, and keep to its paths. Scratch goes in $TMPDIR or /tmp/dreamlands. Checks listen on 127.0.0.1 only.
Render, bake and bundle through tools/heavy.sh: three at once share the machine. Split commands at about two minutes.
After changing a master run `pnpm masters pack <folder>`, upload the archive to the release `masters` and commit
content/masters.json. After changing a quotation run `pnpm verify:quotes --seal` with the English originals in reference/en.
