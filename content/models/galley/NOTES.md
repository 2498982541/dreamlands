# The galley of Celephais
Build: `node content/models/galley/build.ts [out.glb]`, 4 s, fixed seeds. `--show` writes a picture copy (raised, oars dipped, no wind marks, no collider).

- `measures.ts` proportions, knots of the hull lines and colours, read off the sheet: its figure is 1.75 m, so the ship is 42.8 m over all and 12.6 m from keel to finial.
- `kit.ts` tools and GLB, `hull.ts` lines and what lies on the skin (both shared with black-galley), `mesh2d.ts` constrained triangulation of the sail.
- `body.ts` hull, `swan.ts` bow, `stern.ts` scroll, `cloth.ts`, `rig.ts` mast to lanterns, `deck.ts`, `collider.ts`, `build.ts` placing.

Conventions: port is +X. 01 is nearest the bow. Oars, yard, sail, awning, pennants and steering oars have their origin at the pivot, rotation 0 at rest.
Oars are level with the blade upright (pull); `rotation.z` dips by 0.3 (port negative), `rotation.y` sweeps. Steering oars turn about Y.
Empties stand on the floor, +Z is where one looks: seats look aft (bench 0.45 m high, hands reach the handle), `gangway` and `gangway-r` lie on the sheer and look outboard.
COLOR_0 of `sail`, `awning`, `pennant-n`: r = 0 held, 1 free; g = b = 1. Everywhere else it is a tint and must be multiplied: the turquoise band is `paint-ivory` tinted by it.
Cloths are single sheets with doubleSided set, also for the gold on the sail. `collider-deck` has no material and must be hidden.

Choices: beam 5.6 m, between plan (4.1) and bow view (7.0); the yard lies athwart, 11.8 m. Not on the sheet but in the brief: awning, lanterns, steering oars, shields (inboard), raised ends. Under the awning 2.3 m are clear.
Triangles 39,414. Hidden undersides and backs are left open.
Weak: the lowest plumes beside the stem overlap a little roughly; no baked occlusion.
