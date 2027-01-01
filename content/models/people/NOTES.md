# The people of Celephais
Build: `node content/models/people/build.ts [out.glb] [name,name] [metres apart]`, 100 s, fixed, nothing but three, meshoptimizer and @gltf-transform.

- `figure.ts` proportions and the solver from a stance to one frame per bone. `anatomy.ts` the body and face as a distance field on those frames.
- `cloth.ts` gowns, shawl and mantle are cut from flat patterns and dropped on the body in a small simulation. `grid.ts` body and cloth become one solid, then few triangles. `tailor.ts` joins these.
- `people.ts` the eight characters. `blossom.ts` orchids. `rig.ts` the clips. `skin.ts` weights. `glb.ts` writer. Faces and ears are mirrored so that few triangles do not look crooked.

Contract: node `<name>` is the skinned mesh, its parent `<name>-rig` holds its bones. All stand at the origin, front +Z.
The 28 bones have the same names, order and axes (unturned at rest) in all eight, but each person has bones of its own length and
so tracks of its own in every clip. This is why all eight, the child too, walk 1.3 m/s without sliding. GLTFLoader renames repeated bones (`head_1`): take them from `mesh.skeleton`.
`skirt_*` carry gowns. `prop` carries the jar, the silk and the broom; in clips where it is not needed the thing stands on the ground beside.
Materials keep their names, the colour differs by person; COLOR_0 holds shade, lips, eyes and the pinks of the orchids.
Give the head a look at somebody by turning `head` and `neck` about y.

Weak: hands are mittens with a thumb. In `carry`, `row` and `sweep` the wide sleeves of priest and merchant stretch between arm and body;
use sailor, gardener, woman-with-jar there. Only the gardener has a broom. Oars belong to the ships: hands meet at x ±0.13, about 0.9 m high.
