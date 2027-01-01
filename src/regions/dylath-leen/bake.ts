import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { Body, Carving, rock, top } from '../_kit-basalt/carving.ts'
import { hash, type Cell } from '../_kit-basalt/lattice.ts'
import { at, Units } from '../_kit-basalt/units.ts'
import { climb, flights, front, level, lighthouse, moleAt, moleTop, steps, streets, summit,
  taverns } from './plan.ts'
import { doorstep, lattice } from './masses.ts'
import { bays, bollards, brackets, casements, crates, doors, hoists, place, posts, stalls, type Lamp } from './fittings.ts'
import { lightmap } from './lamps.ts'
import { lanterns } from './light.ts'

export const inputs=['src/regions/_kit-basalt/*.ts','src/terrain/decks.ts']
const tile=46

export const bake:Bake=async ctx=>{
  const town=lattice()
  const ground=place(town)
  const sheets=new Map<string,Carving>(), body=new Body()
  const sheet=(c:Cell)=>{
    const id=c.z>front+4 && c.x<-66 ? 'lighthouse' : Math.abs(c.x)<11 && c.z>7 && c.z<20 ? 'gate' : 'rock-'+Math.floor((c.x+150)/tile)+'-'+Math.floor((c.z+60)/tile)
    if(!sheets.has(id)) sheets.set(id,new Carving())
    return sheets.get(id)!
  }
  // Lodgers burn few candles. Taller walls have rooms at more levels.
  const slits=town.emit(sheet,body,(c,k,y)=>{
    const next=town.neighbour(c,k)
    if(!next || c.z>front && c.x<-66 && c.x>lighthouse.x+7) return 0
    const p=hash(c.q*6+k,c.r,Math.round(y*4))
    return p<.018 ? 2 : p<.07 ? 1 : 0
  })

  // Feet follow the even fall of the street, not the lips of its stones.
  for(const c of town.cells.values()) {
    if(!c.open) continue
    const room=taverns.some(t=>c.floor===doorstep(t) && Math.hypot(c.x-t.x,c.z-t.z)<9)
    const rim=[5,4,3,2,1,0].map(k=>{
      const [x,z]=town.corner(c,k)
      const y=c.floor>=summit ? c.floor : room ? c.floor : c.z>front-3 && c.x<-66 && streets(x,z)>-.5 ? moleAt(x,z).height : level(z)
      return [x,y,z] as Vec3
    })
    body.fan(rim)
  }

  const stair=new Carving(), tread=new Units(stair,new Body())
  let y=climb.foot
  for(const [i,f] of flights.entries()) {
    const yaw=Math.atan2(f.dx,f.dz), l=at([f.x,y,f.z],yaw), half=climb.half+.25
    for(let k=0;k<f.count;k++) tread.box(l,.03*(hash(i,k)-.5),(k+1)*climb.rise-.9,(k+.5)*climb.tread,2*half,.9,climb.tread+.03,rock,.7+.3*hash(k,i))
    const length=f.count*climb.tread, rise=f.count*climb.rise
    body.quad(l(half,.05,-.15),l(-half,.05,-.15),l(-half,rise+.05,length),l(half,rise+.05,length))
    y+=rise
    const corner=steps[i+1]
    if(corner) {
      const n=9, rim=Array.from({length:n},(_,k):Vec3=>[corner[0]+(climb.landing+.35)*Math.sin(k*2*Math.PI/n),y+.01,corner[1]+(climb.landing+.35)*Math.cos(k*2*Math.PI/n)])
      stair.cap(rim,{kind:top,seed:hash(i,50),tone:.85})
      body.fan(rim)
      for(let k=0;k<n;k++) {
        const a=rim[k], b=rim[(k+1)%n]
        stair.quad([a[0],a[1]-1.2,a[2]],[b[0],b[1]-1.2,b[2]],b,a,{kind:rock,tone:.6})
      }
    }
  }

  const fronts=new Carving(), houses=new Units(fronts,body)
  const lamps:Lamp[]=[]
  for(const t of taverns) {
    const l=at([t.x,doorstep(t),t.z],t.yaw)
    houses.tavern(l)
    for(const x of [-1.55,1.6]) lamps.push({ at:l(x,2.3,-2.7), power:.55 })
    lamps.push({ at:l(0,2.6,-5), power:.25,indoors:true })
  }
  for(const [i,b] of bays(ground).entries()) {
    houses.bay(b.l)
    lamps.push({ at:b.l(0,1.9,.9+.1*(i%2)), power:.75,indoors:true })
  }
  const fittings=new Carving(), smiths=new Units(fittings,body)
  for(const [i,d] of doors(ground).entries()) {
    smiths.door(d.l,i%3===0)
    if(i%3===0) lamps.push({ at:d.l(0,1.7,.6), power:.3,indoors:true })
  }
  for(const b of brackets(ground)) {
    smiths.bracket(b.l)
    lamps.push({ at:b.l(0,2.95,1.1), power:1 })
  }
  for(const p of posts) {
    smiths.post(at(p.at),p.height,p.foot)
    lamps.push({ at:[p.at[0],p.at[1]+p.height,p.at[2]], power:p.power })
  }
  const above=place(town)
  for(const [i,h] of hoists(above).entries()) smiths.hoist(h.l,i)
  for(const c of casements(above)) {
    smiths.casement(c.l,c.awake,c.seed)
    if(c.awake) lamps.push({ at:c.l(0,.7,.7), power:.22,indoors:true })
  }
  const trade=new Carving(), carpenters=new Units(trade,body)
  for(const s of stalls) {
    const l=at([s.x,level(s.z),s.z],s.yaw)
    carpenters.stall(l,s.goods)
    lamps.push({ at:l(-1.1,1.9,.9), power:.55 })
  }
  for(const b of bollards) carpenters.bollard(at(b))
  for(const [i,c] of crates.entries()) {
    const l=at(c.at,c.yaw)
    if(c.kind==='coil') carpenters.coil(l)
    else if(c.kind==='cask') { carpenters.barrel(l,0,0); carpenters.barrel(l,.8,.2) }
    else { carpenters.crate(l,.95); carpenters.crate((x,y,z)=>l(x+1.05,y,z+.1),.8); if(i%2) carpenters.crate((x,y,z)=>l(x+.3,y+.78,z),.7) }
  }
  const head=new Units(sheets.get('lighthouse')!,body)
  head.beacon(at([lighthouse.x,33.6,lighthouse.z]))
  lamps.push({ at:[lighthouse.x,moleTop+4,lighthouse.z-9], power:.9 })

  const guest=new Carving()
  new Units(guest,new Body()).stranger(at([0,0,0]))
  sheets.set('stranger',guest)
  sheets.set('stair',stair)
  sheets.set('taverns',fronts)
  sheets.set('fittings',fittings)
  sheets.set('trade',trade)
  let triangles=0
  for(const [name,g] of sheets) {
    const p:Vec3=name==='gate' ? [0,level(0),0] : [0,0,0]
    triangles+=g.triangles
    ctx.mesh({ name,geometry:g.geometry().translate(-p[0],-p[1],-p[2]),position:p,ink:0,tone:1 },{repeated:true,authored:true})
    ctx.place(name,[new Matrix4()])
  }
  ctx.collider('rock',body.geometry())
  ctx.silhouette({ name:'skyline',position:[0,0,0],geometry:horizon(town.cells.values()),ink:0,tone:.4 })
  const map=lightmap(town,lamps)
  ctx.texture('lamplight',map.side,map.side,map.data)
  const flames=lamps.filter(l=>!l.indoors)
  ctx.texture('lanterns',flames.length*2,1,lanterns(flames))
  console.log('Dylath-Leen',town.cells.size,'columns',triangles,'triangles',body.xyz.length/9,'solid',slits,'slits',lamps.length,'lamps')
}

