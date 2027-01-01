import { Matrix4, Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { garden } from '../../flora/index.ts'
import { bridge, type Bridge } from '../_kit-ulthar/bridge.ts'
import { cottage } from '../_kit-ulthar/cottage.ts'
import { raise } from '../_kit-ulthar/house.ts'
import { ink } from '../_kit-ulthar/shell.ts'
import { rock, seat, type Rock } from '../_kit-rock/rocks.ts'
import { ivy, temple, tower } from '../_kit-ulthar/temple.ts'
import { mason, type Mason } from '../_kit-ulthar/yard.ts'
import { earth } from './earth.ts'
import { tavern } from './inn.ts'
import { bridges, edge, ground, hatheg, northDeck, paving, places, streets } from './plan.ts'
import { reserved, settle } from './town.ts'

export const inputs=['src/regions/_kit-ulthar/*.ts','src/regions/_kit-rock/*.ts','src/flora/*.ts']
const pose=(x:number,y:number,z:number,yaw=0)=>new Matrix4().makeRotationY(yaw).setPosition(x,y,z)

// Riverbeds as the field has them, a little deeper than they need be.
const bed=(s:number,length:number,shore:number)=>shore-13*Math.sin(Math.PI*Math.min(1,Math.max(0,s/length)))-2
function crossings(m:Mason) {
  const plans:[Bridge,Matrix4][]=[]
  {
    const {from:[,z0],to:[,z1]}=bridges.north, length=z1-z0
    const start=northDeck(z0)-.1
    plans.push([{length,spans:[20.5,24.5,24.5,20.5],pier:5.4,half:4.5,wall:.86,victim:2,spring:-13.4,
      deck:s=>start+(.19-start)*s/length+2.3*(4*s*(length-s)/length**2)**1.4, foot:s=>bed(s,length,-3.4)},pose(0,0,z0,-Math.PI/2)])
  }
  {
    const {from:[x0,b0],to:[x1,b1]}=bridges.west, length=Math.hypot(x1-x0,b1-b0), far=Math.hypot(x0,b0)
    plans.push([{length,spans:[18,20,18],pier:4.6,half:3.5,wall:.84,spring:-10,
      deck:s=>.17+21*(far-s)/hatheg.length+.7*(4*s*(length-s)/length**2)**1.4, foot:s=>bed(s,length,1)},pose(x0,0,b0,-Math.atan2(b1-b0,x1-x0))])
  }
  for(const [b,at] of plans) {
    const mid=new Vector3(b.length/2,0,0).applyMatrix4(at), p=new Vector3()
    const s=m.shell(mid.x,mid.z)
    s.stand(at,()=>{},()=>bridge(s,b,f=>m.face(f.map(v=>p.set(...v).applyMatrix4(at).toArray()))))
    for(let i=0;i<7;i++) m.shade(at.clone().multiply(pose((i+.5)*b.length/7,b.deck((i+.5)*b.length/7)+1,0)),0,0,0,b.half+b.wall,.02,b.length/7,false,-3.4)
    for(let i=0;i<4;i++) {
      const x=b.length*(i+.5)/4
      for(const k of [-1,1]) m.out.put('lantern',at.clone().multiply(pose(x,b.deck(x)+1.02,k*(b.half+.35),k>0?0:Math.PI)))
    }
  }
}

function shrine(m:Mason) {
  const [x,z,r,y]=places[1], at=pose(x,y,z), s=m.shell(x,z), p=new Vector3()
  s.stand(at,()=>{},()=>{
    temple(s,f=>m.face(f.map(v=>p.set(...v).applyMatrix4(at).toArray())))
    ivy(s)
  })
  m.shade(at,0,tower.floor+4.9,0,6.7,3.8,13.4,false,-20)
  m.shade(at,0,tower.floor+4.9,0,6.7,3.8,13.4,true,-20)
  // A low wall round the hilltop, open where the ways come up.
  const n=Math.ceil(2*Math.PI*(r+.9)/2)
  for(let i=0;i<n;i++) {
    const a=i/n*Math.PI*2, u=x+(r+.9)*Math.sin(a), v=z+(r+.9)*Math.cos(a)
    if(streets.some(({nodes})=>nodes.some(([q,w],k)=>k&&near(u,v,nodes[k-1],[q,w])<3.1))) continue
    m.out.put('drystone',pose(u,ground(u,v)-.02,v,a))
  }
}
function near(x:number,z:number,a:readonly number[],b:readonly number[]) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
}

