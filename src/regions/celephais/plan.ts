import { frameToLocal, localToFrame, mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef, TerrainPatch } from '../../core/site.ts'

export const port = { origin: mapToFrame('surface',.533,.5758), yaw: -.54 }
export const aran = frameToLocal(port,mapToFrame('surface',.5375,.5389,1040))
export const quarters = {
  celephais: [0,0,0,261],
  'celephais-quays': [0,0,49,218],
  'celephais-orchards': [-282,0,-131,220],
  'celephais-east': [168,0,-66,192],
  'celephais-gardens': [0,0,-285,211],
} as const
export type Quarter = keyof typeof quarters
export const names = Object.keys(quarters) as Quarter[]
export function offset(id: Quarter): Vec3 {
  const [x,y,z] = quarters[id]
  return [x,y,z]
}

export function district(id: Quarter, eye: Vec3, target: Vec3): SiteDef {
  const [x,,z] = offset(id)
  const local = ([a,b,c]: Vec3): Vec3 => [a-x,b,c-z]
  return {
    id, scene:10, frame:'surface', zone:'ground',
    origin:localToFrame(port,offset(id)), yaw:port.yaw, radius:quarters[id][3],
    anchors:{}, owns:{}, must:[],
    realm:{ id:'impasto', inks:[0xfffcff,0xfff4e4,0xf3f6ff], paper:0xffefcf, shadowFloor:.07 },
    light:{
      name:'Ooth-Nargai', time:{ mode:'clock' }, sun:true, sky:true, direct:0xfff3e0,
      ambient:0xc7cde7, horizon:0xc5e8ff, hazeDistance:3600,
    },
    views:[{ name:id, eye:local(eye), target:local(target), fov:49 }],
  }
}

// Slabs share their upper edge with the flights. The field stays below the marble.
export type Terrace = readonly [left:number, back:number, right:number, front:number, y:number]
export const terraces: Record<Quarter, Terrace[]> = {
  celephais: [[-105,-192,110,-43,23],[24,-192,110,-116,44]],
  'celephais-quays': [[-191,-43,191,-12,5],[-191,-12,-111,66,5],[111,-12,191,66,5]],
  'celephais-orchards': [[-210,-228,-105,-43,23],[-448,-184,-350,-39,23]],
  'celephais-east': [[110,-192,225,-43,23],[158,-192,225,-101,35],[191,-43,225,70,23]],
  'celephais-gardens': [[-105,-234,24,-192,23],[24,-234,110,-192,44],
    [-174,-234,-105,-228,23],[110,-234,184,-192,23],
    [-174,-291,184,-234,44],[-174,-377,184,-291,65]],
}

const land:Terrace[] = [...Object.values(terraces).flat(),[-350,-94,-210,-78,23]]
const clamp = (n:number) => Math.max(0,Math.min(1,n))
function bank(x:number,z:number,base:number) {
  const inlet = -280 + .0027*Math.min(0,z+167)**2
  const naraxa = Math.min(Math.abs(x-inlet)-71, Math.abs(z+410-32*Math.sin(x/132))-24 + Math.max(0,-128-x))
  const shore = -67+14*Math.cos(x*.03)+6*Math.sin(x*.079) + 148*clamp((x-152)/74)
  const dist = Math.min(shore-z,naraxa)
  const cliffs = Math.min(base,30+Math.max(0,-z-180)*.67)+4*Math.sin(.055*x+.036*z)+3*Math.sin(.09*z)
  // The upstream Naraxa is already incised. Erode its banks without damming the bed.
  let h = -9+(Math.min(base,cliffs)+9)*clamp((dist+8)/20)
  // Contact uses the ground normal even above a solid. A flat bed under
  // each platform keeps the dreamer from sliding on a buried cliff.
  for (const [l,b,r,f] of land) {
    const d = Math.max(l-x,x-r,b-z,z-f)
    h = Math.min(h,-9+Math.max(0,d-5)*2)
  }
  const shelf = Math.min(-z-30,Math.abs(x+280)-68,230-x,z+383,x+455)
  h = Math.max(h,-9+12*clamp(shelf/30))
  // Under the quay it stays below the marble: level with it, the ground would hold the dreamer at the first step.
  const shoal=-.53-.22*Math.max(0,z-29)-1.2*Math.max(0,Math.abs(x)-5)
  return Math.max(h,shoal,Math.min(4.2,-z+1)-Math.max(0,Math.abs(x)-9))
}

export const terrain: TerrainPatch = {
  bounds:[-642,-648,410,334], priority:10, feather:178,
  sample(x,z,base) {
    const height = bank(x,z,base)
    return { height, ground:height<1?'silt':height<12?'sand':height>34?'meadow':'stone',
      wetness:clamp(1-height*.3), excluded:false }
  },
}
