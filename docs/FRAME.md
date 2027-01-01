# The price of a frame

Measured on the client's card (RTX 4060 Laptop) at 2560x1440, half past twelve, camera always turning a little.

    node tools/node/price.ts <out> [--views skai,bridge] [--tiers high,ultra] [--passes] [--drift] [--bundle dir] [--try file.js]

## How to trust a number

- A small fixed piece of arithmetic is drawn before and after every series. Its price is the clock of the card. A row counts when both agree, here 0.98 to 1.02 ms. While the card wakes up the tool waits until it repeats itself.
- The frame time is the interval between two frames while they overlap, as in play, not the time of one frame alone. The timer of the card (gpu) is read apart from it.
- Direct3D answers many short timer queries in one frame with zero. `--passes` therefore times one pass per frame. The passes add up to the frame within 0.3 ms in most rows and 1 ms at worst.
- A picture is saved beside each row. A page with an error in the console, or an empty target, fails: black pictures are fast.
- The job has the card for itself. `shoot.ts --time` does the same for one shot and says whether the value was steady.

## The merged world, 24 December

Before is the world with the Enchanted Wood, Dylath-Leen, the turf, Thran and the underworld merged. Ultra, 2560x1440, half past twelve, no passes timed. Two runs of one view differ by up to 0.5 ms.

| View | Frame ms before | after | Slowest 1 % before | after | Draw calls before | after | Triangles before | after |
|---|---|---|---|---|---|---|---|---|
| hatheg | 15.7 | **12.9** | 18.8 | 14.1 | 617 | 731 | 4.59 M | 3.63 M |
| yeiroth-1 | 15.3 | **13.4** | 16.7 | 14.3 | 738 | 758 | 2.80 M | 2.67 M |
| oukranos | 14.7 | **13.3** | 15.8 | 15.8 | 896 | 965 | 4.32 M | 4.37 M |
| ulthar-5 | 14.7 | **14.9** | 16.7 | 17.6 | 973 | 913 | 3.85 M | 3.96 M |
| pass | 14.1 | **11.1** | 14.9 | 12.1 | 860 | 820 | 4.18 M | 3.08 M |
| drinen-1 | 13.8 | **12.2** | 15.0 | 13.3 | 134 | 154 | 1.65 M | 1.64 M |
| golden | 13.6 | **11.4** | 14.5 | 12.2 | 495 | 432 | 2.12 M | 1.96 M |
| rokol-1 | 13.5 | **10.9** | 14.4 | 12.2 | 94 | 113 | 1.37 M | 1.37 M |
| hatheg-kla-0 | 13.0 | **11.0** | 14.6 | 14.4 | 564 | 626 | 4.31 M | 3.57 M |
| bridge | 12.8 | **11.8** | 15.5 | 13.4 | 916 | 958 | 4.05 M | 3.99 M |
| edge | 12.5 | **12.5** | 14.2 | 13.8 | 814 | 774 | 2.81 M | 2.78 M |
| skai | 12.3 | **11.4** | 14.7 | 12.8 | 440 | 468 | 3.04 M | 2.94 M |
| wood | 12.2 | **12.2** | 13.7 | 15.2 | 799 | 747 | 2.41 M | 2.47 M |
| hatheg-0 | 12.1 | **10.3** | 12.9 | 12.1 | 563 | 430 | 2.57 M | 2.15 M |
| dylath | 12.0 | **12.2** | 13.1 | 13.2 | 285 | 294 | 2.24 M | 2.24 M |
| farms | 12.0 | **10.1** | 13.8 | 11.0 | 725 | 458 | 3.63 M | 2.66 M |
| skaitwo | 11.9 | **12.1** | 13.9 | 13.8 | 294 | 303 | 2.29 M | 2.29 M |
| nir-0 | 11.6 | **10.5** | 13.6 | 13.2 | 884 | 892 | 3.04 M | 3.16 M |
| parg-1 | 11.5 | **11.7** | 12.3 | 12.7 | 172 | 183 | 1.89 M | 1.88 M |
| sydathria-0 | 11.4 | **10.4** | 12.0 | 11.4 | 169 | 200 | 2.07 M | 2.10 M |
| thran-1 | 11.2 | **11.1** | 12.3 | 13.2 | 370 | 380 | 1.92 M | 1.94 M |
| market | 10.8 | **9.7** | 11.9 | 11.8 | 595 | 577 | 3.06 M | 2.96 M |
| underground-sea-0 | 10.5 | **12.1** | 11.1 | 12.5 | 152 | 188 | 1.20 M | 1.25 M |
| oukranos-1 | 10.3 | **10.3** | 12.0 | 12.0 | 689 | 716 | 3.91 M | 3.79 M |
| street | 10.3 | **9.6** | 11.3 | 11.0 | 925 | 970 | 3.40 M | 3.41 M |
| flaunth-0 | 10.1 | **9.4** | 10.7 | 10.1 | 196 | 276 | 1.09 M | 1.74 M |
| mt-lerion-0 | 9.3 | **7.7** | 10.5 | 8.7 | 374 | 216 | 1.77 M | 1.05 M |
| sarkomand-0 | 9.1 | **9.0** | 9.5 | 9.6 | 257 | 271 | 1.56 M | 1.63 M |
| quarry | 9.1 | **9.2** | 10.5 | 10.3 | 1031 | 1034 | 2.33 M | 2.28 M |
| pnath-0 | 8.7 | **9.1** | 9.1 | 9.6 | 171 | 171 | 1.16 M | 1.16 M |
| gug-city-0 | 8.1 | **7.6** | 8.5 | 8.4 | 314 | 318 | 1.11 M | 0.74 M |
| fungus-forest-0 | 8.0 | **8.3** | 8.6 | 8.8 | 230 | 230 | 1.74 M | 1.74 M |
| zin-0 | 7.7 | **7.4** | 8.9 | 8.4 | 141 | 139 | 0.63 M | 0.61 M |
| thran-0 | 7.5 | **8.6** | 8.6 | 9.7 | 408 | 372 | 2.12 M | 2.41 M |
| koth-0 | 5.8 | **5.7** | 6.5 | 6.7 | 180 | 180 | 0.38 M | 0.36 M |
| kadath-0 | 5.0 | **5.0** | 5.7 | 5.5 | 398 | 406 | 1.01 M | 1.07 M |
| leaf | not in the list | **11.6** | | 13.1 | | 735 | | 2.36 M |
| tanarian-hills-0 | not in the list | **13.5** | | 15.3 | | 604 | | 1.59 M |

