import roads from '../../content/world/roads.json' with {type:'json'}
import { chartX, chartZ, mix, smooth } from '../terrain/field.ts'
import { road } from '../terrain/lines.ts'
import type { Terrain } from '../terrain/index.ts'

function lane(line:number[],from:number,to:number,r=1.42) {
  const path=road(line).map((v,i)=>i%2 ? chartZ(v) : chartX(v))
  const metres=[0]
  for(let i=2;i<path.length;i+=2) metres.push(metres.at(-1)!+Math.hypot(path[i]-path[i-2],path[i+1]-path[i-1]))
  const run=to-from, leg=run+Math.PI*r
  function centre(d:number) {
    let i=1
    while(metres[i]<d) i++
    const x=path[2*i-2], z=path[2*i-1], u=(d-metres[i-1])/(metres[i]-metres[i-1])
    return {x:x+u*(path[i*2]-x),z:z+u*(path[i*2+1]-z)}
  }
  // Two verges joined by half circles. The last animal makes its own turn.
  function at(m:number) {
    const s=(m%(2*leg)+2*leg)%(2*leg)
    const u=s%leg, dir=s<leg ? 1 : -1
    const d=dir===1 ? from+Math.min(run,u) : to-Math.min(run,u)
    const a=centre(d-1.2), b=centre(d+1.2), p=centre(d)
    const heading=Math.atan2(b.x-a.x,b.z-a.z), turn=Math.max(0,u-run)/r
    p.x+=r*dir*Math.cos(heading-turn)
    p.z-=r*dir*Math.sin(heading-turn)
    return {...p,yaw:heading-turn+(dir<0?Math.PI:0)}
  }
  return {at,leg,run}
}

// The chart extends to the centre of each town, including the shallows before Baharna,
// the sea below Kuranes' house and the rock climb above the last camp on Hatheg-Kla.
export const roadsides={
  skai:lane(roads['Skai road'],442,2027),
  hatheg:lane(roads['Hatheg-Kla'],43,1232),
  oriab:lane(roads.Oriab,325,1464),
  tanarian:lane(roads['Tanarian road'],1010,1352),
  urg:lane(roads['Onyx path'],188,272),
  selarn:lane(roads.Kaar,1575,3122),
}
export type Road=keyof typeof roadsides
export type Lane=typeof roadsides[Road]
export const trains=[
  ['skai','camel',6,1.3,530,10.65],
  ['hatheg','camel',5,1.3,269,15.7],
  ['oriab','zebra',6,1.37,360,8.45],
  ['tanarian','camel',7,1.3,221,15.72],
  ['urg','yak',5,1.2,66,10.3],
  ['selarn','yak',6,1.2,539,14.6],
] as const

interface Reading {x:number;z:number;height:number;normal:readonly number[]}
export interface Walker {x:number;y:number;z:number;yaw:number;pitch:number;bank:number;passing?:number
  footing?:{key:number;from:Reading;to:Reading}
}
export function onRoad(b:Walker,track:Lane,d:number,terrain:Terrain,player:{x:number;z:number},radius:number) {
  const {x,z,yaw}=track.at(d), sn=Math.sin(yaw), cs=Math.cos(yaw)
  const dx=player.x-x,dz=player.z-z, ahead=dx*sn+dz*cs, side=dx*cs-dz*sn
  const clearance=radius+.5
  const avoid=smooth((7-Math.abs(ahead))/4.3)
  // Commit to a side while passing, even if the traveller turns to watch.
  if(!avoid || Math.abs(side)>clearance || !b.passing) b.passing=side<0?1:-1
  const move=b.passing*Math.max(0,clearance+b.passing*side)
  const shift=move*avoid
  b.x=x+cs*shift
  b.z=z-sn*shift
  b.yaw=yaw+Math.atan(move*(smooth((7-Math.abs(ahead-1))/4.3)-smooth((7-Math.abs(ahead+1))/4.3))*.5)
  // Each one reads the ground every half metre of its way and walks between the readings.
  const key=Math.floor(2*d), f=2*d-key
  let ground=b.footing
  if(ground?.key!==key) {
    const read=(k:number)=>{
      const p=track.at(k/2), {height,normal}=terrain.sample('surface',p.x,p.z)
      return {x:p.x,z:p.z,height,normal}
    }
    ground=b.footing={key,from:ground?.key===key-1 ? ground.to : read(key),to:read(key+1)}
  }
  const {from,to}=ground
  const nx=mix(from.normal[0],to.normal[0],f), ny=mix(from.normal[1],to.normal[1],f), nz=mix(from.normal[2],to.normal[2],f)
  // Stepping aside to pass, it follows the slope of the ground it has read.
  b.y=mix(from.height,to.height,f)-(nx*(b.x-mix(from.x,to.x,f))+nz*(b.z-mix(from.z,to.z,f)))/ny
  if(radius<.4) return
  b.pitch=Math.atan2(nx*sn+nz*cs,ny)
  b.bank=Math.atan2(nx*cs-nz*sn,ny)*.7
  b.y-=.02
}
