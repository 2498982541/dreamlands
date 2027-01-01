# Sentinel
Build: `node models/sentinel/opus/build.ts [grid step = 2.2 m] [out.glb]`, 2 min 40 s on the shared machine.

- `figure.ts` the sculpture as an ordered list of limbs, planes, cuts and strokes in metres, read from the sheet. Change shapes here.
- `rock.ts` the bedding (`bed`, table `beds`), ledges, flat plates on treads, upright flutes in cliffs.
- `field.ts` sculpting kit, `noise.ts` seeded chance, `mitre.ts` turned mitres.
- `contour.ts` dual contouring in three workers. `build.ts` simplifies each part, creases, tints (COLOR_0), writes.

One field holds the whole figure, so the strata run unbroken through body, shoulders and arms.
Nodes `body`, `heads`, `hand-right`, `hand-left` share their border vertices. One material, `onyx`.
Triangles: body 176,754, heads with manes and mitres 53,528, right hand 14,889, left hand 12,942. Total 258,113.

check.ts passes. Its open edges are the borders between nodes, the open underside below the ground and the hidden
rings inside the mitres, and 35 real ones on the right hand, see below.

To improve next:
- Throat: the locks that meet between the two necks end in small shards above the first lip of the mantle.
- Lap: a few loose-looking slabs in the shade between the knees; the sheet has clean V-shaped beds there.
- Right shin: its cliff ends too squarely under the knee; the sheet tapers it into the chevrons.
- Talus fans and fallen blocks at the foot are missing; the beds run straight into the plain.
- Palm: the plates still look a little like tiles.
Doubts:
- 260,000 triangles need about 309,000 vertices because of the hard creases; a wider CREASE would save memory.
- 35 open edges, flaws one to three metres long, sit on both edges of the right palm (y 682-722, z 57), where the stamped
  palm lines start abruptly (`from` = 50 in `figure.ts`). Letting the lines fade in there should close them.
