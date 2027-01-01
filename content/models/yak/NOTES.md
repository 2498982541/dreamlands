# Yak: notes

`node content/models/yak/build.ts [out.glb]` makes the model from nothing in 3 s, identically each time. Shared code: `../_beasts/` (`shape.ts` soft bodies to thin skins, `mesh.ts` locks, straps, cloth, `rig.ts` legs that find their feet, `glb.ts`, `check.ts`).
- Body: a loft of its outline with the mass of hair, neck and head blended to it. Legs are separate skins that vanish in the hair, so they slide under the skirt without dragging it.
- Coat: some 160 locks in shingled rows, longest at the hem. The hem locks have a back, the others are open where they lie on the coat.
- 7,499 triangles, 35 bones. `skirt1-3` swing the hair, `bellswing` the bell. Empties: `seat` under `body`, `lead` under `head`, `bell` under `bellswing`.
- Speeds to move the root at: `walk` 1.2 m/s (stride 1.68 m), `bolt` 7 m/s (4.9 m). Feet stay on the ground track within 2 cm in the walk, 7 cm in the bolt. `stand` and `balk` stay in place.

Weak: the mouth does not open for the cry at the rim (no jaw bone); the straps lie over the locks and do not press into them.