| View | Dusk (19) before | after | Night (23) before | after |
|---|---|---|---|---|
| Road to Hatheg-Kla | 15.6 | **12.8** | 15.4 | **12.9** |
| Yeiroth from the air | 15.1 | **13.1** | 15.0 | **13.4** |
| Oukranos road | 14.1 | **13.0** | 14.5 | **13.5** |
| Ulthar from the air | 15.4 | **14.8** | 15.3 | **13.9** |
| Skai road | 12.2 | **11.4** | 12.1 | **11.3** |
| Dylath road | 12.1 | **12.1** | 12.1 | **12.0** |
| Ulthar street | 10.3 | **9.7** | 9.7 | **9.6** |
| Celephais market | 10.7 | **10.9** | 10.5 | **10.7** |

The surface has no rain. It falls in one spot of the Tanarian hills only and was not timed.

Moving: from the Gate through the wood to Ulthar on ultra at 2560x1440, 12,830 frames, median 8.1 ms, mean 7.8, 99 of 100 frames within 18.8 ms. 1.8 % are over 16.7 ms.

| View | High | Slowest 1 % | Medium | Slowest 1 % |
|---|---|---|---|---|
| Road to Hatheg-Kla | 11.9 | 13.5 | 9.5 | 10.9 |
| Yeiroth from the air | 12.5 | 14.1 | 10.1 | 11.6 |
| Oukranos road | 12.2 | 12.8 | 8.6 | 9.3 |
| Ulthar from the air | 12.9 | 14.2 | 9.7 | 11.3 |
| Skai road | 10.4 | 11.8 | 8.6 | 9.7 |
| Bridge | 11.3 | 13.0 | 9.4 | 11.1 |
| Ulthar street | 8.7 | 10.4 | 7.2 | 8.9 |
| Celephais market | 9.9 | 11.5 | 8.0 | 8.8 |

### What was taken away

- **Programs that never run.** On Direct3D a fragment program costs by what it contains, even behind a branch that is never taken: the floor of the Enchanted Wood cost every meadow 1.2 ms. The surface has two programs now. OPEN knows no dark country, no oil and no shallows. `terrain/shares.ts` knows in which of sixteen directions round the eye the full one is needed, `clipmap.ts` splits each ring there. The other worlds have their own, DEEP.
- **Never draw the two halves over each other** and discard: a `discard` alone runs to the end of the program, and both are paid for.
- **Bright places** drop the woodcut and the oil in the same way (`#define OPEN` in material.ts), unless their paint asks for them.
- **Fineness by the size of the thing.** A cell of boulders chose its level by the size of the cell. It now chooses by the size of a boulder where the difference is well below a pixel. Large cells are drawn in quarters.
- **Behind the mountains.** A place that stands behind the land on every ray across its whole width is not drawn (`stream/behind.ts`). Trees do not count as cover: one step aside and the city shows through them.

