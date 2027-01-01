See "Open land" in docs/MATERIALS.md for the use of trees, turf and fields.

In a site bake include `src/flora/*.ts` in inputs. Make a single `const plants=garden(ctx)` from index.ts.
Call `plants.add(kind,x,y,z,yaw,size)` in local metres, then `plants.bake()` once.
Call `attachGarden(rt)` from render/extensions/flora.ts in the site's attach. Trees arrive as rows of
numbers and draw from the shared library build/assets/flora, made by src/flora/bake.
The six stone finishes are stone, basalt, onyx, marble, sandstone and granite. Prefix with boulder-, slab- or scree-.
Prefer src/regions/_kit-rock for new stones.

`groundCover` in cover.ts plants the open land around the traveller. `release()` it before the world goes.
