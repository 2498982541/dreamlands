# Dreamlands materials

Pass a layer from `materials[name].layer` and continuous chart coordinates in metres to `matter`. The side below is the span of one square tile. Use the chart’s U axis along masonry courses and across upright boards, reeds, bark and furrows. Keep V pointing up a roof slope. The normal is in tangent space. Colour is linear and cavity is 1 on an exposed face.

In `?shot=_lab-materials&view=N`, views 0–8 and 76–89 show walls, floors and spheres. For a flat panel use 9 plus the layer at 60 m or 90 plus the layer at 300 m. Run `pnpm verify:materials` after baking to check memory and camera motion and save both sets of panels in scratch.

| Layer | Name | Tile side (m) | Best use |
| ---: | --- | ---: | --- |
| 0 | `porphyry` | 2.56 | Rose-purple ashlar for Baharna streets, retaining walls and stepped approaches |
| 1 | `limestone` | 2.4 | Pale ashlar for sunlit houses, garden walls and arcades |
| 2 | `trim` | 1.45 | Finely tooled stone for jambs, arches, lintels and cornices |
| 3 | `flagstones` | 2.76 | Worn slabs for steps, terraces and old courtyards |
| 4 | `cobbles` | 1.62 | Rounded city setts for busy lanes and gutters |
| 5 | `plasterWarm` | 2.8 | Cracked ochre render for southern houses and courtyard walls |
| 6 | `plasterPale` | 2.2 | Chalky aged plaster for sheltered facades and interiors |
| 7 | `oak` | 1.68 | Nailed planks for doors, piers and old floors |
| 8 | `iron` | 0.85 | Wrought iron for straps, hinges and grilles |
| 9 | `clayRoof` | 3.4 | Burnt red barrel tiles for warm town roofs |
| 10 | `terracotta` | 1.25 | Grainy fired clay for pots, pipes and ridge ornaments |
| 11 | `strata` | 6.8 | Bedded mountain faces and exposed ledges on the Hatheg climb |
| 12 | `granite` | 2.8 | Split granite for freestanding boulders and talus |
| 13 | `scree` | 2.25 | Loose broken rock for steep slopes and path margins |
| 14 | `path` | 2.35 | Packed earth and embedded gravel for walked trails |
| 15 | `turf` | 1.55 | Sparse alpine turf over soil at the treeline |
| 16 | `snow` | 2.1 | Wind-packed snow for summits and cold passes |
| 17 | `dryStone` | 3.6 | Black dry masonry for Leng huts and low walls |
| 18 | `slate` | 2.36 | Overlapping slate for cold and rain-darkened roofs |
| 19 | `frozenEarth` | 2.07 | Frost in trampled tracks and village yards |
| 20 | `timber` | 2.07 | Dark weathered boards for shutters, sheds and palisades |
| 21 | `marble` | 3.2 | Veined white masonry for Celephais and Serannian |
| 22 | `turquoise` | 1.68 | Glazed ceramic for fountains, friezes and domes |
| 23 | `bronze` | 1.12 | Gilded bronze for gates, lanterns and capitals |
| 24 | `onyx` | 2.42 | Chiselled dark onyx for quarry cuts and unfinished monuments |
| 25 | `wool` | 0.48 | Heavy woven wool for cloaks, blankets and hangings |
| 26 | `limewash` | 2.85 | Chalk-white wash over uneven stone on rural houses |
| 27 | `daub` | 1.56 | Cream straw daub between exposed timbers |
| 28 | `thatch` | 1.14 | Bundled reeds on cottages and farm buildings |
| 29 | `brick` | 2.1 | Weathered red brick for chimneys, lanes and old town walls |
| 30 | `shingles` | 1.6 | Split wooden shingles for roofs and small gables |
| 31 | `sandstone` | 3.48 | Sun-worn ochre ashlar for desert towns and temple walls |
| 32 | `mudBrick` | 2.08 | Rounded adobe courses for courtyards and desert houses |
| 33 | `alabaster` | 1.76 | Polished honey-white stone for Thran columns, screens and sculpture |
| 34 | `copper` | 2.4 | Seamed verdigris sheet for cupolas, flashings and roofs |
| 35 | `lacquer` | 1.06 | Red lacquer over fine wood grain for doors, screens and hull trim |
| 36 | `canvas` | 0.32 | Undyed coarse cloth for sails, awnings and tents |
| 37 | `silk` | 0.54 | Brocaded silk for banners, canopies and ceremonial robes |
| 38 | `leather` | 0.56 | Worn hide for saddles, harnesses and travelling gear |
| 39 | `pebbles` | 1.48 | Rounded river pebbles set in mortar for paths and quays |
| 40 | `basalt` | 3.42 | Fluted column sides for the towers and quays of Dylath-Leen |
| 41 | `basaltPaving` | 2.82 | Hexagonal basalt ends for Dylath-Leen squares and causeways |
| 42 | `polishedOnyx` | 2.36 | Faintly veined black stone for Inganok floors and polished walls |
| 43 | `inlaidOnyx` | 2.36 | Gold fillets in black stone for Inganok thresholds and ceremonial panels |
| 44 | `cyclopean` | 6 | Grey granite courses 1.5 m high for the ramparts of Kadath |
| 45 | `monastery` | 5.34 | Huge rough stones for the monastery of Leng |
| 46 | `soot` | 2.81 | Smoke-blackened masonry for furnaces, vaults and burned walls |
| 47 | `bone` | 0.74 | Aged ivory surfaces for exposed bones, tusks and ossuaries |
| 48 | `skullGravel` | 2.18 | Broken bones and scattered crania for the floor of Pnath |
| 49 | `blackMud` | 1.63 | Wet dark mud for marshes, ruts and low banks |
| 50 | `meadow` | 2.36 | Green pasture with broadleaf plants for fields seen from overhead |
| 51 | `furrows` | 3.2 | Ploughed loam in parallel ridges for cultivated land |
| 52 | `forestFloor` | 1.62 | Fallen leaves, roots and humus in the Enchanted Wood |
| 53 | `oakBark` | 1.52 | Deeply fissured bark for old trunks and boughs |
| 54 | `deadBark` | 1.33 | Bleached, peeling bark for dead trees |
| 55 | `moss` | 2.69 | Damp stone with spreading moss for shaded boulders and wet ruins |
| 56 | `fungus` | 1.19 | Mottled raised skin for giant fungi in the underworld and on the moon |
| 57 | `lava` | 1.7 | Porous red-brown volcanic rock on Ngranek |
| 58 | `ash` | 1.92 | Ash and dark cinders for volcanic slopes and burnt ground |
| 59 | `dune` | 2.6 | Wind-rippled sand for exposed dunes |
| 60 | `blackSand` | 1.82 | Dark volcanic sand with embedded flints |
| 61 | `wetSand` | 2.2 | Damp shore sand below the high-water line |
| 62 | `ice` | 4.52 | Blue glacier ice with frosted fractures |
| 63 | `glassCliff` | 5.4 | Dark green vitreous cliffs beneath Ilek-Vad |
| 64 | `lunarCrust` | 4.8 | Grey impact dust and cracked crust on the moon |
| 65 | `coralStone` | 2.8 | Cut blocks encrusted with coral and barnacles in the sunken city |
| 66 | `lichenMarble` | 3.2 | Lichen-covered marble ruins at Sarnath and Olathoe |
