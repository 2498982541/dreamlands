import { bakedTerrain } from '../../world/runtime.ts'
import { landmarks } from '../../../src/terrain/places.ts'

export const terrain = bakedTerrain('build/assets/world')
export const places = landmarks(terrain)
const positions = new Map(places.map(p => [p.id,p.position]))
export const find = (id: string) => positions.get(id)!
