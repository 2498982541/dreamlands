import { brink, foot } from '../../../src/regions/pnath/plan.ts'
import { seat } from '../../../src/creatures/shantak/clip.ts'
import { perch } from '../../../src/regions/kadath/plan.ts'
import { cloud, terrace, docks } from '../../../src/terrain/decks.ts'
import { Vector3 } from 'three'
import type { Passage, Places } from '../../../src/routes/path.ts'
import type { Terrain } from '../../../src/terrain/index.ts'
import { berth } from '../../../src/regions/moon-city/plan.ts'

interface Connection {
  from: string
  to: string
  frames: string
  mode: string
  reverse: boolean
  enclosure: string[]
  entry?: [number,number]
  exit?: [number,number]
}

export const connections: Record<string,Connection> = {
  ladder:{ from:'pnath',to:'ghoul-crag',frames:'underworld underworld',mode:'walk',reverse:true,
    entry:[0,foot+.48],exit:[0,brink-2.7],enclosure:['pnath/rope-hemp','ghoul-crag/rope-hemp'] },
  'night-gaunts':{ from:'ngranek',to:'pnath',frames:'surface underworld',mode:'carried',
    // Pnath puts its own floor where the stand-in needles and bones were.
    reverse:false,enclosure:['shaft','pnath/bone-floor','night-gaunt'] },
  'black-galley':{ from:'dylath-leen',to:'moon-city',frames:'surface surface void moon',mode:'aboard',
    reverse:false,enclosure:['basalt-pillars','world/brink','firmament','grey-port','black-galley'] },
  'celephais-serannian':{ from:'celephais',to:'serannian',frames:'surface surface',mode:'aboard',
    reverse:true,enclosure:['world/ocean','rose-clouds','serannian/sky-quay','sun-barge'] },
  koth:{ from:'gug-city',to:'enchanted-wood',frames:'underworld surface',mode:'walk',
    reverse:false,enclosure:['shaft','treads'] },
  sarkomand:{ from:'sarkomand',to:'sarkomand-stair',frames:'surface underworld',mode:'walk',
    // Both ends switch the stand-in shaft off and draw their own masonry.
    reverse:true,enclosure:['sarkomand-stair/architecture-soot','sarkomand-stair/architecture-moss'] },
  cats:{ from:'moon-city',to:'dylath-leen',frames:'moon void surface',mode:'carried',
    reverse:false,enclosure:['cats','earthrise','firmament'],exit:[-12,0] },
  'leng-slide':{ from:'monastery',to:'sarkomand',frames:'surface',mode:'carried',
    reverse:false,enclosure:['shaft'],entry:[6,0],exit:[-14,-8] },
  'leng-well':{ from:'monastery',to:'zin',frames:'surface underworld',mode:'carried',
    reverse:false,enclosure:['shaft'],entry:[-6,0] },
  'sunken-city':{ from:'sunken-city',to:'sunken-city',frames:'surface',mode:'dive',
    reverse:true,enclosure:['drowned-colonnade'],exit:[0,-48] },
  kadath:{ from:'kadath',to:'outer-void',frames:'surface void',mode:'flying',
    reverse:false,enclosure:['shantak','dreamer','firmament'] },
  leap:{ from:'outer-void',to:'sunset-city',frames:'void sunset',mode:'carried',
    reverse:false,enclosure:['firmament','dreamer'] },
}

export function endpoints(r: Passage,find: Places,terrain: Terrain) {
  const c = connections[r.id]
  for (const start of [true,false]) {
    const [x,level,z] = find(start ? c.from : c.to)
    const [dx,dz] = (start ? c.entry : c.exit) ?? [0,0]
    const { frame } = start ? r.from : r.to
    const g = terrain.sample(frame,x+dx,z+dz)
    const y = r.id==='ladder' ? level+(start ? 0 : .03) : frame==='void' ? seat : g.height+(c.mode==='flying' ? seat : 0)
    const expected = start && r.id==='kadath' ? [x+perch[0],level+perch[1]+seat,z+perch[2]] :
      start && c.mode==='aboard' ? docks.get(c.from)!.point(0,0,2) :
      start && c.mode==='dive' ? [x,2,z] :
      !start && c.to==='serannian' ? cloud :
      // The black galley ends afloat in the basin, her deck level with the landing.
      !start && r.id==='black-galley' ? [x+berth[0],level+berth[1],z+berth[2]] :
      !start && r.id==='leap' ? terrace : [x+dx,y,z+dz]
    const actual = start ? r.segments[0].entry : r.segments.at(-1)!.exit
    if (new Vector3(...expected).distanceTo(new Vector3(...actual.position))>.002)
      throw new Error(r.id+' wrong '+(start ? 'entry' : 'exit')+' anchor')
  }
}
