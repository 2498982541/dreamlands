// Layers of the leaf atlas, drawn by src/flora/bake/leaves.ts.
export const sprays=[
  'oak','ash','elm','poplar','willow','birch','apple','olive','ginkgo','thorn',
  'pine','larch','cypress','umbrella','lamp','parasol','hedge','heath','bark','orange',
  'turf','seeds','fern','bramble','reeds','wheat','poppy','daisy','bell','clover','stubble','broom','blossom','roses',
] as const
export type Spray=typeof sprays[number]
export const leafSide=256
export const layerOf=(name:Spray)=>sprays.indexOf(name)
