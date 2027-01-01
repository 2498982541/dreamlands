import { mapToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch } from '../../core/site.ts'

// Local metres. The high street runs along +Z, from the bridge to the gate
// on the Dylath-Leen road. Zero is the mapped place, 51 m above the sea.
export const town={origin:mapToFrame('surface',.456,.6516,51),yaw:-.369}

type Node=readonly [x:number,z:number,y:number]
export interface Street { name:string; width:number; nodes:readonly Node[] }
export const streets:Street[]=[
  {name:'high',width:7.4,nodes:[[0,-49,.17],[0,24,.17],[-1.3,58,-4.2],[-2.8,94,-9.4],[-4.2,126,-13.6]]},
  {name:'dylath',width:6.4,nodes:[[-4.2,122,-13.15],[30,118.9,-13.9],[64,115.7,-14.6]]},
  {name:'hatheg',width:8,nodes:[[0,0,.17],[-74,-9.29,6.79]]},
  {name:'inn',width:4.6,nodes:[[-2,16,.17],[-14,20,2.3],[-26,28,5.8],[-33,41,9.7],[-39,57,13.8],[-52,63.5,17.2],[-62,55,20.3],[-59,45,23.2],[-55,40,23.6]]},
  {name:'steps',width:3.2,nodes:[[-50,27,23.6],[-42,13,14.6],[-48,-1.8,5.1]]},
  {name:'weavers',width:5,nodes:[[28,9,.17],[58,4,-1.4],[82,-6,-3.9],[90,-28,-5.4],[80,-50,-5.6]]},
  {name:'dyers',width:4.6,nodes:[[0,-37,.17],[28,-42,-.7],[56,-46,-2.6],[80,-52,-5.6]]},
  {name:'cobblers',width:4.4,nodes:[[58,4,-1.4],[58,30,-3.1],[50,56,-6],[29,77,-7.9],[-2.4,86,-8.25]]},
  // The old road does not go round by the gate, and neither does anybody who is in a hurry for Dylath-Leen.
  {name:'corner',width:4.8,nodes:[[-2.9,98,-9.93],[-.4,109.5,-11.5],[3.8,114.3,-12.5],[9.9,117.5,-13.3],[17.8,119,-13.62]]},
  {name:'ropewalk',width:4.8,nodes:[[82,-6,-3.9],[99,21,-8],[95,50,-11.2],[74,78,-12.9],[40,102,-13],[-3.4,108,-11.24]]},
]
// Open places [x,z,radius,y].
export const places=[[15,7,14.5,.17],[-53,37,10.5,23.6],[80,-58,9,-5.7]] as const

export function segments(width=0) {
  return streets.flatMap(({name,width:w,nodes})=>nodes.slice(1).map((b,i)=>({name,a:nodes[i],b,half:w/2+width})))
}
const lanes=segments()

const outline=[[-14,-60],[14,-60],[40,-66],[70,-71],[94,-70],[107,-44],[113,6],[112,50],[92,88],[76,106],[70,124],[40,130],[12,133],
  [-16,129],[-28,108],[-46,88],[-66,78],[-78,58],[-77,30],[-76,2],[-76,-25],[-46,-36],[-24,-50]] as const
export const clamp=(x:number)=>Math.max(0,Math.min(1,x))
export const smooth=(a:number,b:number,x:number)=>{ const t=clamp((x-a)/(b-a)); return t*t*(3-2*t) }
const mix=(a:number,b:number,t:number)=>a+(b-a)*t

function along(x:number,z:number,ax:number,az:number,bx:number,bz:number) {
  const dx=bx-ax,dz=bz-az, t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))
  return [Math.hypot(x-ax-dx*t,z-az-dz*t),t] as const
}

// Metres outside the town, negative within.
export function edge(x:number,z:number) {
  let d=Infinity, inside=false
  for(let i=0,j=outline.length-1;i<outline.length;j=i++) {
    const [a,b]=outline[i],[c,e]=outline[j]
    d=Math.min(d,along(x,z,a,b,c,e)[0])
    if(b>z!==e>z && x<(c-a)*(z-b)/(e-b)+a) inside=!inside
  }
  return inside?-d:d
}

