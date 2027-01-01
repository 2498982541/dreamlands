# The black galley of the Men of Leng
Build: `node content/models/black-galley/build.ts [out.glb]`, 4 s, fixed seeds, `--show` as for the galley. Kit, hull lines, collider and steering oars come from ../galley.

- `measures.ts` lines, banks of oars, colours. `body.ts` lapped strakes, ports, weed, ribs, idol, crook. `deck.ts` hatches, hutch, helm, cargo. `rig.ts` mast to lantern.

47.8 m over all with spur and idol, sheer amidships as low as the galley's, masthead 10.8 m. After R1-worlds-edge.png: hooked ends, slanting yard, ragged sail.
The one ornament is the pale eyeless toad with feelers on the stem, a hint of whom the ship serves. The one light hangs from the crook of the stern (`lamp-1`).

Conventions and cloth marks as in ../galley/NOTES.md. Differences:
- 39 oars a side: 01-13 lowest bank from the bow, 14-26 middle, 27-39 top. Dip about 0.09 + 0.24 (y - 0.3) radians, so that all blades meet the water. They begin at the ports.
- No `seat-*` empties on purpose: nobody rows whom one could see, the deck is closed.
- `paint-ivory` is only the idol, `glass` is red, `bronze` is rusty iron, `cloth-sail` is black: take the colours from the file, not from the galley.
- Green weed and slime are tints of `wood-dark`.
Under the hood 2.4 m are clear in the middle, under the lowest rags of the sail 2.5 m.
Weak: the hide-covered cargo is plain; the ropes through the ribs are angular close by.