Tried and taken back because one sees it: skylines instead of far cities (saves 1.8 ms at Oukranos and 3.1 ms at Yeiroth, but Celephais becomes white blocks), the ground without its relief. Without measurable gain: narrower cross-fades, fewer brush stamps.

### Still over the mark

Ulthar and Yeiroth from the air, the Oukranos road and the Tanarian hills (view 0). From the air the ground fills the picture: 3 to 7 ms of colour. The next step there is a ground paint kept in a texture and renewed as the eye moves. For the cities it is a finer resident outline of Celephais, some 20,000 triangles instead of 1,500, so that the far city can be one draw.
The limits of 2.5 M triangles and 800 calls are kept by neither the bridge, Ulthar, Oukranos nor the road to Hatheg-Kla. The counts hold both passes, so every thing counts twice.

## Snow and the dark lands, 25 December

Old and new ground alternate in one page, ultra, 2560x1440, noon, GPU ms divided by the reference drawn beside each. Repeats to about 0.1 ms unless the clock of the card changes.

| View | Land before | after | Frame before | after |
|---|---|---|---|---|
| zobna-1 | 12.1 | **8.4** | 16.9 | **13.1** |
| unknown-lands-1 | 10.7 | **8.4** | 15.3 | **13.0** |
| daikos-0 | 6.9 | **5.3** | 11.6 | **10.0** |
| mt-thurai-1 | 7.1 | **6.8** | 13.6 | **13.4** |
| jaren-1 | 5.5 | **5.5** | 11.4 | **11.3** |
| darkwood-1 | 8.1 | **8.0** | 15.8 | **16.1** |
| house-of-worm-1 | 10.0 | **9.9** | 15.0 | **15.0** |

- **Under full snow nothing is read.** Where snow would hide even the highest, barest stone, the loop of the land starts at the snow (`buried`). Not a tone changes. Ground without snow gains nothing.
- The code for Aran and for the eye under water costs Zobna 1.5 ms without ever running. Either one gone is enough, and turning the early return into a last choice does not help. It takes a program of its own for the dark surface, which would link at the start.
- The cuts, the air and the four samples have hardly a price. Half of the land is still the library.

## First round, before and after

| View | Tier | Frame ms before | after | Slowest 1 % before | after | CPU before | after | Draw calls after | Triangles |
|---|---|---|---|---|---|---|---|---|---|
| Skai road | ultra | 16.3 | **11.9** | 23.3 | 13.3 | 6.3 | 5.2 | 390 | 2.48 M |
| Skai road | high | 15.2 | **11.4** | 19.9 | 12.0 | 5.1 | 4.9 | 343 | 2.47 M |
| Bridge | ultra | 16.1 | **12.1** | 21.5 | 15.6 | 7.7 | 6.6 | 820 | 3.55 M |
| Bridge | high | 15.4 | **11.6** | 22.8 | 13.4 | 7.3 | 6.3 | 822 | 3.53 M |
| Ulthar farms | ultra | 16.3 | **11.9** | 18.3 | 14.1 | 7.1 | 6.0 | 698 | 3.50 M |
| Ulthar farms | high | 15.1 | **11.1** | 16.7 | 12.3 | 4.8 | 4.6 | 514 | 3.15 M |
| Ulthar street | ultra | 16.1 | **9.9** | 23.6 | 11.0 | 7.1 | 6.3 | 884 | 3.00 M |
| Ulthar street | high | 14.9 | **9.4** | 20.3 | 10.4 | 6.2 | 5.7 | 884 | 2.86 M |
| Celephais market | ultra | 16.0 | **10.4** | 19.1 | 11.3 | 5.9 | 4.9 | 594 | 3.00 M |
| Celephais market | high | 14.6 | **9.7** | 17.3 | 11.0 | 5.1 | 4.8 | 553 | 2.87 M |
| Thran avenue | ultra | 17.7 | **8.0** | 19.9 | 8.6 | 5.9 | 3.8 | 331 | 1.79 M |
| Thran avenue | high | 17.0 | **7.6** | 19.5 | 8.7 | 5.3 | 3.7 | 297 | 1.63 M |
| Quarry rim | ultra | 16.3 | **8.8** | 17.8 | 10.7 | 4.4 | 3.8 | 972 | 2.35 M |
| Quarry rim | high | 15.1 | **8.4** | 17.7 | 9.2 | 4.0 | 4.0 | 1029 | 2.20 M |
| Golden valley | ultra | 17.7 | **13.1** | 19.5 | 14.2 | 4.9 | 3.2 | 484 | 2.05 M |
| Golden valley | high | 16.8 | **12.8** | 18.2 | 13.8 | 4.8 | 3.0 | 489 | 2.00 M |

