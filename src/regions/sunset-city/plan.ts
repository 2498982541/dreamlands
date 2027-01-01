import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { terrace } from '../../terrain/decks.ts'

export type P=Vec3
export const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const smooth=(x:number)=>{ x=clamp(x); return x*x*(3-2*x) }
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t

// Steps for a slow walk: a hand's breadth down for a long pace forward.
export const tread=.56, rise=.16, half=6
export interface Flight { from:number; to:number; top:number; low:number }
const steps=(from:number,top:number,n:number):Flight=>({from,to:from-n*tread,top,low:top-n*rise})
export const summit=terrace[1], brow=396
export const endless=steps(brow,summit,135)
const depth=19
export const second=steps(endless.to-depth,endless.low,120)
export const third=steps(second.to-depth,second.low,120)
export const flights=[endless,second,third]
export const landings=[
  {y:summit,from:440,to:brow},{y:endless.low,from:endless.to,to:second.from},{y:second.low,from:second.to,to:third.from},
]
export const square={y:third.low,x0:-30,x1:42,from:third.to,to:third.to-62}
// Statues stand on the parapet of the endless flight at this distance.
export const stride=15*tread

export function stairY(z:number) {
  for(const f of flights) if(z<=f.from && z>=f.to) return f.top-(f.from-z)*rise/tread
  for(const l of landings) if(z<=l.from && z>=l.to) return l.y
  return z>brow ? summit : square.y
}

// The lanes of the old hill, on the ground where people walk.
export interface Lane { name:string; width:number; path:P[] }
const s=square.y
export const lanes:Lane[]=[
  {name:'pleasant',width:4.4,path:[[39,s,119],[52,s+.4,118],[66,s+2,112],[82,s+4.2,100],[96,s+6.6,82],[106,s+8.8,60],[111,s+10.8,36],[110,s+12.6,12],[104,s+14,-10],[93,s+15,-31],[82,s+15.4,-50],[79.3,s+15.5,-55.6]]},
  {name:'myrtle',width:3.6,path:[[82,s+4.2,100],[101,s+7.4,99],[121,s+11,91],[137,s+14.4,76],[145,s+17.2,55],[147,s+18.8,33],[142,s+18.4,12],[129,s+16.6,-4],[104,s+14,-10]]},
  {name:'acorn',width:3.2,path:[[111,s+10.8,36],[128,s+14.6,36],[147,s+18.8,33]]},
]
// The last house stands across the end of the lane, its back to the sun.
export const home={x:78.4,y:s+15.5,z:-57.5,yaw:Math.atan2(3.4,7)}
export const sill:P=[home.x+Math.sin(home.yaw)*.2,home.y,home.z+Math.cos(home.yaw)*.2]
export const inside:P=[home.x-Math.sin(home.yaw)*2.2,home.y,home.z-Math.cos(home.yaw)*2.2]

function beside(l:Lane,x:number,z:number) {
  let best={d:Infinity,y:0,edge:Infinity}
  for(let i=1;i<l.path.length;i++) {
    const a=l.path[i-1],b=l.path[i],dx=b[0]-a[0],dz=b[2]-a[2]
    const t=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz))
    const d=Math.hypot(x-a[0]-t*dx,z-a[2]-t*dz)
    if(d-l.width/2<best.edge) best={d,y:mix(a[1],b[1],t),edge:d-l.width/2}
  }
  return best
}
// A side lane leaves a wider one at its level.
export function joined(l:Lane,x:number,z:number,y:number) {
  for(const o of lanes) if(o.width>l.width) {
    const n=beside(o,x,z)
    y=mix(n.y,y,smooth((n.edge+.2)/6))
  }
  return y
}
export function nearLane(x:number,z:number) {
  let best={d:Infinity,y:0,edge:Infinity}
  for(const l of lanes) {
    const n=beside(l,x,z)
    if(n.edge<best.edge) best={...n,y:joined(l,x,z,n.y)}
  }
  return best
}

// Value noise, enough to break the lines of a hill.
const rng=random('hills of home'), lattice=Array.from({length:64*64},()=>rng())
export function noise(x:number,z:number) {
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,f=u*u*(3-2*u),g=v*v*(3-2*v)
  const at=(a:number,b:number)=>lattice[(a&63)+64*(b&63)]
  return mix(mix(at(i,j),at(i+1,j),f),mix(at(i,j+1),at(i+1,j+1),f),g)*2-1
}
export const rough=(x:number,z:number,size:number)=>noise(x/size,z/size)+.5*noise(x/size*2.1+7,z/size*2.1)+.25*noise(x/size*4.3,z/size*4.3+5)

// Land to the horizon is packed small and laid out large.
export const wide=40, close=4
// The river comes down from the sun.
export const level=12
export const river:[number,number,number][]=[[-1550,-2050,90],[-1080,-1560,84],[-900,-1240,70],[-560,-1060,66],[-500,-800,56],[-250,-640,52],[-150,-430,44],[-20,-300,40],[-30,-150,34],[0,0,31],[-52,96,30],[-160,190,34],[-330,240,40],[-560,330,52],[-900,360,70],[-1500,520,90]]
export function fromRiver(x:number,z:number) {
  let best=Infinity,wide=30,side=1
  for(let i=1;i<river.length;i++) {
    const a=river[i-1],b=river[i],dx=b[0]-a[0],dz=b[1]-a[1]
    const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)), u=x-a[0]-t*dx, v=z-a[1]-t*dz, d=Math.hypot(u,v)
    if(d<best) { best=d; wide=mix(a[2],b[2],t); side=dx*v-dz*u<0 ? 1 : -1 }
  }
  return {d:best-wide,side}
}

