import { mapToFrame } from '../core/coordinates.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { Terrain } from './index.ts'
import towns from '../../content/world/terraces.json' with { type: 'json' }
import catalog from '../../docs/world/locations.json' with { type: 'json' }
import placements from '../../content/world/placements.json' with { type: 'json' }

export interface Place { id: string; frame: FrameId; position: Vec3 }
const fixed = placements as Record<string, { frame: FrameId; position: number[] }>

// These mapped pins stand on built floors above the underlying heightfield.
const terraces = new Map(Object.entries(towns.terraces))
export const floors = new Map(towns.floors.map(id => [id,terraces.get(id)![0]]))
floors.set('serannian',towns.skyQuay)
// The pier of the Oukranos crossroads, in midstream.
floors.set('oukranos',65.5)

export function landmarks(terrain: Pick<Terrain, 'sample'>): Place[] {
  return catalog.locations.map(({ id, layer, u, v }) => {
    if (layer === 'surface' || layer === 'underworld') {
      const [x, , z] = mapToFrame(layer, u!, v!)
      const y = floors.get(id) ?? terrain.sample(layer, x, z).height
      return { id, frame: layer, position: [x, y, z] }
    }
    const { frame, position } = fixed[id]
    const [x, y, z] = position
    return { id, frame, position: [x, y, z] }
  })
}

// Circles centred on the mapped anchors. All distances and relief limits in metres.
export interface Footprint {
  radius: number
  elevation: readonly [number, number]
  relief: number
  prominence?: number
}
const peak = (radius: number, summit: number, prominence: number): Footprint =>
  ({ radius, elevation: [summit * .78, summit * 1.2], prominence, relief: prominence })
const land = (radius: number, min: number, max: number, relief: number): Footprint =>
  ({ radius, elevation: [min, max], relief })

export const footprints: Record<string, Footprint> = {
  'mt-aran': peak(650, 1040, 500), 'mt-lerion': peak(475, 507, 210),
  'mt-thurai': peak(260, 225, 75), 'hatheg-kla': peak(720, 940, 320),
  'mt-dlareth': peak(360, 416, 155), 'mt-sidrak': peak(550, 745, 280),
  'mt-thorin': peak(400, 490, 180), 'mt-noton': peak(480, 865, 230),
  'mt-kadiphonek': peak(560, 1040, 320), ngranek: peak(925, 1550, 800),
  kadath: peak(1900, 5010, 2100), thok: peak(680, 3340, 1750), flaunth: peak(560, 1320, 600),
  leng: land(650, 400, 650, 5), 'kadath-pass': land(550, 260, 1800, 230),
  'ghoul-crag': land(680, 80, 340, 1750), pnath: land(420, -2800, -2550, 12),
  'ngranek-rubble': land(300, 50, 320, 25), 'valley-spiders': land(500, 250, 800, 45),
  'tanarian-hills': land(425, 15, 260, 50), implan: land(450, 35, 360, 45),
  'bleak-mountains': land(625, 140, 850, 185), 'ayell-tzarthica': land(575, 90, 760, 140),
  'forbidden-lands': land(500, 95, 700, 100), 'unknown-lands': land(520, 35, 850, 65),
  gnophkehs: land(560, 35, 900, 25), sydathria: land(470, 16, 160, 8),
  banof: land(500, 30, 460, 95), narthos: land(500, 15, 200, 38),
  'rock-desert': land(460, 20, 215, 12), 'stony-desert': land(410, 15, 450, 45),
  ossaran: land(460, 10, 165, 8), bnazic: land(460, 10, 170, 9),
  liranian: land(500, 10, 150, 8), 'nomad-lands': land(490, 10, 205, 9),
  'enchanted-wood': land(360, 5, 130, 12), parg: land(410, 10, 190, 19),
  kled: land(360, 0, 95, 8), darkwood: land(320, 5, 130, 6),
  'fungus-forest': land(360, 70, 310, 11), 'moon-fungi': land(380, 45, 130, 14),
  'crystal-headlands': land(500, -20, 120, 35), mtal: land(460, -35, 55, 4),
  yath: land(440, -40, 10, 14), oukranos: land(240, 35, 80, 6),
  'sterile-lake': land(420, -155, -45, 165), 'underground-sea': land(860, -155, -45, 165),
}