function climb(m:Mason) {
  const {nodes,width}=streets.find(s=>s.name==='steps')!
  for(let i=1;i<nodes.length;i++) {
    const [ax,az,ay]=nodes[i-1],[bx,bz,by]=nodes[i], l=Math.hypot(bx-ax,bz-az), n=Math.round((ay-by)/.24)
    const s=m.shell(ax,az), yaw=Math.atan2(bx-ax,bz-az)
    for(let k=0;k<n;k++) {
      const t=(k+.5)/n, x=ax+(bx-ax)*t, z=az+(bz-az)*t
      if(Math.hypot(x-places[1][0],z-places[1][1])<places[1][2]-.3) continue
      s.at(x,ay+(by-ay)*t-.3,z,yaw,()=>s.box(0,0,0,width+.2,.42,l/n+.12,ink.pale,'ashlar','flrt'))
    }
  }
}

function market(m:Mason) {
  const [x,z,,y]=places[0], s=m.shell(x,z)
  // The town well under its little roof.
  s.at(16.6,y,12.4,.3,()=>{
    s.turn(0,0,[[0,2.3],[.2,2.3],[.2,1.9],[.4,1.9],[.4,1.25]],ink.stone,'ashlar',8)
    s.turn(0,0,[[.4,1.2],[1.2,1.15],[1.28,1.3],[1.4,1.3],[1.4,.86],[.3,.86]],ink.pale,'ashlar',12)
    s.turn(0,0,[[1,.86],[1,.001]],0x1c2a33,'plaster',12)
    for(const k of [-1,1]) {
      s.box(k*1.25,.4,0,.2,3,.2,0x5b4232)
      s.rod([k*1.25,2.6,0],[k*1.25,3.4,1],.06,0x5b4232)
    }
    s.rod([-1.4,2.5,0],[1.4,2.5,0],.11,0x6a4a32,'timber',.11,7)
    s.rod([0,2.5,.1],[0,1.5,.1],.02,0x9a8662,'timber',.02,4)
    s.turn(0,.1,[[1.2,.15],[1.52,.19]],0x6a4a32,'timber',8)
    for(const k of [1,-1]) {
      const p:Vec3[]=[[-1.75,3.15,k*1.35],[1.75,3.15,k*1.35],[1.75,4.35,0],[-1.75,4.35,0]]
      s.poly(k>0?p:[p[1],p[0],p[3],p[2]],ink.tile,'tile')
      const u=p.map(([a,b,c])=>[a,b-.1,c] as Vec3)
      s.poly(k>0?[u[1],u[0],u[3],u[2]]:u,0x5b4232,'timber',0,.6)
    }
  })
  for(const [r,h] of [[2.2,.2],[1.8,.4]]) m.solid(pose(16.6,y,12.4,.3),0,-.2,0,r*1.7,h+.2,r*1.7)
  m.solid(pose(16.6,y,12.4,.3),0,0,0,2.3,1.4,2.3)
  m.solid(pose(16.6,y,12.4,.3),0,3.1,0,3.5,1.2,2.6)
  const goods=['cabbages','wool','loaves','apples','cabbages','wool']
  for(const [i,[u,v,yaw]] of [[11,-3.5,.1],[17,-4.6,-.05],[24.6,-2.4,-.7],[12.5,16.4,Math.PI-.1],[18.6,17.3,Math.PI+.1],[25.2,13.4,Math.PI+.8]].entries()) {
    const at=pose(u,y,v,yaw)
    m.out.put('stall',at)
    m.out.put(goods[i],at.clone().multiply(pose(0,.86,.3)))
    m.out.put(i%2?'crate':'sacks',at.clone().multiply(pose(2,0,-.3)))
    m.shade(at,0,2.4,0,1.2,.05,3.5,false,-.1)
  }
  for(const [u,v,yaw] of [[26.6,5.4,.7],[8.4,12.6,2.4],[-9.4,123.4,1.9],[62,-54,1.4]] as const) m.out.put('cart',pose(u,ground(u,v),v,yaw))
}

function riverYard(m:Mason) {
  // The hovel stands at the back of a neglected yard, dark under spreading oaks.
  const x=98.5,z=-63, y=ground(x,z)+.12, s=m.shell(x,z)
  cottage(s,{x,z,y,yaw:-Math.PI/2+.25,w:7,d:4.8,tint:0x6d675b,roof:0x5b5238,dead:true},m.out)
  for(const [u,v,yaw,skip] of [[88.5,-53,.1,0],[90.6,-52.6,.05,1],[88.2,-55.4,1.5,1],[87.9,-57.5,1.62,0],[88.4,-66.6,1.5,0],[88.8,-68.8,1.4,0]] as const)
    if(!skip) m.out.put('picket',pose(u,ground(u,v)-.06,v,yaw))
  // Steps where the washing is done, and a mooring for a punt.
  for(const [u,v] of [[74,-65],[76.2,-65.4]]) m.out.put('bench',pose(u,ground(u,v),v,.2))
}

