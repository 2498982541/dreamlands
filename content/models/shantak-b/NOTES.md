# Shantak
Run from the worktree root with Node 24 and installed project dependencies.
`tools/heavy.sh node models/shantak/astra/model.ts` writes model.glb alongside the script.

The side profile uses 621 pixels for the perched length, the spread view 940 pixels for the span.
The bind pose spans 22.00 m. Perched length is 10.05 m. The empty seat sits at (0, 5.12, 0.94).
The 49 joints include five neck links, head, jaw and four two-segment rays on each wing.
Play the morph weight track with the bones. It finishes the tight fold around the perched wrist.
The skin has six indexed material primitives and uses vertex tone. All dimensions are metres.

| Part | Triangles | Construction |
| --- | ---: | --- |
| Neck, breast and tail | 16,492 | Staggered courses of creased scales on one continuous loft |
| Head and ears | 8,000 | Bridge sections with inset lid, eye and nostril loops |
| Legs and feet | 8,976 | Tilted sections, scalloped scutes, four digits per foot |
| Wings with rime | 11,264 | Two-sided enclosed sails with thickened rays and faceted ice |
| Total | 44,732 | |

The checker counts 2,258 open edges within individual materials. Welding across materials leaves zero unpaired edges.
The joints use closed intersecting roots inside the body. I would refine the shoulder folds and the coarser rime next.
The standard head view frames the feet because the head bone has no mesh children. The original shots are intact.
For the extra skull views run `PORT=41802 tools/heavy.sh node models/shantak/astra/closeup.ts models/shantak/astra/shots`.
