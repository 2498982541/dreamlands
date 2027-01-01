import { Line3, MathUtils, Vector3 } from 'three'
import { clearQuays, departure, docks, type Berth } from '../terrain/decks.ts'
import { reefCell } from '../terrain/reefs.ts'
import { channel } from '../terrain/lines.ts'
import { chartX,chartZ } from '../terrain/field.ts'
import rivers from '../../content/world/waters.json' with { type: 'json' }
import { field } from '../core/coordinates.ts'
import { frames, type Vec3 } from '../core/frames.ts'
import type { Terrain } from '../terrain/index.ts'
import { origin as city } from '../regions/sunken-city/plan.ts'
import type { Hull } from '../vehicles/yard.ts'

export const seaLevel = frames.surface.zones.seabed[1]
const spacing = 48
// From the middle of a ship at anchor to the course of another.
const berthing = 40
// A hull needs 1.25 m. The swell takes some of what the crew has sounded.
const draft = 1.8

// Probe the keel and both sides. A turn also needs room for the bow to swing.
export function afloat(terrain: Terrain,x: number,z: number,sin: number,cos: number,{bow,stern,beam}:Hull) {
  const n=Math.ceil((bow+stern)/3)
  for (let k=0;k<=n;k++) {
    const i=(bow+stern)*k/n-bow
    for (let j=-1; j<=1; j++) {
      if (terrain.depth(x+i*sin+j*beam*cos,z+i*cos-j*beam*sin)<1.25) return false
    }
  }
  return true
}

export const coastalSpeed=22

function cruise(x:number,z:number,clearance:number) {
  const city=Math.hypot(x-drowned.x,z-drowned.z)
  clearance=Math.min(clearance,city)
  for (const {x:a,z:b} of docks.values()) clearance=Math.min(clearance,Math.hypot(x-a,z-b))
  return MathUtils.lerp(4,coastalSpeed,MathUtils.smoothstep(city,15,150))*
    (1+MathUtils.smoothstep(clearance,450,720))
}

// Cache the shoals along the actual course. A reef can be just one cell across.
export function sailingSpeed(terrain:Terrain) {
  const size=64, shoals=new Map<number,boolean>()
  function blocked(x:number,z:number) {
    for(let i=0;i<size;i+=reefCell) for(let j=0;j<size;j+=reefCell)
      if(terrain.reef(x+i,z+j) || i%32===0 && j%32===0 && terrain.depth(x+i,z+j)<draft) return true
    return false
  }
  let east=Infinity,south=Infinity,speed=0
  return (x:number,z:number)=>{
    if((x-east)**2+(z-south)**2<16**2) return speed
    east=x
    south=z
    let d=760**2
    for(let i=-12;i<=12;i++) for(let j=-12;j<=12;j++) {
      const a=Math.floor(x/size)+i,b=Math.floor(z/size)+j
      const r=((a+.5)*size-x)**2+((b+.5)*size-z)**2
      if(r>=d) continue
      const key=b*1024+a
      if(!shoals.has(key)) shoals.set(key,blocked(a*size,b*size))
      if(shoals.get(key)) d=r
    }
    return speed=cruise(x,z,Math.sqrt(d)-size/2)
  }
}