// From far away the town is a comb of black pipes. Keep the tallest column of each plot.
function horizon(cells:Iterable<Cell>) {
  const plots=new Map<string,{ x:number;z:number;y:number;n:number;low:number }>()
  for(const c of cells) {
    if(c.open) continue
    const y=c.spans.at(-1)![1], id=Math.floor(c.x/8.5)+'/'+Math.floor(c.z/8.5)
    const p=plots.get(id)
    if(!p) plots.set(id,{ x:c.x,z:c.z,y,n:1,low:y })
    else { if(y>p.y) { p.x=c.x; p.z=c.z; p.y=y } p.n++; p.low+=y }
  }
  const xyz:number[]=[]
  const post=(x:number,z:number,y:number,r:number)=>{
    const p=(k:number,h:number)=>[x+r*Math.sin(k*Math.PI/2),h,z+r*Math.cos(k*Math.PI/2)]
    for(let k=0;k<4;k++) xyz.push(...p(k,-2),...p(k+1,-2),...p(k+1,y),...p(k,-2),...p(k+1,y),...p(k,y))
  }
  const tall=[...plots.values()].filter(p=>p.n>8).sort((a,b)=>b.y-a.y)
  for(const p of tall.slice(0,40)) post(p.x,p.z,p.y,2.6)
  for(const p of tall.slice(0,48)) post(p.x,p.z,p.low/p.n,5.4)
  const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.computeVertexNormals()
  return g
}
