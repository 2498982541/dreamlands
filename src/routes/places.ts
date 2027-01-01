import { seat } from '../creatures/shantak/clip.ts'
import chart from '../../docs/world/locations.json' with { type: 'json' }
import { localToFrame, mapToFrame } from '../core/coordinates.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { RouteDef } from '../core/routes.ts'
import type { SiteDef } from '../core/site.ts'
import type { Terrain } from '../terrain/index.ts'
import { floors, type Place } from '../terrain/places.ts'
import authored from '../../content/world/placements.json' with { type: 'json' }
import { docks,deckHeight } from '../terrain/decks.ts'
import { seaLevel } from '../travel/navigation.ts'
import { Curve, type Passage, type Plan, type Places } from './path.ts'

export const locations = new Map(chart.locations.map(l => [l.id,l]))
const positions = authored as Record<string,{ position: number[] }>
export function placeName(id: string,zh: boolean) {
  const entry = locations.get(id)!
  return zh ? entry.zh+' · '+entry.en : entry.en
}

export function mappedPlace(id: string): Vec3 {
  if (positions[id]) {
    const [x,y,z] = positions[id].position
    return [x,y,z]
  }
  const l = locations.get(id)!
  return mapToFrame(l.layer as 'surface' | 'underworld',l.u!,l.v!,floors.get(id) ?? 0)
}

export type Placements = Record<string,{ frame: FrameId; position: Vec3 }>

export function landmarks(sites: SiteDef[],placements: Placements={},places: Place[]=[]) {
  const anchors = new Map(Object.entries(placements).map(([id,p]) => [id,p.position]))
  for (const p of places) anchors.set(p.id,p.position)
  for (const site of sites) for (const [id,name] of Object.entries(site.owns))
    anchors.set(id,localToFrame(site,site.anchors[name].position))
  return (id: string) => anchors.get(id) ?? mappedPlace(id)
}

export function passage(id: string, from: string, to: string, mode: RouteDef['mode'],
  plan: Plan, reversible=false, preload: string[]=[]): Passage {
  function fit(places: Places,terrain?: Terrain): Passage {
    const a = places(from)
    const launch: Vec3 = mode==='aboard' ? docks.get(from)!.point(0) : mode==='dive' ? [a[0],seaLevel,a[2]] : a
    const legs = plan(launch,places(to),places,terrain)
    if (terrain) {
      const first = legs[0], last = legs.at(-1)!
      const land = (frame: FrameId,[x,y,z]: Vec3): Vec3 => {
        const g = terrain.sample(frame,x,z)
        return [x,!g.hasGround || g.excluded ? y : Math.max(g.height,deckHeight(frame,x,y,z))+(mode==='flying' ? seat : 0),z]
      }
      // A rider sets off from masonry the chart knows nothing of.
      // At startup the 32 m moon grid averages the quay with the dredged basin.
      if (mode!=='aboard' && mode!=='dive' && mode!=='flying' && id!=='cats')
        first.points[0] = land(first.frame,first.points[0])
      // A ship that ends afloat lies on the water, not on the bed under it.
      if (mode!=='aboard' || last.frame!=='moon') last.points[last.points.length-1] = land(last.frame,last.points.at(-1)!)
    }
    const segments: Curve[] = []
    let length = 0
    for (const [i,leg] of legs.entries()) {
      const c = new Curve(leg,length,segments.at(-1),legs[i+1])
      segments.push(c)
      length += c.length
    }
    const first = segments[0], last = segments.at(-1)!
    return {
      id,mode,reversible,segments,length,fit,preload,
      from: { frame:first.frame, site:from,name:id+'-entry' },
      to: { frame:last.frame, site:to,name:id+'-exit' },
    }
  }
  return fit(mappedPlace)
}