// One coarse flood tells the way by sea around every headland. The harbour list reads its
// courses from it, and the crew's much finer search lets itself be led by it.
export function soundings(terrain:Terrain) {
  const step=256, w=field.width*field.step/step, h=field.height*field.step/step
  const sea=new Uint8Array(w*h)
  // The cruise on a 64 m lattice, kept: every course from every harbour crosses the same water.
  const measure=sailingSpeed(terrain), cruises=new Map<number,number>()
  function speed(x:number,z:number) {
    const a=Math.round(x/64),b=Math.round(z/64), key=b*65536+a
    let v=cruises.get(key)
    if(v===undefined) cruises.set(key,v=measure(a*64,b*64))
    return v
  }
  for(let j=1;j<h-1;j++) for(let i=1;i<w-1;i++) {
    const water=terrain.water('surface',field.minX+i*step,field.minZ+j*step)
    if(water && Math.abs(water.level)<3 && water.depth>=1.25) sea[j*w+i]=1
  }
  const shores=new Map<number,number>(), around=[1,-1,w,-w,w+1,w-1,1-w,-w-1]
  const span=(cell:number,x:number,z:number)=>Math.hypot(field.minX+cell%w*step-x,field.minZ+Math.floor(cell/w)*step-z)
  // The open water next to a harbour or an inlet too small for this grid.
  function nearest(x:number,z:number) {
    const here=Math.round((z-field.minZ)/step)*w+Math.round((x-field.minX)/step)
    if(sea[here]) return here
    if(!shores.has(here)) {
      let offset=Infinity,cell=0
      for(let i=0;i<sea.length;i++) if(sea[i] && span(i,x,z)<offset) { offset=span(i,x,z); cell=i }
      shores.set(here,cell)
    }
    return shores.get(here)!
  }
  const at=(cell:number):Vec3=>[field.minX+cell%w*step,seaLevel,field.minZ+Math.floor(cell/w)*step]
  // Neither shoal nor reef on the straight run between two corners.
  function open([x,,z]:Vec3,[a,,b]:Vec3) {
    const n=Math.ceil(Math.hypot(a-x,b-z)/32)
    for(let i=1;i<n;i++) {
      const u=x+(a-x)*i/n, v=z+(b-z)*i/n
      if(terrain.depth(u,v)<draft || terrain.reef(u,v)) return false
    }
    return true
  }
  // Shortest ways over the soundings from one of them, the last one asked for kept.
  function flood(passable:(p:number,q:number)=>boolean) {
    let last=-1, distance=new Float64Array(), before=new Int32Array()
    return (from:number)=>{
      if(last!==from) {
        const queue=[from]
        distance=new Float64Array(sea.length).fill(Infinity)
        before=new Int32Array(sea.length)
        distance[last=from]=0
        for(let i=0;i<queue.length;i++) {
          const p=queue[i]
          for(let j=0;j<around.length;j++) {
            const q=p+around[j],d=distance[p]+step*(j<4?1:Math.SQRT2)
            if(sea[q] && d<distance[q]-.01 && passable(p,q)) {
              distance[q]=d
              before[q]=p
              queue.push(q)
            }
          }
        }
      }
      return {distance,before}
    }
  }
  // The crew's search is led by the plain flood. A course to be timed must also clear the
  // spits and reefs that lie between two soundings.
  const coarse=flood(()=>true), steps=new Map<number,boolean>()
  const clear=flood((p,q)=>{
    const key=Math.min(p,q)*sea.length+Math.max(p,q)
    let way=steps.get(key)
    if(way===undefined) steps.set(key,way=open(at(p),at(q)))
    return way
  })
  function chart(x:number,z:number) {
    const from=nearest(x,z), offset=span(from,x,z)
    function reach(flooded:ReturnType<typeof coarse>,a:number,b:number) {
      const {distance}=flooded
      const corner=Math.floor((b-field.minZ)/step)*w+Math.floor((a-field.minX)/step)
      let best=Infinity,end=0
      for(const cell of [corner,corner+1,corner+w,corner+w+1]) if(sea[cell]) {
        const d=distance[cell]+span(cell,a,b)
        if(d<best) { best=d; end=cell }
      }
      if(best===Infinity) { end=nearest(a,b); best=distance[end]+span(end,a,b) }
      return {metres:offset+best,end,best}
    }
    const plain=coarse(from)
    return Object.assign((a:number,b:number)=>reach(plain,a,b).metres,{
      // The way itself, corner to corner, from here to the point asked for.
      course(a:number,b:number):Vec3[] {
        let flooded=clear(from), found=reach(flooded,a,b)
        // A narrow inlet has no clear step into it.
        if(found.best===Infinity) found=reach(flooded=coarse(from),a,b)
        const cells:Vec3[]=[[a,seaLevel,b]]
        for(let q=found.end;q!==from;q=flooded.before[q]) cells.push(at(q))
        cells.push([x,seaLevel,z])
        cells.reverse()
        const way:Vec3[]=[cells[0]]
        for(let i=0;i<cells.length-1;) {
          let j=cells.length-1
          while(j>i+1 && !open(cells[i],cells[j])) j--
          way.push(cells[i=j])
        }
        return way
      },
    })
  }
  return Object.assign(chart,{speed})
}


interface Node {
  x: number
  z: number
  cost: number
  score: number
  prev?: Node
}

