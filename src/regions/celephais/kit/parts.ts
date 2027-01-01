import type { BufferGeometry, Matrix4 } from 'three'

// What the city may ask of the kit. Metres, +Y up, front to +Z, origin on the ground in the middle of the footprint.
// The kit fills in build(); until then the city draws boxes of these sizes.
export interface Part {
  footprint: readonly [width: number, depth: number]
  height: number
  // Openings and landings in local metres: doors, stair heads, roof terraces, places for lamps, awnings and people.
  sockets?: Readonly<Record<string, readonly [x: number, y: number, z: number]>>
  build(seed: string): Surface[]
}
export interface Surface { material: Material; geometry: BufferGeometry; matrix?: Matrix4 }
export type Material = 'marble' | 'marble-shade' | 'turquoise' | 'tile' | 'gold' | 'bronze' | 'onyx' | 'rose-crystal' | 'timber'
  | 'cloth-red' | 'cloth-saffron' | 'cloth-blue' | 'glass' | 'leaf' | 'blossom'

type Size = readonly [width: number, depth: number, height: number]
export const sizes = {
  'wall-24': [24, 5, 14], 'wall-corner': [9, 9, 14], 'wall-stair': [12, 5, 14], 'wall-tower': [11, 11, 27], 'bronze-gate': [34, 17, 26],
  'house-1': [9, 9, 9], 'house-2': [11, 9, 12], 'house-3': [9, 13, 13], 'house-4': [14, 11, 11], 'house-5': [12, 12, 16],
  'house-6': [16, 13, 14], 'house-7': [10, 10, 19], 'house-8': [20, 14, 15], 'villa-dome': [22, 22, 22],
  'minaret-28': [5, 5, 28], 'minaret-40': [6, 6, 40], 'minaret-52': [8, 8, 52], 'minaret-64': [9, 9, 64], 'lighthouse': [20, 20, 72],
  'colonnade-6': [6, 7, 15], 'street-arch': [18, 5, 16], 'exedra': [18, 10, 9], 'rose-crystal-palace': [78, 66, 58],
  'bridge-arch-40': [40, 16, 24], 'bridge-arch-60': [60, 16, 31], 'bridge-pier': [14, 22, 24], 'bridge-approach': [30, 16, 24],
  'wharf-20': [20, 12, 5], 'wharf-stair': [12, 12, 5], 'mole-20': [20, 9, 7], 'crane': [5, 9, 11], 'warehouse': [26, 16, 12],
  'statue-trumpeter': [2.4, 2.4, 7], 'statue-helmsman': [2.4, 2.4, 7], 'statue-woman-with-lamp': [2.4, 2.4, 7], 'statue-lion': [2.6, 5, 4.5],
  'fountain': [9, 9, 6], 'steps-12': [12, 6, 3], 'balustrade-6': [6, 0.6, 1.2], 'planter': [1.8, 1.8, 2.2], 'urn': [1.2, 1.2, 1.9],
  'lamp': [0.8, 0.8, 4.2], 'bench': [2.4, 0.8, 0.9], 'stall-fruit': [3.4, 2.6, 3], 'stall-cloth': [3.4, 2.6, 3], 'stall-fish': [3.4, 2.6, 3],
  'awning-3': [3, 1.8, 1.2], 'awning-6': [6, 2.4, 1.5], 'banner': [1.4, 0.4, 7], 'crates': [2.4, 2, 1.8], 'jars': [2, 1.6, 1.5], 'vine': [3, 0.5, 6],
  'stall-brass': [3.4, 2.6, 3], 'stall-spice': [3.4, 2.6, 3], 'tub-tree': [1.1, 1.1, 3.6], 'carpet': [4.6, 3, .5], 'game-table': [1.3, 2.6, 1],
  'sacks': [2, 1.6, 1.3], 'casks': [1.8, 2, 1.8], 'nets': [3.5, 2.6, 1.9], 'cart': [1.9, 3.6, 1.4], 'basin': [3.5, 3.5, 2.3],
  'lamp-garland': [14, 2.7, 2], 'washing': [4.4, .3, 2.1], 'blind-bay': [8, .7, 16.7],
} satisfies Record<string, Size>
export type PartName = keyof typeof sizes
export type Kit = Record<PartName, Part>
