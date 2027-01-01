1. Run `pnpm bake:life` once after the hero GLBs change. The output goes to build/assets/life.
2. Import `type Group` from src/life/data.ts and `attachLife` from src/life/index.ts.
3. In site attach, keep and call the cleanup returned by `await attachLife(rt, groups)`.
4. Example group is `{kind:'priest',action:'walk',path:[[0,0,0],[4,0,2],[0,0,5]],count:8}`.
5. A path is site-local XYZ metres, closed automatically. Use one point for a fixed pose.
6. Yaw is radians about +Y from +Z. A moving group's path sets its heading.
7. Count defaults to one. Copies are spaced along loops or in an inward facing group at a single point.
8. Phase is the fraction along a loop. Walkers and carriers move at 1.3 m/s.
9. Hour schedules a gesture at a dream hour daily, with stand in between. Sit uses a 0.45 m seat.
10. `awake:[6,20]` keeps a group on the street between two dream hours. It may span midnight.
11. Use the kinds and actions in data.ts. A flying bird group circles its path and alternates flap and glide.

The same bake writes the playable figure to `build/assets/dreamer`. Run
`node tools/verify/dreamer/index.ts` to measure its crown, stance slip and
boot clearance. Rebake `sentinels` for the shantak's animated seat.

Zebra, yak and camel actors use the same seat samples as their rendered backs.
The yak shares the camel batch. A site can place a stationary yak with
`{kind:'yak',action:'stand',path:[[0,0,0]]}`. Rideable animals belong in
the travel fleet and use the factories in `src/creatures/mounts.ts`.
