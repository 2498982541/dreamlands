# Cat of Ulthar: notes

`node content/models/cat/build.ts [out.glb]` makes the model from nothing in 2 s. Shared code in `../_beasts/`.
- Three skinned meshes on one skeleton: `cat-black` (amber eyes), `cat-grey` (tabby, white bib and paws, green eyes), `cat-white` (blue eyes). Same geometry, only COLOR_0 differs: show one, hide two.
- 1,723 triangles each, 28 bones, four of them in the tail. Rest pose is standing.
- `sit` and `watch` share the seat, so they blend. In `watch` the head follows something from the cat's left to its right. `walk` 0.44 m/s, stride 0.40 m.
- `leap` is one bound, gathered at 0, stretched at 0.3 s, gathered again at 0.8 s. It lifts the body 0.19 m; the way through the sky is the game's.

Weak: the thigh of the seated cat folds with a visible crease; no whiskers; the rump sinks about 1 cm into the ground when seated.