Ultra, GPU ms per pass, before → after

| Pass | Skai road | Bridge | Ulthar farms | Ulthar street | Celephais market | Thran avenue | Quarry rim | Golden valley |
|---|---|---|---|---|---|---|---|---|
| Land | 4.3 → 4.8 | 4.2 → 4.3 | 3.1 → 2.2 | 2.4 → 0.6 | 1.8 → 1.2 | 3.3 → 0.6 | 3.8 → 1.2 | 3.8 → 4.4 |
| Sites | 1.3 → 1.0 | 3.1 → 2.9 | 3.0 → 3.0 | 4.8 → 4.3 | 5.9 → 4.9 | 5.4 → 3.4 | 5.8 → 4.2 | 3.8 → 3.6 |
| Trees | 2.0 → 1.7 | 1.3 → 1.3 | 3.1 → 3.1 | 1.6 → 1.4 | 0.6 → 0.5 | 1.0 → 0.7 | 0.1 → 0.0 | 0.9 → 0.6 |
| Turf | 1.0 → 0.9 | 0.1 → 0.1 | 0.2 → 0.3 | 0.2 → 0.2 | 0.1 → 0.1 | 0.0 → 0.0 | 0.1 → 0.1 | 1.2 → 1.2 |
| Water | 0.3 → 0.4 | 0.3 → 0.6 | 0.3 → 0.4 | 0.4 → 0.4 | 0.2 → 0.3 | 0.3 → 0.4 | 0.3 → 0.5 | 0.3 → 0.4 |
| Actors, sky | 0.5 → 0.7 | 0.8 → 0.7 | 0.4 → 0.6 | 0.5 → 0.6 | 0.8 → 0.8 | 0.2 → 0.4 | 0.5 → 0.4 | 0.3 → 0.5 |
| Sun maps | 0.3 → 0.2 | 0.2 → 0.3 | 0.3 → 0.2 | 0.3 → 0.3 | 0.3 → 0.4 | 0.3 → 0.3 | 0.2 → 0.1 | 0.3 → 0.3 |
| Occlusion | 0.4 → 0.3 | 0.4 → 0.3 | 0.5 → 0.4 | 0.5 → 0.4 | 0.3 → 0.3 | 0.5 → 0.4 | 0.2 → 0.2 | 0.4 → 0.4 |
| Clouds, mist | 0.0 → 0.0 | 0.0 → 0.0 | 0.0 → 0.0 | 0.0 → 0.0 | 0.0 → 0.0 | 0.0 → 0.0 | 0.4 → 0.4 | 0.0 → 0.0 |
| Resolve | 0.6 → 0.6 | 0.5 → 0.5 | 0.5 → 0.5 | 0.5 → 0.5 | 0.6 → 0.6 | 0.6 → 0.6 | 0.6 → 0.6 | 0.7 → 0.7 |
| Post, temporal, present | 1.3 → 1.3 | 1.3 → 1.3 | 1.3 → 1.4 | 1.3 → 1.3 | 1.4 → 1.4 | 1.4 → 1.4 | 1.2 → 1.2 | 1.5 → 1.2 |

High, GPU ms per pass, after

| Pass | Skai road | Bridge | Ulthar farms | Ulthar street | Celephais market | Thran avenue | Quarry rim | Golden valley |
|---|---|---|---|---|---|---|---|---|
| Land | 4.6 | 4.2 | 2.2 | 0.6 | 1.2 | 0.6 | 1.1 | 4.2 |
| Sites | 1.0 | 2.8 | 2.5 | 4.1 | 4.6 | 2.6 | 3.9 | 3.4 |
| Trees | 1.7 | 1.3 | 3.6 | 1.3 | 0.5 | 0.7 | 0.0 | 0.5 |
| Turf | 0.9 | 0.1 | 0.3 | 0.1 | 0.1 | 0.0 | 0.1 | 1.2 |
| Water | 0.3 | 0.5 | 0.4 | 0.4 | 0.2 | 0.3 | 0.4 | 0.3 |
| Actors, sky | 0.6 | 0.7 | 0.5 | 0.5 | 0.7 | 0.3 | 0.4 | 0.4 |
| Sun maps | 0.2 | 0.3 | 0.4 | 0.3 | 0.3 | 0.3 | 0.1 | 0.2 |
| Occlusion | 0.3 | 0.3 | 0.4 | 0.4 | 0.3 | 0.4 | 0.2 | 0.4 |
| Clouds, mist | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.0 | 0.4 | 0.0 |
| Resolve | 0.5 | 0.4 | 0.4 | 0.4 | 0.5 | 0.4 | 0.5 | 0.6 |
| Post, temporal, present | 1.3 | 1.3 | 1.4 | 1.3 | 1.1 | 1.1 | 1.2 | 1.5 |

