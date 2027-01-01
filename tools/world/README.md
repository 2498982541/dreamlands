# Surface fields

Each baked `.bin` is a gzip stream. Layouts and manifest byte counts describe
the decoded data. Use `readBinary` from `tools/bake/binary.ts` in Node and
`loadBinary` from `src/stream/binary.ts` in the game.

Run `pnpm bake` before `pnpm verify:land` and `pnpm shots:land`. The
studies use the game renderer. Harbour studies use the live fleet.
The world sampler reads the northern rows of nightfall.bin through
the first all-daylight row and clamps to it south of that point.

In the base field the low three bits of the third byte give ground
kind. Bit 3 marks a road corridor. There the fourth byte stores signed
centreline distance times 7.9 plus 128 in place of the stratum angle.
Bilinearly interpolate only within that corridor. Patch pages keep all
four bits for local materials.

## Northern limit

`content/world/relief.json` contains one west-to-east polyline, `nightfall`.
Triples give chart x, chart y and uplift in metres. The line is the last
divide, including the mapped summit of Kadath. The third value drives the
range. The summit elevation in `peaks` takes precedence.

All textures use the surface bounds, with row zero in the north. For a
position (x,z) in frame metres use UV = (x + 20480, z + 14336) / (40960, 28672).
Texel centres are half a cell in from the bounds.

| File under build/assets/world | Layout | Consumers |
| --- | --- | --- |
| nightfall.bin | 1280 × 896 R8 UNORM, 32 m cells, linear filtering, clamp to edge | Sky, lighting, haze, score, chart |
| surface.bin | 5120 × 3584 RGBA8, 8 m cells, nearest for flags | Terrain, collision, chart |
| regions.bin | 1280 × 896 RGBA8, 32 m cells | Coast, palette and realm weights |

Nightfall is zero in daylight, rises through the last two kilometres and
saturates at one over the crest and Kadath. It stays one in the void.
The north wall remains solid even in total darkness. Test bit 7 of the
third surface byte for absence of ground. CPU `read` returns this bit in
`excluded`. Ignore the height in excluded cells. The stored continuation
below the last rocks is only for finite differences and coarse LODs.

For integration, skip wholly absent clipmap blocks before drawing, clip
mixed blocks in both passes, and keep the ocean out of the northern void.
Use the same test for collision and choose the frame's void response for
an excluded base cell. The western waterfall remains a separate boundary.
End its northern strip where the brink meets the mountains. The ocean
and waterfall must both stop before the rock drops below sea level.

The current grid is dense. For a conservative block test, find the first
non-excluded row in each surface column at load time. A block lies entirely
in the void if its southernmost row is above the minimum first row in its
column span. Include the clipmap morph apron in the bounds. This test costs
10 KiB on the CPU and keeps isolated fragments. Mixed blocks still need
the per-cell exclusion bit. Darkness alone cannot distinguish the void
from the summit.

The blue byte of regions.bin indexes `regions.json` palettes. Each row of
`colours` gives sRGB meadow, exposed rock and sand. Convert to linear
colour before lighting. Sample the ground kind and wetness in surface.bin
to choose rock, snow, basalt, vegetation and water deposits.

## Hydrology

The offline solver uses 32, 16 and 8 m grids. A bucket flood supplies
spill paths across hollows. Each implicit stream-power step accumulates
contributing area in donor order and solves height in receiver order.
Sea level, lakes and the variable-width graded beds of the mapped rivers
are boundary conditions. After weathering and deposition, a second flood
on quantised heights routes terrace spillways, fills remaining pits and
recomputes drainage. `build/world-drainage.bin` stores the integer part of
10 × log2(contributing cells) in one byte on the 8 m grid.

The slope–area check fits the log of mean steepest D8 slope to log area,
with equal weight per populated octave above 4096 m². The drainage check
visits the packed field uphill from open boundaries, lakes and sea so a
closed flat fails even when it contains no isolated minimum. River grades
refer to water surfaces. The check also measures clearance above the
actual bed at intervals of at most two metres along the rendered centreline.
