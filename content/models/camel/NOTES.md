# Camel: notes

`node content/models/camel/build.ts [out.glb]` makes the model from nothing in 4 s. Shared code in `../_beasts/`.
- One skin from lofts: trunk, hump, the bow of the neck, long low skull with heavy brow and split lip, padded feet with two nails.
- Load after people.png: striped rug, crossed trees before and behind the hump, four baskets with bales, ropes, saffron tassels. It follows only the trunk (`laden`), never the legs.
- 6,810 triangles, 29 bones. Empties: `seat` on the rug over the hump, `lead` under the noseband.
- `walk` is an amble, 1.3 m/s, stride 2.08 m, 1.6 s. `kneel` is the lying pose only; blend into it from `stand` over about 1.5 s.

Weak: the straight blend from `stand` to `kneel` lowers all four legs at once, a camel goes down in front first; the folded knees show some pinched skin; tassels do not swing.