Processor, ultra, ms after (traversal and draw calls)

| Stage | Skai road | Bridge | Ulthar farms | Ulthar street | Celephais market | Thran avenue | Quarry rim | Golden valley |
|---|---|---|---|---|---|---|---|---|
| visibility | 1.4 | 2.1 | 1.8 | 1.9 | 1.3 | 0.7 | 1.5 | 0.9 |
| colour | 1.4 | 2.1 | 1.8 | 1.8 | 1.3 | 0.7 | 1.4 | 1.0 |
| shadow | 0.2 | 0.5 | 0.2 | 0.3 | 0.3 | 0.2 | 0.1 | 0.1 |
| cascades | 0.4 | 0.4 | 0.4 | 0.4 | 0.4 | 0.3 | 0.3 | 0.2 |

## First round, what was taken away

- **Waiting.** The graph read back the last picture before it began the next, so the card stood still 4 to 5 ms of every 16. It now waits for the picture before the last one. No pixel changes, the input is one frame older at most.
- **Matter behind walls.** The visibility pass knows the nearest distance. A fragment that lies behind it at the pixel and at its four neighbours gets a flat dark colour instead of its material, the land is cut away there and the sky closes the crack in the same dark. Water is no cover. Only the colour pass may use this (`uCover`): Celephais, Gnorri and the moon draw their own depth with the same materials.
- **Materials that cannot show.** `two()` mixes by height, and below a certain share the second matter has no part whatever its height. The land no longer reads it. Full rock no longer reads the grass under it.
- **The four countries round a point** were read three times, once for each colour.
- **One light for two pigments.** Scenery and boats lit oil and woodcut separately with the same function.

The open land itself did not get cheaper: on the Skai road and in the golden valley it costs 0.5 ms more than before, for the test and for the loop that shortens the compile. The material library is half of its price there (1.9 ms), the colour of the grass another 1.0 ms.

Kept on purpose: 4x MSAA in motion on ultra. 2x saves about 0.1 ms in the resolve and its edges are a little harder while turning. Shadow taps and brush marks have no measurable price.

## Programs and stalls

- Integer attributes that are not normalised make ANGLE compile the vertex program a second time at the first draw, 190 to 690 ms each. Positions and inks are normalised now, the shader multiplies by the range (`native`, `short`). New integer attributes that feed floats must be normalised too.
- A long shader is slow to compile, not slow to draw: the paving of Celephais wrote out eleven ways and eleven rosettes. Each one covers what is under it, so a loop looks for the last and lays only that.
- FXC writes loops out again when they store into arrays, have constant ends and read textures with implicit derivatives. Keep the last turn dynamic and use `textureGrad` or `textureLod`.
- Full-screen programs link side by side at the start, the ships from the first second, the ground of other worlds after the start.
- "Linked" is not "finished". A program met on the way rests 2.5 s before its first use, while the old level of detail draws. A 65 ms stall before Dylath-Leen is gone since.
- Sixteen textures is the limit of a pass. Water uses all, land has all but none left with `uCover`.

## Start and ride

| | First | Round one | Now | Now, text without blur |
|---|---|---|---|---|
| First start, ultra | 34.5 s | 14.7 s | 15.2 s | |
| Second start | 8.1 s | 7.9 s | 6.2 s | |
| Gate to Dylath-Leen, steps over 25 ms / over 50 ms | 79 / not counted | 12 / 7 | 12 / 9 | **1 / 0** |
| its first frame | not counted | 852 ms | under 25 ms | |
| Dylath-Leen to Celephais, over 25 ms / over 50 ms | not ridden | not ridden | 5 / 2 | **3 / 0** |

The rides run on `high` at 1280x720 with the card to itself and draw every second step. `pnpm gpu:journey` draws checkpoints only and shows fewer stalls than there are.

**The stalls come from the text, not from the world.** With the interface invisible the way from the Gate to Ulthar has no step over 25 ms. `ui/index.ts` fades a line in with `filter: blur(2px)`. Chrome paints it anew in every frame, four wide shadows included, in the process that also draws the world. The next frame then waits up to 270 ms in `getBufferSubData`. The last column is measured with the blur left out.

The ground of the other worlds is compiled behind the title now. That was the 852 ms of the first frame.
