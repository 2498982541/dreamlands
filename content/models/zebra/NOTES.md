# Zebra: notes

`node content/models/zebra/build.ts [out.glb]` makes the model from nothing in 5 s. Shared code in `../_beasts/`.
- Body: lofts for trunk, neck, head and legs with the great muscles as ellipsoids, blended into one skin.
- Stripes are one scalar field (`stripes`): over neck and barrel into the broad fan of the rump, rings on the legs, fine lines on the face. The skin is cut along its zeros before it is thinned, so borders are sharp without a texture. Black and white are COLOR_0 on `hide` and `hair`.
- 6,893 triangles, 28 bones. Empties: `seat` under `body`, `lead` under `head`. Ten silver bells hang from breast strap and collar.
- Speeds to move the root at: `walk` 1.5 m/s, `trot` 4 m/s, `gallop` 14 m/s (strides 1.65, 3.0, 7.7 m). Feet miss the ground track by at most 1, 5 and 3 cm, at touchdown and lift-off.

Weak: stripes are the same on both sides; the bells follow the skin and do not swing by themselves; stirrups hang free, a rider's feet must be put to them.
