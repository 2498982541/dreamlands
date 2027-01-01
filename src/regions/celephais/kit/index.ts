import { Model } from './model.ts'
import { sizes, type Kit, type Part, type PartName } from './parts.ts'
import { residence } from './houses.ts'
import { civic, gate, wall } from './walls.ts'
import { tower } from './towers.ts'
import { harbour } from './harbour.ts'
import { palace } from './palace.ts'
import { market } from './market.ts'
import { flatBay, street } from './street.ts'
import { statue } from './kit.ts'

// The elevation without its carving, from the other side of the street.
export function middle(name: PartName) {
  const b = new Model('celephais/'+name)
  if (name==='blind-bay') flatBay(b)
  else residence(name).middle(b)
  return b.surfaces().map(s => s.geometry)
}

export { statuesFile } from './kit.ts'

const streets = new Set<PartName>(['stall-brass','stall-spice','tub-tree','carpet','game-table','sacks','casks','nets','cart','basin',
  'lamp-garland','washing','blind-bay'])

function part(name: PartName): Part {
  const [w,d,h] = sizes[name]
  const size = { footprint: [w,d], height: h } as const
  if (name.startsWith('statue-')) return { ...size, build: () => statue(name) }
  function make(draw: (b: Model, name: PartName) => void, sockets?: Part['sockets']): Part {
    return { ...size, sockets, build(seed) {
      const b = new Model(seed)
      draw(b,name)
      return b.surfaces()
    } }
  }
  if (name.startsWith('house-') || name==='villa-dome') {
    const house = residence(name)
    return make(house.draw,house.sockets)
  }
  if (name.startsWith('wall-')) {
    if (name==='wall-stair') return make(wall,{stand:[5.54,12.4,.75],roof:[5.54,12.4,.75]})
    const y = name==='wall-tower' ? 19.44 : 12.46
    return make(wall,{roof:[0,y,0],stand:[0,y,0],lamp:[1.6,y,.86]})
  }
  if (name==='bronze-gate') return make(gate,{door:[0,0,6.42],roof:[0,22.37,0],stand:[10,22.37,4]})
  if (name.startsWith('minaret-') || name==='lighthouse')
    return make(tower,{door:[0,1,w*(h===28 ? .19 : h===72 ? .284 : .25)+.29],roof:[0,h*(h>=52 ? .527 : .661),0]})
  if (name==='rose-crystal-palace')
    return make(palace,{door:[0,3.72,22],roof:[0,23.24,0],stand:[0,3.72,18],lamp:[5,3.72,23]})
  if (name==='colonnade-6' || name==='exedra' || name==='street-arch')
    return make(civic,{stand:[0,0,0],roof:[0,name==='street-arch' ? 14.435 : h,0]})
  if (name==='warehouse') return make(harbour,{door:[0,0,6.56],lamp:[-3,0,7.3],awning:[0,6.11,7.52]})
  if (name==='crane') return make(harbour)
  if (name.startsWith('bridge-') || name.startsWith('wharf-') || name==='mole-20') {
    const deck = name==='bridge-pier' ? 23.4 : name.startsWith('bridge-') ? h-1.2 : h-.42
    const x = name==='bridge-approach' ? 14.8 : 0, z = name==='wharf-stair' ? -4.64 : 0
    return make(harbour,{stand:[x,deck,z],lamp:[x,deck,z || d*.36]})
  }
  if (name==='steps-12') return make(market,{stand:[0,3,-2.81]})
  if (streets.has(name)) return make(street)
  if (name.startsWith('stall-')) return make(market,{stand:[0,0,-.77],awning:[0,1.93,0]})
  return make(market)
}

export const kit: Kit = Object.fromEntries((Object.keys(sizes) as PartName[]).map(name => [name,part(name)])) as Kit
