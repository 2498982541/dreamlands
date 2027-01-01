# Shantak: notes

`node models/shantak/opus/build.ts` writes model.glb from nothing in about 10 s, identically each time.
- All shapes are tables in pixels of the sheet's side view (`sheet.ts`, 62 px = 1 m). Wings are read from the view from above.
- `head.ts`: skull lofted from the sheet's profile, bones and hollows as a distance field, then thinned. Veins, lips and nostrils are lines drawn on it.
- `body.ts`, `scales.ts`: one skin of overlapping scales from jaw to tail. Size, row length, lift and outline are functions of the place.
- `legs.ts`: the thigh starts where its tube leaves the body. The foot is a field with ringed toes and talons.
- `wings.ts`: arm, fingers and skins as one closed shell, faceted rime crust, tufts of needles.
- `rig.ts`: skeleton, folding targets (`FOLD`), clips. web1-3 and fold1-2 are helper bones that hang the skins between their borders and are scaled when the wing folds. The game must keep scale tracks.
- `seat` is under `chest`. The eyes are a small rigid mesh under `head`, so there are two meshes and only the body is skinned.

Triangles (44,988): head 6,886, trunk 15,936, legs 6,192, feet 3,008, wings 12,344, joints 370, eyes 252.

Would improve next
- Flight: the neck stays upright and the breast bulges beside it from above. The sheet stretches the neck forward and widens hips and shoulders.
- Wings: the skins are smooth, the sheet has folds radiating from the knuckles. The lower edge is less curved from the front.
- Rime is coarser than the sheet's. Toes have fewer plates.

Doubts
- check.ts counts 3,664 open edges: needle bases sunk in the crust (3,204), eye rims, material borders. The skin itself is closed.
- 52 faces lean against their normals, at the eyelids, the lips and the seam between face and scales.
- `perched` was only looked at in its first frame, flight in eight phases from two sides. Small dark patches show on the inner skins near the body on the downstroke and at mid-upstroke, and by the fourth finger when folded: probably the two faces of the skin crossing. Unrepaired.