export const bake:Bake=async ctx=>{
  const plants=garden(ctx), m=mason(ctx,plants), rng=random('yards'), houses=settle()
  for(const h of houses) {
    raise(m.shell(h.x,h.z),h,m.out)
    // Things people leave beside their doors.
    const c=Math.cos(h.yaw),s=Math.sin(h.yaw)
    for(const k of [-1,1]) {
      if(rng()>.42 || h.pend) continue
      const a=k*(h.w/2-.55), u=h.x+a*c+.44*s, v=h.z-a*s+.44*c
      m.out.put(['barrel','crate','tub','tub','bench','sacks'][Math.floor(rng()*6)],pose(u,ground(u,v),v,h.yaw+(rng()-.5)*.3))
    }
  }
  tavern(m.shell(-29,51),m.out)
  crossings(m)
  shrine(m)
  climb(m)
  market(m)
  riverYard(m)

  const trees:[number,number][]=[]
  const oaks=[[92,-69,1.05],[104.5,-57,1.1],[103,-70,.95],[95,-53.5,.9]] as const
  for(const [x,z,size] of oaks) plants.add('ancient-oak',x,ground(x,z)-.2,z,x,size)
  const steep=(x:number,z:number)=>Math.hypot(ground(x+.5,z)-ground(x-.5,z),ground(x,z+.5)-ground(x,z-.5))
  const taken=(x:number,z:number,r:number)=>paving(x,z)<r || edge(x,z)>-1 ||
    houses.some(h=>{ const c=Math.cos(h.yaw),s=Math.sin(h.yaw),dx=x-h.x,dz=z-h.z,a=dx*c-dz*s,b=dx*s+dz*c; return Math.abs(a)<h.w/2+r&&b<r&&b>-h.d-r })
  for(let i=0;i<900;i++) {
    const x=-80+194*rng(),z=-70+200*rng()
    const hill=Math.hypot(x+53,z-37)
    if(taken(x,z,hill<30?1.6:1.9) || steep(x,z)>1.1 || [...reserved.slice(1),[-13,49,9]].some(([u,v,r])=>Math.hypot(x-u,z-v)<r) || hill<12.8) continue
    if(trees.some(([u,v])=>Math.hypot(u-x,v-z)<8.5)) continue
    trees.push([x,z])
    const kind=hill<27 ? 'cypress' : (['orange','apple','ash','elm','apple','birch'] as const)[Math.floor(rng()*6)]
    plants.add(kind,x,ground(x,z)-.1,z,rng()*6,kind==='cypress'?.55+.35*rng():kind==='ash'||kind==='elm'?.5+.18*rng():.7+.3*rng())
  }
  // The turf is the world's own. Only what somebody planted stands here.
  for(let i=0;i<700;i++) {
    const x=-80+194*rng(),z=-70+200*rng()
    if(taken(x,z,.35) || steep(x,z)>.8 || reserved.slice(1,3).some(([u,v,r])=>Math.hypot(x-u,z-v)<r)) continue
    const wild=Math.hypot(x-95,z+62)<14, by=houses.some(h=>Math.hypot(x-h.x,z-h.z)<h.w/2+h.d+1)
    if(!wild&&!by) continue
    plants.add(wild?'sedge':(['lavender','rose','iris','rosebush'] as const)[Math.floor(rng()*4)],x,ground(x,z)-.03,z,rng()*6,.75+.35*rng())
  }
  // Bushes and boulders hold the steep sides of the temple hill.
  const thicket=random('hillside')
  const rocks:Rock[]=['boulder-1','boulder-3','block-1'], rockery=new Map<Rock,Matrix4[]>()
  for(let i=0;i<300;i++) {
    const a=thicket()*6.283,r=14+14*thicket(),x=-53+r*Math.sin(a),z=37+r*Math.cos(a), size=.55+.75*thicket()
    if(taken(x,z,(i%6?.5:1.5)+size) || reserved.slice(1,3).some(([u,v,q])=>Math.hypot(x-u,z-v)<q)) continue
    if(i%6) { plants.add((['hawthorn','rosebush','hawthorn','gorse'] as const)[i%4],x,ground(x,z)-.15,z,a,size*.8); continue }
    const name=rocks[i/6%3], list=rockery.get(name) ?? []
    rockery.set(name,list)
    list.push(seat(name,x,ground(x,z)-.2*steep(x,z),z,size*1.1,thicket))
  }
  for(const [name,list] of rockery) {
    ctx.mesh({name:'crag-'+name,geometry:rock(name),position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:60})
    ctx.place('crag-'+name,list)
  }
  plants.bake()

  const field=earth(m.lamps)
  ctx.mesh({name:'market-cross',geometry:field.translate(-20,-.17,-3),position:[20,.17,3],ink:0,tone:1})
  const solid=field.clone().translate(20,.17,3)
  m.finish([solid],i=>i<houses.length ? i%6===0 : true)
}