const bank:[number,number][]=[[-40,0],[0,11],[10,17],[48,64],[80,118],[118,146],[200,178],[330,214],[520,238],[900,262],[2500,300]]
function profile(d:number) {
  for(let i=1;i<bank.length;i++) if(d<bank[i][0]) {
    const [a,p]=bank[i-1],[b,q]=bank[i]
    return mix(p,q,clamp((d-a)/(b-a)))
  }
  return 300
}
// The streets of the great city follow the river, each on a shelf of its own cut into
// the slope. How far from the water, and half the width of the shelf.
export const shelves={
  east:[[128,9],[160,9],[191,9],[230,13],[270,9],[301,9],[334,9],[372,9],[414,9],[458,9]],
  west:[[44,13],[86,9],[120,9],[156,9],[196,9],[238,9],[282,9]],
} as const
// How closely the houses stand: full in the middle, thinning out into gardens at the rim.
export function dense(x:number,z:number,east:boolean,d:number) {
  if(!east) return 1-smooth((Math.hypot((x+190)/1.05,(z+110)/1.25)-150)/170)
  return Math.min(smooth((z+690)/260),smooth((345-z)/110),1-.62*smooth((d-385)/110))
}
function shelved(d:number,list:readonly (readonly [number,number])[]) {
  let at=list[0][0]-list[0][1]-8,to=at
  if(d<=at) return d
  for(const [c,w] of list) {
    if(d<c-w) return mix(to,c,smooth((d-at)/(c-w-at)))
    if(d<c+w) return c
    at=c+w
    to=c
  }
  return mix(to,d,smooth((d-at)/40))
}
function wild(x:number,z:number) {
  const far=Math.hypot(x,z), at=fromRiver(x,z), {side}=at
  let {d}=at
  // The old hill by the square keeps its natural ground, and so does the open country.
  const built=smooth((nearLane(x,z).edge-32)/16)*smooth(dense(x,z,side>0,d)*3+.04)
  if(built>0 && d>10) d=mix(d,shelved(d,side>0 ? shelves.east : shelves.west),built)
  if(side>0) {
    // Down the river the high ground recedes and stands in capes one behind the other.
    const cape=.5+.5*Math.sin(z/118+1.1+.8*noise(z/300,3)), away=smooth((-z-90)/420)
    const y=profile(d*(1-away*.42*cape))+smooth((d-20)/80)*(rough(x,z,95)*9+away*rough(x,z,210)*22)
    const crown=54*smooth(1-Math.hypot((x-330)/190,(z+520)/170))
    return y*(1-.2*smooth((far-900)/900))+crown
  }
  const lowland=16+88*smooth((d-26)/250)+38*smooth((d-240)/420)
  return lowland+smooth((d-10)/90)*(rough(x,z,120)*17+smooth((d-260)/400)*rough(x,z,340)*42)
}
export const plateaus:{x0:number;x1:number;z0:number;z1:number;y:number;soft:number}[]=[
  {x0:-34,x1:34,z0:388,z1:452,y:summit,soft:15},
  {x0:-28,x1:66,z0:second.from-3,z1:endless.to+3,y:endless.low,soft:15},
  {x0:-28,x1:72,z0:third.from-3,z1:second.to+3,y:second.low,soft:15},
  {x0:square.x0-2,x1:square.x1+2,z0:square.to-2,z1:square.from+4,y:square.y,soft:16},
]
// Broad squares of the new quarters. Each lies level with the street that crosses it.
export const squares=[
  {x0:258,x1:342,z0:-112,z1:-28,y:0,soft:15},
  {x0:236,x1:290,z0:142,z1:190,y:0,soft:15},
  {x0:-182,x1:-131,z0:-25,z1:25,y:60,soft:30},
  {x0:-176,x1:-128,z0:-232,z1:-186,y:0,soft:15},
]
for(const q of squares) q.y||=wild((q.x0+q.x1)/2,(q.z0+q.z1)/2)
plateaus.push(...squares)
export function land(x:number,z:number) {
  let y=wild(x,z)
  // The spur that carries the stair.
  if(z>70 && z<700) {
    const axis=Math.abs(x)-half-1.5, line=z>452 ? summit-(z-452)*.12 : stairY(Math.max(z,square.to))-2.2
    const left=smooth(1-(axis)/(x<0 ? 74 : 30)), crest=smooth((z-70)/18)
    y=mix(y,line,left*crest)
    if(x>0 && axis>0) y=mix(y,Math.max(line-14+.2*axis+3*rough(x,z,30),Math.min(y,line+12)),crest*smooth((210-x)/60))
  }
  for(const p of plateaus) {
    const d=Math.max(p.x0-x,x-p.x1,p.z0-z,z-p.z1)
    if(d<p.soft) y=mix(y,p.y-.55,smooth(1-d/p.soft))
  }
  // The bank below a terrace falls no later than the stair, so none looks over its rail.
  if(flights.some(f=>z<=f.from&&z>=f.to)) y=Math.min(y,stairY(z)-.6+.3*Math.max(0,Math.abs(x)-half-1.5))
  const l=nearLane(x,z)
  if(l.edge<34) y=mix(y,l.y-.28+(l.edge>1.5 ? (l.edge-1.5)*.02 : 0),smooth(1-(l.edge-5.5)/28))
  return y
}
export const sun=(()=>{ const a=-.56, h=.105; return [Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h)] as P })()
