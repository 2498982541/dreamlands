# Nath-Horthath, Celephais
From the worktree root run `tools/heavy.sh node models/temple/astra/model.ts` with Node 24.
The timed build took 19 s. A second build matched byte for byte. No external assets or randomness.
I used 530 px for 31 m. The front gives the column spacing and pediment, the side gives the five bays and ridge.
The elevations disagree on dome width and ridge height. I chose a round dome and a raised pediment above the lower ridge.
The 28.94 × 50.892 m footprint is centred at grade. Floor height is 3.2 m. Both doors open inward 45°.
The same mesh hangs on both hinges. Closed Y rotations are 0 and π respectively for door-left and door-right.
Profile sweeps, fluted sections and pleated leaf lofts supply the relief. Short-range occlusion is baked into vertex colours.
The invented hall has transverse ribs, pendentives, a second dome surface, a stone compass and a basin under a gilt tree.

## Drawn triangles including repeats
- Podium, stairs and pavement 9,830
- End walls, niches and corner piers 7,448
- Portal and leaves 15,916
- Arcades, returns and inner piers 22,708
- Engaged pilasters 2,828, six shafts 21,648, capitals 33,756
- Cornices and straight friezes 11,122, pediment and sloped roof 4,213
- Drum, circular frieze, exterior dome and crown 15,274
- Vault, transverse ribs, interior dome and leaves 10,968, sanctuary and basin 7,308
- Total 163,019 drawn and 79,793 stored across 32 meshes and 90 nodes

The shared check passed. Its 33,327 open edges include material boundaries, fitted parts and unbacked relief.
The assembly is not a single watertight solid. Ray grids found no gaps through the sampled solid architectural surfaces.
I am least certain of the pediment in profile. Next I would refine its returns and batch fixed trim for game use.
The raw scene has 279 primitive placements before the game’s instancing or batching.
