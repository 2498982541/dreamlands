# Raven: notes

`node content/models/raven/build.ts [out.glb]` makes the model from nothing at once. Shared with the gull: `../_beasts/bird.ts`.
- Turned body, arms as flat tubes, 18 separate feathers in each wing, 7 in the wedge of the tail. Span 1.25 m, 630 triangles, 22 bones.
- `tert`, `sec` and `prim` are bones at the ends of the feather groups. They draw the feathers together when the wing folds, by turning and moving only.
- `glide` 3 s, `flap` 0.42 s, `perch` 4 s with the jumping glances of the bird. The body flies 0.23 m above the origin; when perched the feet stand on it.

Weak: no clip between flight and perch; a straight blend of about 0.3 s passes.
