import type { FrameId, Vec3 } from '../core/frames.ts'
import { Line3, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { Shapes } from '../travel/shapes.ts'
import { mapToFrame } from '../core/coordinates.ts'
import chart from '../../docs/world/locations.json' with { type: 'json' }
import berths from '../../content/world/harbours.json' with { type: 'json' }

export const harbours = Object.keys(berths)
export const docks = new Map(Object.entries(berths).map(([id,[x,z]]) => {
  const l = chart.locations.find(p => p.id===id)!
  const [a,,b] = mapToFrame('surface',l.u!,l.v!)
  const length = Math.hypot(a-x,b-z), dx = (a-x)/length, dz = (b-z)/length
  const y = id==='thran' ? 17.149 : 0
  const point = (along: number, side=0, height=0): Vec3 =>
    [x+dx*along-dz*side,y+height,z+dz*along+dx*side]
  const sideBerth = id==='celephais' ? -54 : id==='dylath-leen' ? 54 : 0
  const yaw = Math.atan2(dz,-dx)
  function berth(side:number) {
    const socket=point(0,side)
    // Thran's fairway meets the berth end on. Leave room for both bows.
    const channel=id==='thran' ? [point(0,-52)] : [point(-32,side)]
    // Turn in open water beyond the breakwaters.
    if (id==='baharna' || id==='dylath-leen') channel.push(point(-130,side))
    // One narrow way leads out between the headlands.
    if (id==='nameless-rock') channel.push(point(-215))
    if (id==='celephais') {
      if (side) channel.push(point(-32))
      channel.push(point(-154))
    }
    return { socket,side,shore:point(4.2,side,1.15),channel,yaw }
  }
  // Set the cross pier back far enough for the scripted carrier to turn out.
  const pier=id==='celephais' ? 14 : 6.1
  const visitor=sideBerth ? { ...berth(sideBerth),via:[point(pier,sideBerth,1.15),point(pier,0,1.15)],
    end:point(pier,sideBerth+(sideBerth<0 ? -2.5 : 3),1.15) } : undefined
  return [id,{ id,x,z,dx,dz,point,yaw,home:berth(0),visitor,
    anchorage:id==='thran' ? point(0,47) : point(-12,id==='hlanith' || id==='theelys' || id==='baharna' ? -54 : id==='lelag-leng' ? 82 : 54) }]
}))

const moorings = [...docks.values()].flatMap(dock =>
  (dock.visitor ? [dock.home,dock.visitor] : [dock.home]).map(b => ({ dock,...b })))

export type Berth = typeof moorings[number]['dock']['home']

// Reissuing a crew order inside the moles must keep the remaining channel.
export function departure(p:Vector3) {
  const leg=new Line3(), nearest=new Vector3()
  let distance=16**2, out:Vec3[]=[]
  for (const {socket,channel} of moorings) {
    leg.start.set(...socket)
    for (const [i,end] of channel.entries()) {
      leg.end.set(...end)
      const d=leg.closestPointToPoint(p,true,nearest).distanceToSquared(p)
      if (d<distance) { distance=d; out=channel.slice(i) }
      leg.start.copy(leg.end)
    }
  }
  return out
}

export function nearDock(x:number,z:number,reach=2) {
  for (const berth of moorings) {
    const dx = berth.socket[0]-x, dz = berth.socket[2]-z
    if (dx*dx+dz*dz<reach*reach) return berth
  }
}

const sky = chart.locations.find(p => p.id==='serannian')!
export const cloud = mapToFrame('surface',sky.u!,sky.v!,8000)
export const terrace: Vec3 = [0,208,405]

interface Deck {
  frame: FrameId
  start: Vec3
  end: Vec3
  width: number
}

const decks: Deck[] = []
const ramps: Record<string, [number,number][]> = {
  celephais:[[54,1.15],[66,5],[72,5]],
  'ilek-vad':[[7,1.15],[337,220],[380,222]],
  'lelag-leng':[[7,1.15],[183,111],[220,110.8]],
  theelys:[[7,1.15],[51,7.9]], ennon:[[7,1.15],[45,5.8]],
}
for (const {id,point,visitor} of docks.values()) {
  if (visitor) {
    const {side,end}=visitor
    const edge=point(id==='celephais'?14:6.1,Math.sign(side)*2.5,1.15)
    decks.push({frame:'surface',start:edge,end,width:5})
    if (id==='celephais') decks.push({frame:'surface',start:point(3.6,side,1.15),end:point(11.5,side,1.15),width:5})
  }
  let start = point(3.6,0,1.15)
  for (const [distance,height] of ramps[id] ?? [[65,1.15]]) {
    const end = point(distance,0,height)
    decks.push({ frame:'surface',start,end,width:5 })
    start = end
  }
}

const spans = decks.map(({frame,start:[x,y,z],end:[a,b,c],width}) => {
  const length = Math.hypot(a-x,c-z), dx = (a-x)/length, dz = (c-z)/length
  const grade = (b-y)/length
  const point = (u: number,v: number,h: number): Vec3 =>
    [x+dx*u-dz*v,y+grade*u+h,z+dz*u+dx*v]
  return { frame, x,y,z, dx,dz,grade,length,half:width/2,point }
})

const quays = spans
export function nearestQuay(x:number,z:number) {
  let best = Infinity, point:Vec3
  for (const s of quays) {
    const a = x-s.x, b = z-s.z
    const u = Math.min(s.length-.75,Math.max(.75,a*s.dx+b*s.dz))
    const v = Math.min(s.half-.75,Math.max(.75-s.half,b*s.dx-a*s.dz))
    const p = s.point(u,v,0)
    const distance = (p[0]-x)**2+(p[2]-z)**2
    if (distance<best) { point = p; best = distance }
  }
  return point!
}

// Separating axes of the course segment and each quay, with turning room.
export function clearQuays(x:number,z:number,sin:number,cos:number,length:number,margin:number) {
  for (const s of quays) {
    const a = x-s.x, b = z-s.z
    const reach = length+s.length+s.half+margin
    if (Math.abs(a)>reach || Math.abs(b)>reach) continue
    const u = a*s.dx+b*s.dz, v = b*s.dx-a*s.dz
    const du = sin*s.dx+cos*s.dz, dv = cos*s.dx-sin*s.dz
    const end = u+length*du, side = v+length*dv
    if (Math.max(u,end)<-margin || Math.min(u,end)>s.length+margin ||
        Math.max(v,side)<-s.half-margin || Math.min(v,side)>s.half+margin) continue
    const distance = du*v-dv*(u-s.length/2)
    if (Math.abs(distance)<=margin+Math.abs(du)*s.half+Math.abs(dv)*s.length/2) return false
  }
  return true
}

// Keep the seabed and the road under a bridge queryable independently of its deck.
export function deckHeight(frame: FrameId,x: number,y: number,z: number,radius=0) {
  // Everything in the city of the sunset stands on its own masonry.
  if (frame==='sunset') return y
  // The route fitter needs the ship socket even when the berth is empty.
  if (frame==='surface' && x===cloud[0] && z===cloud[2] && y===cloud[1]) return y
  return plankHeight(frame,x,y,z,radius)
}

export function plankHeight(frame: FrameId,x: number,y: number,z: number,radius=0) {
  let top = -Infinity
  for (const s of spans) {
    if (s.frame!==frame || Math.abs(x-s.x)>s.length+s.half+.31 || Math.abs(z-s.z)>s.length+s.half+.31) continue
    const u = (x-s.x)*s.dx+(z-s.z)*s.dz
    const h = s.y+s.grade*u
    if (u>=-.31 && u<=s.length+.31 && y>=h-.5 && Math.abs((z-s.z)*s.dx-(x-s.x)*s.dz)<=s.half+.31) {
      // The bottom sphere touches a sloping plank off its axis.
      const lift = radius*(Math.hypot(1,s.grade)-1)
      top = Math.max(top,s.y+s.grade*Math.min(s.length,Math.max(0,u))+lift)
    }
  }
  return top
}

export function deckMesh(frame: FrameId) {
  const s = new Shapes()
  for (const span of spans) {
    const {frame:id,length,half,point}=span
    if (frame!==id) continue
    function joint([x,y,z]:Vec3) {
      return spans.some(other=>{
        if(other===span || other.frame!==frame) return false
        const a=x-other.x,b=z-other.z
        const u=a*other.dx+b*other.dz
        return u>=-.3 && u<=other.length+.3 && Math.abs(b*other.dx-a*other.dz)<=other.half+.3 &&
          Math.abs(y-other.y-u*other.grade)<.5
      })
    }
    const n = Math.ceil(length/1.3)
    s.grid(1,n,(_,v) => Math.round(v*n)%3 ? 0xa47951 : 0x744439,
      (u,v) => point(v*length,(2*u-1)*half,0))
    const depth = .8
    const edge = 0x583433
    s.grid(1,1,edge,(u,v) => point(v*length,(1-2*u)*half,-depth))
    for (const end of [0,length]) if(!joint(point(end,0,0)))
      s.grid(1,1,edge,(u,v) => point(end,(2*u-1)*half,-v*depth))
    for (const k of [-half,half]) {
      s.grid(1,1,edge,(u,v) => point(u*length,k,-v*depth))
      for (let i=1; i<length; i+=length>300 ? 15 : 8) {
        if(joint(point(i,k,0))) continue
        const foot = length>180 ? -140 : -10
        const wood = 0x6a4232
        s.rod(wood,point(i,k,foot),point(i,k,.46),.26,.24)
        s.rod(wood,point(i,k,.58),point(i,k,.66),.24,.22)
        for (const h of [foot,.66]) {
          const [x,y,z] = point(i,k,h)
          const r = h===foot ? .26 : .22
          s.grid(1,2,wood,(u,v) => [x+(v-.5)*Math.sqrt(3)*r,y,z+(2*u-1)*r*(v===.5 ? 1 : .5)])
        }
        s.rod(0xdb9644,point(i,k,.46),point(i,k,.58),.24)
      }
    }
  }
  return s.mesh('quays').geometry
}

const bodies = new Map<FrameId,MeshBVH>()
export function deckBody(frame:FrameId) {
  if (frame!=='surface') return
  if (!bodies.has(frame)) bodies.set(frame,new MeshBVH(deckMesh(frame)))
  return bodies.get(frame)!
}