type Chart = ReturnType<typeof soundings>
interface Sea { terrain: Terrain; hull: Hull; chart: Chart; ships: Vector3[] }

function* clear({terrain,hull,ships}: Sea,a: {x:number;z:number},x: number,z: number) {
  const dx = x-a.x, dz = z-a.z, length = Math.hypot(dx,dz)
  if (!length) return true
  const sin = dx/length, cos = dz/length
  const margin=Math.max(hull.bow,hull.stern)
  for (const p of ships) {
    const along=(p.x-a.x)*sin+(p.z-a.z)*cos, aside=(p.x-a.x)*cos-(p.z-a.z)*sin
    if (Math.abs(aside)<berthing && along>-berthing && along<length+berthing) return false
  }
  for (let i=-hull.stern; i<=length+hull.bow; i+=6) {
    if (i>0 && (i+hull.stern)%48===0) yield
    for (let j=-margin; j<=margin; j+=margin/3) {
      const u=a.x+i*sin+j*cos, v=a.z+i*cos-j*sin, depth=terrain.depth(u,v)
      if (depth<draft || terrain.reef(u,v)) return false
      // Hummocks of a few metres stand between the soundings in shoal water.
      if (depth<6) for (let k=-3; k<=3; k+=3) for (let l=-3; l<=3; l+=3)
        if (terrain.depth(u+k,v+l)<draft) return false
    }
  }
  return clearQuays(a.x,a.z,sin,cos,length,margin)
}

// Terrain implementations need not be transferable to workers. Yield batches
// to the host so that a long coastal detour doesn't block a render.
function* seaCourse(all: Sea,start: Vector3,end: Vec3) {
  const [east,,south]=end, left=all.chart(east,south), goal=new Vector3(...end)
  // Ships at rest beside either end are left by the channel, or have made way.
  const sea={...all,ships:all.ships.filter(p=>Math.min(p.distanceTo(start),p.distanceTo(goal))>berthing)}
  const queue: Node[] = []
  const costs = new Map<number,number>()
  const stride = Math.ceil(field.width*field.step/spacing)+1
  const key = (x: number,z: number) => Math.round((z-start.z)/spacing)*stride+Math.round((x-start.x)/spacing)
  function add(node: Node) {
    costs.set(key(node.x,node.z),node.cost)
    let lo = 0, hi = queue.length
    while (lo<hi) {
      const mid = (lo+hi)>>1
      if (queue[mid].score>node.score) lo = mid+1
      else hi = mid
    }
    queue.splice(lo,0,node)
  }
  add({ x:start.x,z:start.z,cost:0,score:0 })
  while (queue.length) {
    const a = queue.pop()!
    if (a.cost>costs.get(key(a.x,a.z))!) continue
    if (Math.hypot(a.x-east,a.z-south)<spacing*2 && (yield* clear(sea,a,east,south))) {
      const path = [start]
      const nodes: Node[] = []
      for (let node: Node | undefined = a; node; node = node.prev) nodes.push(node)
      nodes.reverse()
      nodes.push({ x:east,z:south,cost:0,score:0 })
      for (let i=0; i<nodes.length-1;) {
        let j = i+1, end = nodes.length
        while (j+1<end) {
          const mid = (j+end)>>1
          if (yield* clear(sea,nodes[i],nodes[mid].x,nodes[mid].z)) j = mid
          else end = mid
          yield
        }
        path.push(new Vector3(nodes[j].x,seaLevel,nodes[j].z))
        i = j
      }
      // Halving misses some of the shortcuts around a headland.
      for (let i=0; i<path.length-2; i++) for (let j=path.length-1; j>i+1; j--)
        if (yield* clear(sea,path[i],path[j].x,path[j].z)) { path.splice(i+1,j-i-1); break }
      return path.slice(1).map((p):Vec3=>p.toArray())
    }
    for (let i=-1; i<=1; i++) for (let j=-1; j<=1; j++) {
      const x = a.x+i*spacing, z = a.z+j*spacing
      if (Math.abs(x)>-field.minX || Math.abs(z)>-field.minZ) continue
      const cost = a.cost+spacing*Math.hypot(i,j)
      if (cost>=(costs.get(key(x,z)) ?? Infinity) || !(yield* clear(sea,a,x,z))) continue
      add({ x,z,cost,score:cost+1.4*left(x,z),prev:a })
    }
    yield
  }
  return []
}

