import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { localToFrame } from '../../core/coordinates.ts'
import type { BakeContext } from '../../core/site.ts'
import { garden } from '../../flora/index.ts'
import type { Kind } from '../../flora/kinds.ts'
import { drift, type Way } from '../../terrain/grain.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { part } from '../_kit-ulthar/parts.ts'
import { Shell } from '../_kit-ulthar/shell.ts'
import { drop, pebbles, pick, scatter, seat, stones, type Bed, type Rock } from '../_kit-rock/rocks.ts'

export const inputs=['build/world-patches.json','src/terrain/grain.ts','src/regions/_kit-west/*.ts','src/regions/_kit-ulthar/{shell,parts}.ts',
  'src/regions/_kit-rock/rocks.ts','src/flora/*.ts']
// The land as it was composed, in the metres of the place.
export function landOf({site}:BakeContext):Level {
  const {sample}=bakedTerrain('build/assets/world')
  return (x,z)=>{
    const [a,,b]=localToFrame(site,[x,0,z])
    return sample.height('surface',a,b)-site.origin[1]
  }
}
type Level=(x:number,z:number)=>number
// What stands about in a yard, with the name that gives it its material and what stops a walker.
const goods={
  cart:['cart-yard',1.7,1.2,2.4], barrel:['barrel-yard',.7,.86,.7], crate:['crate-yard',.8,.55,.6], sacks:['sacks-yard',1.2,.7,.8],
  bench:['bench-yard',1.7,.5,.42], tub:['tub-yard',.76,.6,.76], drystone:['wall-low',2.06,.95,.44], stall:['stall-yard',3,.86,1.2],
  rick:['thatch-rick',2.6,2.4,2.6], punt:['hull-punt',1.2,.5,4.2], nets:['canvas-nets',2.6,1.7,.2], 'pots-3':['pot-yard',1,.6,.3],
  well:['wall-well',2.1,.95,2.1],
} as const
export type Good=keyof typeof goods
export type Thing=readonly [good:Good,x:number,z:number,yaw?:number,size?:number]

function well() {
  const s=new Shell('well')
  s.turn(0,0,[[-.6,1.06],[.72,1],[.74,1.12],[.92,1.12],[.92,.74],[.3,.72],[.3,.01]],0xb9ab96,'ashlar',14)
  for(const k of [-1,1]) s.box(k*.94,.6,0,.16,1.7,.2,0x6e5540)
  s.rod([-1.1,2.1,0],[1.1,2.1,0],.09,0x7a5c40,'timber',.09,7)
  s.rod([.1,2.1,.09],[.1,.7,.09],.025,0x8d7a5e,'timber',.025,4)
  s.turn(.1,.09,[[.5,.13],[.74,.17]],0x7c5a3c,'timber',8)
  return s.geometry()
}
// Turns the row of pieces along a line into a field wall that follows the ground.
export function wall(a:readonly [number,number],b:readonly [number,number]):Thing[] {
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(d/2.02),yaw=Math.atan2(a[1]-b[1],b[0]-a[0])
  return Array.from({length:n},(_,i)=>['drystone',a[0]+(b[0]-a[0])*(i+.5)/n,a[1]+(b[1]-a[1])*(i+.5)/n,yaw+.03*Math.sin(i*5)])
}
export function furnish(ctx:BakeContext,level:Level,things:readonly Thing[]) {
  const solids:BufferGeometry[]=[]
  for(const good of new Set(things.map(t=>t[0]))) {
    const [name,w,h,d]=goods[good], places=things.filter(t=>t[0]===good).map(([,x,z,yaw=0,size=1])=>
      new Matrix4().makeRotationY(yaw).scale(new Vector3(size,size,size)).setPosition(x,level(x,z)+(good==='punt'?.14:0),z))
    ctx.mesh({name,geometry:good==='well'?well():part(good),position:[0,0,0],ink:0,tone:1},{repeated:true})
    ctx.place(name,places)
    for(const m of places) solids.push((good==='well'?new CylinderGeometry(1.1,1.1,h+.6,10):new BoxGeometry(w,h+.6,d)).toNonIndexed().translate(0,h/2-.3,0).applyMatrix4(m))
  }
  for(const g of solids) for(const key of ['normal','uv']) g.deleteAttribute(key)
  ctx.collider('yard',mergeGeometries(solids))
}

export type Plant=readonly [kind:Kind,x:number,z:number,size?:number]
export function planted(ctx:BakeContext,level:Level,plants:readonly Plant[]) {
  const g=garden(ctx)
  for(const [kind,x,z,size=1] of plants) g.add(kind,x,level(x,z)-.03,z,x*7+z*3,size)
  g.bake()
}

// Loose stones where nobody walks: a few along the lanes, more in heaps.
export function strewn(ctx:BakeContext,level:Level,rng:()=>number,n:number,at:()=>readonly [number,number],free:(x:number,z:number)=>boolean,half=.3) {
  const bed:Bed={}
  for(let i=0;i<n;i++) {
    const [a,b]=at()
    for(let j=0;j<5;j++) {
      const x=a+(j&&1)*(rng()-.5)*3,z=b+(j&&1)*(rng()-.5)*3
      if(!free(x,z)) continue
      const name:Rock=pick(j?pebbles:stones,rng)
      drop(bed,name,seat(name,x,level(x,z),z,(j?.3:1)*half*(.6+.9*rng()),rng))
    }
  }
  scatter(ctx,bed,{prefix:'strewn-'})
}

