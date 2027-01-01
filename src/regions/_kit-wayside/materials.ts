export const materials=['limestone','trim','slate','oak','bronze','iron','plain','wool','brick','dryStone','flagstones','plasterPale',
  'cobbles','canvas','terracotta','timber','bone','granite','copper','onyx','turquoise','leather','lacquer','coralStone'] as const
export type Material=typeof materials[number]
