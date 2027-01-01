# The four bronzes
Build: `node content/models/statues/build.ts [out.glb] [name,name] [metres apart]`, 100 s, fixed. Uses the body, cloth and grid of ../people and the ginkgo leaf of ../temple.

- `figures.ts` trumpeter, helmsman, woman with a lamp: a stance, clothes cut from flat patterns, attributes. `drape.ts` lets the body go from standing
  to its pose while the cloth drops on it and the sea wind blows from the front, then lays round folds along the weave (`folded`).
- `lion.ts` the seated lion as one distance field, the mane as shingled locks. `plinth.ts` mouldings as a profile, ginkgo in bronze on the faces.
- Head and hands are made apart in a finer grain and sink into the body.

Nodes stand at the origin, front +Z, feet of the plinth on y = 0. Heights 7, 7, 7 and 4.5 m, plinths 2.4 x 2.4 and 2.6 x 5 m as in parts.ts.
Cloaks, veil, horn and lamp reach beyond the plinth. From the middle: trumpeter 1.8 m to the front, 1.4 m behind, 1.5 m to the sides;
helmsman 2.3 m behind, 1.6 m to +X; woman with the lamp 2.7 m behind, 2.2 m to -X. The lion stays within its plinth.
Materials `bronze` (metalness 0.7, lower it without an environment map) and `marble`. COLOR_0 of the bronze is darker in hollows.

Weak: cloth over the breast is calm, most folds are in cloaks and skirts. Ropes on the bollard are plain rings.