function laid(ctx:BakeContext,name:string,g:BufferGeometry,tint:number,authored=false) {
  const c=new Color(tint),n=g.attributes.position.count
  g.setAttribute('color',new Float32BufferAttribute(Array.from({length:n},()=>c.toArray()).flat(),3))
  g.setAttribute('inkTone',new Float32BufferAttribute(Array.from({length:n},()=>[0,1]).flat(),2))
  // Whatever lies on the ground is charted from above.
  const {position,normal}=g.attributes,chart:number[]=[],flow:number[]=[]
  for(let i=0;i<n;i++) {
    const a=normal.getX(i),h=normal.getY(i),l=Math.hypot(a,h)
    chart.push(position.getX(i),-position.getZ(i))
    flow.push(h/l,-a/l,0,0)
  }
  g.setAttribute('strokeUv',new Float32BufferAttribute(chart,2)).setAttribute('flow',new Float32BufferAttribute(flow,4))
  const surface={name,geometry:g,position:[0,0,0] as const,ink:0,tone:1}
  if(!authored) return ctx.mesh(surface)
  ctx.mesh(surface,{repeated:true,authored:true})
  ctx.place(name,[new Matrix4()])
}

// One closed cover over the ground wherever depth is above nothing. It thins out along the
// line where depth ends and goes under the earth there, so that no hem shows. An authored one
// is drawn by the runtime of its place.
export function blanket(ctx:BakeContext,name:string,level:Level,depth:Level,[l,t,r,b]:readonly [number,number,number,number],step:number,tint:number,authored=false) {
  const p:number[]=[],ix:number[]=[],known=new Map<string,number>(),cols=Math.round((r-l)/step),rows=Math.round((b-t)/step)
  const field=Array.from({length:(cols+1)*(rows+1)},(_,k)=>depth(l+k%(cols+1)*step,t+Math.floor(k/(cols+1))*step))
  const f=(i:number,j:number)=>field[j*(cols+1)+i]
  function vertex(i:number,j:number,u:number,v:number) {
    const w=u===i&&v===j?0:Math.max(.15,Math.min(.85,f(i,j)/(f(i,j)-f(u,v)))),key=[i+(u-i)*w,j+(v-j)*w].map(n=>n.toFixed(3)).join()
    if(!known.has(key)) {
      const x=l+(i+(u-i)*w)*step,z=t+(j+(v-j)*w)*step
      known.set(key,p.length/3)
      p.push(x,level(x,z)+(w?-.09:Math.min(.42,.05+f(i,j))),z)
    }
    return known.get(key)!
  }
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) for(const tri of [[[i,j],[i,j+1],[i+1,j]],[[i+1,j],[i,j+1],[i+1,j+1]]]) {
    const rim:number[]=[]
    for(let k=0;k<3;k++) {
      const [a,c]=tri[k],[d,e]=tri[(k+1)%3],on=f(a,c)>0
      if(on) rim.push(vertex(a,c,a,c))
      if(on!==f(d,e)>0) rim.push(on?vertex(a,c,d,e):vertex(d,e,a,c))
    }
    for(let k=2;k<rim.length;k++) if(new Set([rim[0],rim[k-1],rim[k]]).size===3) ix.push(rim[0],rim[k-1],rim[k])
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setIndex(ix)
  g.computeVertexNormals()
  laid(ctx,name,g,tint,authored)
}

// A paved way lies on the ground as it goes. Its slabs give out towards both edges.
export function paved(ctx:BakeContext,name:string,level:Level,way:Way,width:number,tint=0xffffff,lift=.13) {
  const total=way.slice(1).reduce((n,[x,z],i)=>n+Math.hypot(x-way[i][0],z-way[i][1]),0)
  const rows=Math.ceil(total/1.1),cols=8,p:number[]=[],ix:number[]=[]
  const point=(t:number)=>{
    let left=t
    for(let i=1;;i++) {
      const [a,b]=way[i-1],u=way[i][0]-a,v=way[i][1]-b,l=Math.hypot(u,v)
      if(left<=l || i===way.length-1) return [a+u*left/l,b+v*left/l]
      left-=l
    }
  }
  for(let j=0;j<=rows;j++) {
    const s=total*j/rows,[x,z]=point(s),[a,b]=point(Math.max(0,s-1.6)),[c,d]=point(Math.min(total,s+1.6)),l=Math.hypot(c-a,d-b)
    for(let i=0;i<=cols;i++) {
      const k=2*i/cols-1,edge=i===0||i===cols
      const off=k*(width/2)*(Math.abs(k)>.7?.9+.24*drift(x+k*40,z,1.7):1)
      const u=x-(d-b)/l*off,v=z+(c-a)/l*off
      p.push(u,level(u,v)+(edge?-.12:lift),v)
      if(i&&j) { const q=j*(cols+1)+i; ix.push(q-cols-2,q-1,q,q-cols-2,q,q-cols-1) }
    }
  }
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setIndex(ix)
  g.computeVertexNormals()
  // Whichever way it runs, it lies face up.
  if(g.attributes.normal.getY(cols+3)<0) { for(let i=0;i<ix.length;i+=3) [ix[i],ix[i+1]]=[ix[i+1],ix[i]]; g.setIndex(ix); g.computeVertexNormals() }
  laid(ctx,name,g,tint)
}
