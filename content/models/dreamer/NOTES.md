# The dreamer
Build with `tools/heavy.sh node content/models/dreamer/build.ts` and pack with
`tools/heavy.sh node src/creatures/dreamer/bake.ts`. Copy `build/models/dreamer.glb`
to `content/masters/models/` before a full asset bake. The model uses the body, cloth, grid and writer of ../people.

- `garb.ts` cloak (part of a circle of wool dropped on the body, then a mesh along its folds), hood, boots, tunic, belt, satchel, knife.
- `rig.ts` 36 bones, sixteen clips, and `clear`: per frame the cloak's angles by least squares, so that the wool stays off legs, satchel, ground and mount.
- `build.ts` joins them and prints how deep the wool still lies in a leg, per clip.

Contract: node `dreamer` is the skinned mesh, its parent `dreamer-rig` holds the bones. Faces -Z, feet on y = 0, bones rest unturned.
Size: crown 1.85 m, head 0.235, hood top 1.90, hood 0.27 x 0.31, shoulders under the wool 0.52, hip joints 0.95, hem 0.31 behind to 0.38 in front, boot 0.29.
Cloak chains `cloak_L1..3`, `cloak_M1..3`, `cloak_R1..3` hang from `chest`; `hood1`, `hood2` from `head`. For wind and speed, add a turn
about x (streaming back is negative here) or z after the mixer, more to the lower bones; the clips already stream at their own speed, so add only the difference.
The mesh and animations store stride in metres. The slow walk covers 1.68 m in 1.05 s,
the normal stride 3.008 m in 0.94 s and the run 6.084 m in 0.78 s. The animation extras
store left and right plant phases from `src/creatures/dreamer/gait.ts`. The simulation
uses the same phases to trigger foot contacts and advances the pose even between draws.
Standing and running jumps each have three one-shot clips for take-off, air and landing.
The simulation switches to the landing clip on first ground contact.
Advance the clip by distance / stride. For `climb` it is the height gained per cycle; the wall is 0.43 m in front.
`ride`: seat at y = 0, legs below, room for a back about 0.5 m wide; the cloak lies on the rump. `glide` and `fall` stay at the origin.
`wake` plays once, starts and ends in the same stance near `stand`; the hips move 0.2 m back while kneeling.
Materials wool, hem, lining (also tunic, sleeves, trousers), shadow, leather, metal. COLOR_0 is lighter on the ridges of the folds.

Weak: raised arms (`climb`, `rail`, `glide`, `fall`) pass through the front edge of the cloak at the shoulder, seen from the front only.
