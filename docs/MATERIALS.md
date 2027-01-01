# Materials, climate and rocks

Every surface is a material of the shared library (names and best use: content/materials.md) in one light (src/render/look.ts). Nothing has to be done for a place to work. `src/render/matter.ts` picks a material from the surface name: `door-*` is oak, `*roof*` clay tiles, `wall*` ashlar, `foliage-*` plain colour. Look at your place first, then correct what the names got wrong.

## Assign

In `site.ts`:

    matter:{ 'house-':'plasterWarm', quay:['flagstones',1.6], trade:['oak','canvas','iron'] },
    climate:{ damp:.7, moss:.6, dust:.2, snow:0, soot:.4 },
    look:'dark',

- A key is a surface name or its beginning. The longest match wins. `''` matches everything.
- One value holds for the whole surface. A list gives one material per ink index, up to 24, so a kit that merges a house into one mesh can say per face what it is made of. A pair such as `['flagstones',1.6]` lays the bond 1.6 times larger. `'plain'` is skin, leaf and fur.
- The vertex colour is a tint. A grey shades the material, a hue dyes it, white leaves it alone. Tone darkens a face. Never paint joints, planks or grain that the material brings.
- `strokeUv` is the chart, in metres. U runs along courses and across upright boards, V points up the wall or the roof. Give each block its own offset where a bond would run through a corner. Copies of a repeated surface keep the grain at its true size.
- Curvature in `flow` (0..1 on arrises, negative in cracks) wears edges light. Without it only the relief of the material catches light.

`look` follows the realm: bright lands `bright`, Celephais and Serannian `oil`, dark towns and wastes `dark`, the watchers, the quarry, Kadath and the other worlds `print`. Set it only for an exception.

## Climate

Each value is 0..1. Damp darkens and wets the foot of walls and hollows in floors, moss needs damp corners and joints and prefers the north, dust lies on ledges, snow on whatever faces up, soot runs down walls and gathers in corners. The dark of the corners comes from the ambient occlusion. A place with floors at known heights can do better, see `standing` in baharna/paint.ts.

## Own shaders

`realmGLSL` brings everything. `impasto`, `sublime` and `carved` keep their signatures and draw the assigned material. For more control:

    settle();                                     // realm of this site, call first
    Matter m=matter(layer,chart/scale);
    m.colour=dyed(m.colour,meanOf(layer),wanted,.6);
    vec3 n=bumped(m,g,flow);                      // g and flow in view space
    aged(m,n,g,worldAt(),99.);                    // metres above ground, 99 if unknown
    lampLight+=...;                               // light of lamps and fires on this face
    return aired(lightUp(m,bumped(m,n,flow),g,flow,chart));

`wrought(n,flow,chart,tone,colour,layer,scale,share)` does all of it for one face. For cliffs and grounds without charts use `rockGLSL`: set `px` and `py`, then `laid` or `cragAt` (see hatheg-kla/runtime.ts). In the print lands a shader with its own baked light can end in `graver(value,chart,height,ink)` (see onyx-path/engrave.ts), which turns a brightness into cuts. Do not multiply light, haze or outlines on top. Do not declare `uHere`, `uMatter`, `uAge` again.

## Ground

Terrain patches only name their ground: meadow, stone, sand, snow, silt, basalt, forest, road. Joints between them, verges of loose stone, puddles after `wetness` and snow above 560 m follow by themselves. Alternate meadow and basalt in patches of 5 to 15 m on a mountain, so that turf and stones mix.

## Rocks

Use src/regions/_kit-rock instead of own flat-faced stones: boulders, a block, slabs, stones, pebbles and splinters.

    const bed:Bed={}
    const name=pick(boulders,rng)
    drop(bed,name,seat(name,x,ground(x,z),z,halfWidth,rng,normal))
    scatter(ctx,bed,{prefix:'moraine-',cellSize:80,tint:.8})

`seat` turns, tips and sinks a stone as its kind lies. `scatter` bakes the shapes with their own four levels, places them, and adds colliders from 0.42 m half width. Limit small ones in the runtime (pebbles 30 m, stones 70 m). Mix sizes steeply: for one boulder ten stones and a hundred pebbles, and let them gather in fans, along trails and at the foot of walls.

## Cost

Every `matter`, `laid` or `cragAt` call reads the library up to seven times, `cragAt` two or three times as often. Guard a second material with `if(share>.06)`. A ground that brings its own snow and water needs no `aged`. Measure with the same views in the same order: Leng took 10.5 ms as the first view of one run and 13.7 ms as the third of the next.

## Oil

In Celephais and Serannian the thing comes first and the paint second. `marble` becomes dressed blocks there: `coursed(chart,size,of)` cuts them, returns the joint and moves the strokes with the block, so that none crosses a joint. Each block has one mixed colour of rose, cream or lilac, its strokes differ little. Set before `wrought` or `lightUp`: `brush` (share of paint, 0 for metal, glass, awnings and skin), `breadth` (size of a stroke, 1 on walls, 1.9 underfoot, 5 and more on hills), `ridge` (raised ends, 0 on clothes). `mossy=0.` keeps moss off wood and metal in every look.

## Open land

Sky, turf, trees, stones and air of the bright countries follow from the map. A place asks for more, never for less.

- Trees: `const plants=garden(ctx)`, `plants.add(kind,x,y,z,yaw,size)`, `plants.bake()` once, and `attachGarden(rt)` in the runtime. Size 1 is the natural height in src/flora/kinds.ts. Kinds: oak, ash, elm, poplar, cypress, apple, willow, pine, larch, birch, umbrella, thorn, olive, ginkgo, gold-ginkgo, orange, the dream trees lamp and parasol, the bushes hawthorn and gorse. A row of hawthorn every 2.1 m is a hedge. Four individuals of each are chosen by themselves. Colliders for trunks are included. In Celephais `garden` keeps the painted trees.
- Low plants through the same call: grass, meadow, poppy, iris, lavender, reeds, rose. They end at 70 m, so set them where people walk.
- A new kind is a line in kinds.ts and, if it needs new leaves, a drawing in src/flora/bake/leaves.ts. `pnpm bake` rebuilds the atlas and the forms.
- Turf grows on every page of the terrain that says meadow or forest, thinner on stone, and keeps off whatever is built. `src/flora/bake/plots.ts` runs after every bake and prints the footprint of all places, 25 cm to a cell, from their own triangles near the ground, so nothing has to be declared. Loose things are known by name (its `loose` pattern). Trees and hedges of the open land still keep out of the radius of a site. The turf draws itself in src/flora/turf.ts and takes its colour from `swardAt` in src/flora/sward.ts, the same function that colours the ground, so change colours only there. A ground of your own that meets the open land should call it too.
- Fields, hedges, walls and flocks lie round the towns in `tilled` of src/flora/fields.ts. Script and shader read one pattern. Change both halves of that file together.
- Leaves are pruned by distance and the rest grow by as much. `kept` in forest.ts holds the law. Never swap models by hand.
- Clouds: `weather` in src/render/clouds/weather.ts says where they stand. `overcast` sets the share by country and hour. The vault is painted in strips by dome.ts, and the shadows in composite.ts use the same map, so they fall under the clouds one sees.
- Haze and morning mist are laid on once in composite.ts for everything. A site's own haze comes on top, keep `hazeDistance` above 9000 in bright lands.