// Metres from the paving, negative on it.
export function paving(x:number,z:number) {
  let d=Infinity
  for(const {a,b,half} of lanes) d=Math.min(d,along(x,z,a[0],a[1],b[0],b[1])[0]-half)
  for(const [a,b,r] of places) d=Math.min(d,Math.hypot(x-a,z-b)-r)
  return d
}

function hillside(x:number,z:number) {
  const south=-15*smooth(20,132,z), east=-21*smooth(48,168,x)
  return -26+(26+south)*(26+east)/26+24*(1-smooth(7,49,Math.hypot(x+54,z-38)))
}

// The streets carry their own levels. The yards between them fall from one to the other.
const levels=new Map<number,number>()
export function ground(x:number,z:number) {
  const key=Math.round(x*64)*65536+Math.round(z*64)
  const known=levels.get(key)
  if(known!==undefined) return known
  let sum=0, total=0
  function pull(d:number,y:number) {
    const w=1/(Math.max(0,d)**2+.12)**1.7
    sum+=w*y
    total+=w
  }
  for(const {a,b,half} of lanes) {
    const [d,t]=along(x,z,a[0],a[1],b[0],b[1])
    pull(d-half-.4,mix(a[2],b[2],t))
  }
  for(const [a,b,r,y] of places) pull(Math.hypot(x-a,z-b)-r-.4,y)
  pull(9,hillside(x,z))
  const y=sum/total
  levels.set(key,y)
  return y
}

// Both old roads cross the river on straight lines that the walkers' decks follow.
export const northDeck=(z:number)=>.1+z*3/222
export const hatheg={x:-234.4,z:-29.43,y:21.1,length:236.25}
const westDeck=(s:number)=>.1+21*s/hatheg.length
export const bridges={
  north:{from:[0,-158] as const,to:[0,-49] as const},
  west:{from:[-152,-19.08] as const,to:[-74,-9.29] as const},
}
// The first arches stand on the edge of the town. The ground keeps clear of their paving.
export function arched(x:number,z:number) {
  const s=(x*hatheg.x+z*hatheg.z)/hatheg.length, side=Math.abs(x*hatheg.z-z*hatheg.x)/hatheg.length
  return Math.abs(x)<5.2&&z<-50.2&&z>-96 || side<4.2&&s>75.8&&s<108
}
const road=[[60,116],[343.6,90]] as const

export const terrain:TerrainPatch={
  bounds:[-250,-236,140,150], priority:12, feather:5,
  sample(x,z,base) {
    let h=base
    // Causeways at the far ends, where the roads leave the arches.
    // Where the paving takes over, the field opens and drops: a walker's heel must feel only one of the two.
    let open=false
    if(z<-150) h=mix(h,northDeck(z)+(z>-156.4?-1.3:.05),(1-smooth(5.4,15,Math.abs(x)))*smooth(-150,-156,z))
    open=z>-157.4&&z<-155&&Math.abs(x)<5.4
    const s=(x*hatheg.x+z*hatheg.z)/hatheg.length, side=Math.abs(x*hatheg.z-z*hatheg.x)/hatheg.length
    if(s>144) h=mix(h,westDeck(s)+(s<151.4?-1.3:.05),(1-smooth(4.3,16,side))*smooth(145,151,s))
    open||=s<152.4&&s>150&&side<4.4
    const out=edge(x,z)
    if(out<16) {
      const y=ground(x,z)
      // The land goes down under the town's own ground before it is cut away, so
      // that one sees only the line where the two cross.
      h=out<0 ? y+.06-.68*smooth(.1,1.7,-out) : mix(y+.06,h,smooth(0,16,out))
      open||=out<-2.6
    }
    if(arched(x,z)) h=Math.min(h,z<-45?-1.7:westDeck(s)-1.7)
    const paved=out>0 && (along(x,z,...road[0],...road[1])[0]<3.1 || z<-156 && Math.abs(x)<3.1 || s>150 && side<3)
    // Feet have worn the turf away where it meets the town, unevenly. Under the
    // town's ground it is bare as far as the cut, so no tuft comes up through.
    const worn=out>-2.7 && out<.6+.55*Math.sin(.83*x+.41*z)*Math.sin(.37*x-1.13*z)
    return {height:h,ground:paved||worn?'road':out<-1&&paving(x,z)<0?'stone':h<(z<-70?-11.6:-24)?'silt':'meadow',wetness:h<(z<-70?-10:-23)?.75:.25,excluded:open}
  },
}
