# Temple of Nath-Horthath

Build: `node models/temple/opus/build.ts` (2 s, fixed seeds, needs only three and @gltf-transform/core).

- `measures.ts`: every dimension and the materials, read off the sheet at 0.0585 m per pixel. Change proportions and colours here.
- `kit.ts`: mouldings as drawn profiles (torus, cavetto, ovolo, cyma), run along plans or arches or turned; ashlar with mitred joints; coffers; GLB writer.
- `ginkgo.ts`: the leaf, vine and spray, the one ornament behind every relief. `column.ts`, `arcade.ts`, `dome.ts`, `doors.ts`, `exterior.ts`, `interior.ts`: the parts. `build.ts`: placing.

Nodes: `door-left`, `door-right` pivot on their hinges (closed at rotation 0, now 60 degrees); `capital` is one of six. 338 nodes, 33 meshes.

Drawn triangles (limit 180,000), rounded: columns and responds 40,000; arcades 38,000; frieze and sprays 24,000; dome, drum and crown 19,000;
hall, vaults, inner dome, altar and floor 43,000; walls, entablature, podium, stairs, roof, ceiling and doors 17,000.

Choices where the sheet is silent or contradicts itself
- Pediment apex: 23.2 m in the front view, 19.9 m in the side view. Built at 23.0, so the porch roof stands higher from the side than drawn.
- Dome radius: 10.5 m in front, 11.4 m from the side. Built at 11.0.
- 32 small eyes in the drum frieze are my addition; they light the hall. The back wall with three blind arches and the hall are invented.

Next: a carved scroll ground on the doors, veined marble in the shader, baked occlusion in COLOR_0, an LOD for frieze and colonnettes.

Doubts
- Tiles are tone steps per facet, without joints, except on the door frame. On the big roof they can read as a chequerboard.
- Shells are open where nobody can see (undersides, backs), so check.ts counts open edges. 338 nodes want instancing in the engine.
- Metalness is kept at 0.2 because the shared renderer has no environment map; raise it in the game.