// Thran lies upstream. Follow the graded fairway through the meanders,
// checking draft at the moving hull just as on the open sea.
const river = channel(rivers.rivers.find(r => r.name==='Oukranos')!.line)
const fairway: Vec3[] = []
for (let i=0; i<river.length; i+=3) {
  const z = chartZ(river[i+1])
  if (z<=2253) fairway.push([chartX(river[i]),river[i+2]+.12,z])
}
// Clear of the shoals at the mouth, where a ship can turn.
fairway.push([fairway.at(-1)![0]+60,seaLevel,fairway.at(-1)![2]-18])

// The text's ship turns sharply south and passes over the drowned city on its way to Oriab.
// A course that runs by it goes over the place where one dives.
export const drowned = new Vector3(city[0],seaLevel,city[2])

function passesDrowned(start: Vector3,end: Vec3) {
  const leg=new Line3(start.clone().setY(seaLevel),new Vector3(...end).setY(seaLevel))
  const t=leg.closestPointToPointParameter(drowned,false)
  return t>0 && t<1 && leg.at(t,new Vector3()).distanceTo(drowned)<=1200
}

function departureCourse(terrain:Terrain,start:Vector3) {
  const out=departure(start)
  const exit=out.at(-1) ?? start.toArray()
  const river=terrain.water('surface',exit[0],exit[2])!.level>1
  const marks=river ? [...out,...fairway] : out
  return {marks,river,sea:new Vector3(...(marks.at(-1) ?? exit))}
}

function arrivalCourse(to:Berth) {
  const river=to.socket[1]>1
  const marks=river ? [...fairway.toReversed(),...to.channel.toReversed(),to.socket] :
    [...to.channel.toReversed(),to.socket]
  return {marks,river,sea:marks[0]}
}

// The ship's own rule along a course: it makes for one mark after another, eases in to
// each, and takes the cruise of the water it is on. The river is marked above sea level.
function sailTime(speed:Chart['speed'],start:Vec3,marks:Vec3[]) {
  const step=.1
  let [x,,z]=start, vx=0, vz=0, seconds=0
  for(const [a,h,b] of marks) {
    const river=h>0
    for(let d=Math.hypot(a-x,b-z);d>=.65;d=Math.hypot(a-x,b-z)) {
      const limit=Math.min(river ? 20 : speed(x,z),Math.sqrt((river?12:14)*d))
      const dx=(a-x)/d*limit-vx,dz=(b-z)/d*limit-vz
      const change=Math.min(1,8*step/Math.hypot(dx,dz))
      vx+=dx*change
      vz+=dz*change
      x+=vx*step
      z+=vz*step
      seconds+=step
    }
  }
  return seconds
}

export function sailingTimes(terrain:Terrain,chart:Chart,start:Vector3) {
  const from=departureCourse(terrain,start)
  const open=chart(from.sea.x,from.sea.z)
  let via:ReturnType<Chart>|undefined
  const known=new Map<Berth,number>()
  function time(to:Berth) {
    const arrival=arrivalCourse(to), [x,,z]=arrival.sea
    const path=passesDrowned(from.sea,arrival.sea) ?
      [...open.course(drowned.x,drowned.z),...(via??=chart(drowned.x,drowned.z)).course(x,z)] : open.course(x,z)
    return sailTime(chart.speed,start.toArray(),[...from.marks,...path,arrival.sea,...arrival.marks.slice(1)])
  }
  return (to:Berth)=>{
    let seconds=known.get(to)
    if(seconds===undefined) known.set(to,seconds=time(to))
    return seconds
  }
}

export function* voyage(sea: Sea,start: Vector3,to:Berth) {
  const from=departureCourse(sea.terrain,start), arrival=arrivalCourse(to)
  let path:Vec3[]
  if (passesDrowned(from.sea,arrival.sea)) {
    const near=yield* seaCourse(sea,from.sea,drowned.toArray())
    const far=yield* seaCourse(sea,drowned,arrival.sea)
    path=near.length && far.length ? [...near,...far] : []
  } else path=yield* seaCourse(sea,from.sea,arrival.sea)
  return path.length ? [...from.marks,...path,...arrival.marks.slice(1)] : []
}
