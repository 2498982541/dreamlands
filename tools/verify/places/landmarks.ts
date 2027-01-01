import { readBinary } from '../../bake/binary.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { Contact } from '../../../src/travel/collision.ts'
import { solid } from '../world/solid.ts'
import { bakedTerrain } from '../../world/runtime.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { mapToFrame } from '../../../src/core/coordinates.ts'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { sampler } from '../../../src/terrain/field.ts'
import { floors, footprints } from '../../../src/terrain/places.ts'
import catalog from '../../../docs/world/locations.json' with { type: 'json' }
import type { visit } from './visit.ts'

const source = (name: string) => readBinary('build/assets/world/' + name + '.bin')
const sample = sampler({
  surface: source('surface'), moon: source('moon'), sunset: source('sunset'), underworld: source('underworld'),
}, new Uint8Array(1280 * 896))

export function verifyArrivals(sites:SiteDef[]) {
  const entries=sites.filter(site=>Object.keys(site.owns).some(id=>floors.has(id)))
  if(!entries.length) return
  const terrain=bakedTerrain('build/assets/world',entries.filter(s=>s.terrain).map(s=>s.id))
  const contact=new Contact(terrain,entries.map(s=>solid(s)))
  for(const {owns,frame} of entries) for(const id of Object.keys(owns)) {
    if (!floors.has(id)) continue
    const place=catalog.locations.find(l=>l.id===id)!
    const y=floors.get(id)!
    assert.ok(frame==='surface' || frame==='underworld')
    // The pin of Serannian is the berth itself. One goes ashore on the quays at either side.
    for(const aside of id==='serannian' ? [-4,4] : [0]) {
      const p=new Vector3(...mapToFrame(frame,place.u!,place.v!,y+.28)), v=new Vector3(0,-1,0)
      p.x+=aside
      contact.grounded=false
      for(let i=0;i<20;i++) {
        v.y-=9.81/60
        contact.move(frame,p,v,1/60,false,true)
      }
      assert.ok(contact.grounded && Math.abs(p.y-y)<.002,id+' unsupported at '+p.toArray())
    }
  }
}

// `ground` is the walked height: banks around a patched site lift the coarse field above its own floor.
export function verifyLocation(id: string, frame: FrameId, [x, y, z]: Vec3, ground?: number) {
  const place = catalog.locations.find(l => l.id === id)!
  if (place.layer === 'surface' || place.layer === 'underworld') {
    const [east, , south] = mapToFrame(place.layer, place.u!, place.v!)
    assert.ok(place.layer === frame && Math.hypot(x - east, z - south) < .002, 'Off map position ' + id)
    const expected = floors.get(id) ?? ground ?? sample(frame, east, south).height
    assert.ok(Math.abs(y - expected) < .002, `Altitude ${id} at ${y} m, expected ${expected} m`)
  } else {
    const placements: Record<string, { frame: FrameId; position: Vec3 }> =
      JSON.parse(readFileSync('content/world/placements.json', 'utf8'))
    const target = placements[id]
    assert.ok(target, 'Missing placement ' + id)
    const [east, height, south] = target.position
    assert.ok(target.frame === frame && Math.hypot(x - east, y - height, z - south) < .002, 'Off placement ' + id)
  }
}

export function verifyRelief({ id, share, relief, triangles, objectPixels }: Omit<ReturnType<typeof visit>, 'image'>, failures: string[]) {
  function check(ok: boolean, message: string) {
    if (!ok) failures.push(message)
  }
  if (triangles) check(objectPixels > 0, id + ' invisible object')
  const f = footprints[id]
  if (!f) return
  const built = ['kadath', 'enchanted-wood', 'parg', 'kled', 'darkwood', 'fungus-forest', 'moon-fungi']
  check((triangles > 0) === built.includes(id), id + ' unexpected castle or tree geometry')
  assert.ok(relief)
  check(share >= .01, id + ' landmark terrain invisible')
  const { elevation, prominence, lo, hi } = relief
  check(elevation >= f.elevation[0] && elevation <= f.elevation[1], `Elevation ${id} at ${elevation} m`)
  if (f.prominence) {
    check(prominence >= f.prominence, `Prominence ${id} at ${prominence} m`)
    check(hi >= f.elevation[0], `Summit ${id} invisible at ${hi} m`)
  }
  check(hi - lo >= f.relief, `Visible relief ${id} at ${hi - lo} m`)
}
