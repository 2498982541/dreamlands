import { Box3, FrontSide, Matrix4, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { arch, arches, bough, dead, dwelling, hollow, log, moonTree, rootwork } from '../../flora/oaks.ts'
import { fungus } from '../../flora/fungi.ts'
import { burrow, fern, moss } from '../../flora/undergrowth.ts'
import { phosphor, tau, v, Wood, type Lamp } from '../../flora/limb.ts'
import { zoog } from '../../creatures/zoog/model.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { hollowOak, steps, treadway } from '../../routes/threshold/passage.ts'
import { offset, seam, stair } from '../../routes/threshold/way.ts'
import { council, gap, garden, kinds, moon, onPath, open, origin, path, record, ring, side, slab, smooth, span, type Kind, type Plant, type Watcher } from './plan.ts'
import { crown } from './crown.ts'
import { ironRing, megalith, slabStone } from './stones.ts'

export const inputs=['build/world-patches.json','src/flora/{limb,oaks,fungi,undergrowth}.ts','src/routes/threshold/*.ts','src/creatures/zoog/model.ts','src/regions/enchanted-wood/*.ts']

const shape: Record<Kind,(level: number)=>Wood>={
  'arch-0':l=>arch(arches[0],l),'arch-1':l=>arch(arches[1],l),'arch-2':l=>arch(arches[2],l),'arch-3':l=>arch(arches[3],l),
  'bough-0':l=>bough('bough',l),'bough-1':l=>bough('serpent',l),'dead-0':l=>dead('struck',l),'dead-1':l=>dead('dying',l),
  'log-0':l=>log('fallen brother',l),'rootwork-0':l=>rootwork('roots',l),'rootwork-1':l=>rootwork('knuckles',l),
  'crown-0':l=>crown(l,true),'crown-1':l=>crown(l),bonnet:l=>fungus('bonnet',l),puffball:l=>fungus('puffball',l),trumpet:l=>fungus('trumpet',l),
  coral:l=>fungus('coral',l),bracket:l=>fungus('bracket',l),fern,moss,burrow,
}
const brightness: Partial<Record<Kind,number>>={ bonnet:1,puffball:.9,trumpet:1,coral:.8,bracket:.9 }

export const bake: Bake=async ctx=> {
  const {sample}=bakedTerrain('build/assets/world')
  const [east,level,south]=origin
  const at=(x: number,z: number)=>sample('surface',east+x,south+z)
  const bed=(x: number,z: number)=>at(x,z).height-level
  const rng=random('enchanted wood'), plants: Plant[]=[]
  // Nothing of the roof or the rot hangs into the way down the last stair and on
  // to the ring: two metres to each side of the walker and three high.
  const way: Matrix4[]=[]
  const step=(p: Vector3,dx: number,dz: number)=>way.push(new Matrix4().makeRotationY(Math.atan2(dx,dz)).setPosition(p))
  for (let s=seam-6;s<stair.length;s++) { const {p,d}=stair.along(s); step(p.add(offset).sub(v(...origin)),d.x,d.z) }
  for (let s=0;;s++) {
    const {x,z,dx,dz}=onPath(s)
    if (Math.hypot(x-ring.x,z-ring.z)<ring.r) break
    step(v(x,bed(x,z),z),dx,dz)
  }
  const room=new Box3(v(-2,.25,-.5),v(2,3,.5)), sizes=new Map<Kind,MeshBVH[]>()
  function hangs({kind,x,y,z,yaw,scale}: Plant) {
    const at=new Matrix4().makeRotationY(yaw).scale(v(scale,scale,scale)).setPosition(x,y,z)
    const near=way.filter(m=>Math.hypot(m.elements[12]-x,m.elements[14]-z)<14*scale)
    if (!near.length) return false
    // The nearest and the farthest shape differ in their outline.
    if (!sizes.has(kind)) sizes.set(kind,[0,3].map(l=>new MeshBVH(shape[kind](l).geometry())))
    const back=at.invert()
    return near.some(m=>{
      const box=back.clone().multiply(m)
      return sizes.get(kind)!.some(tree=>tree.intersectsBox(room,box))
    })
  }
  const add=(kind: Kind,x: number,z: number,yaw: number,scale: number,lift=0,more: Partial<Plant>={})=>{
    const plant={kind,x,z,y:bed(x,z)+lift,lift,yaw,scale,...more}
    if (!/^(crown|rootwork)/.test(kind) || !hangs(plant)) plants.push(plant)
  }
  const wild=(x: number,z: number)=> {
    if (Math.hypot(x,z)>415) return false
    for (const [a,b] of [[0,0],[6,0],[-6,0],[0,6],[0,-6]]) {
      const g=at(x+a,z+b)
      if (g.ground!=='forest' && g.ground!=='road' || g.normal[1]<.8 || g.height<20.4) return false
    }
    return true
  }
  const fromRing=(x: number,z: number)=>Math.hypot(x-ring.x,z-ring.z)
  const fromSlab=(x: number,z: number)=>Math.hypot(x-slab.x,z-slab.z)
  const fromHouse=(x: number,z: number)=>Math.hypot(x-council.x,z-council.z)
  const trunk=stair.along(seam-7).p.add(offset).sub(v(...origin))
  const hollowTree=(x: number,z: number)=> {
    let d=Math.hypot(x-trunk.x,z-trunk.z)-5
    for (let s=seam;s<stair.length;s+=4) { const {p}=stair.along(s); d=Math.min(d,Math.hypot(p.x+offset.x-east-x,p.z+offset.z-south-z)) }
    return d
  }

  // Brackets hold on to the bark that is really there.
  const barks=arches.map(a=>new MeshBVH(arch(a,1).geometry()))
  function bark0(k: number,home: Matrix4,out: Vector3,h: number) {
    if (k<0) return
    const side=rng()<.5 ? -1 : 1, {span,girth}=arches[k], ray=new Ray(v(side*(span+girth+.3)+out.x*5,h,out.z*5),out.clone().negate())
    const hit=barks[k].raycastFirst(ray,FrontSide)
    if (!hit || hit.distance>5) return
    // Five shelves stand one above the other. Where the bark leans away or ends they would hang in the air.
    const holds=[-.4,.35,.75].every(up=> {
      const other=barks[k].raycastFirst(new Ray(ray.origin.clone().setY(h+up),ray.direction),FrontSide)
      return other && Math.abs(other.distance-hit.distance)<.32
    })
    if (!holds) { rng(); return } // the rest of the wood keeps its places
    const p=hit.point.clone().applyMatrix4(home), n=hit.face!.normal.clone().transformDirection(home)
    return {x:p.x,y:p.y,z:p.z,yaw:Math.atan2(-n.z,n.x)}
  }

  // The tunnel over the road.
  const boles: {x:number;z:number;r:number;k:number;home:Matrix4}[]=[]
  function oak(k: number,x: number,z: number,yaw: number,scale: number) {
    add(('arch-'+k) as Kind,x,z,yaw,scale,-.25)
    const home=new Matrix4().makeRotationY(yaw).scale(v(scale,scale,scale)).setPosition(x,bed(x,z)-.25,z)
    const {span,girth}=arches[k]
    for (const s of [-1,1]) boles.push({x:x+Math.cos(yaw)*s*(span+girth)*scale,z:z-Math.sin(yaw)*s*(span+girth)*scale,r:girth*scale,k,home})
  }
  const line: {x:number;z:number}[]=[]
  for (let s=9,i=0;s<=open;s+=12.5+2.5*rng(),i++) {
    const {x,z,dx,dz}=onPath(s)
    if (fromRing(x,z)<ring.r+7 || fromSlab(x,z)<13) continue
    const k=[0,2,3,1,2,0,3][i%7], scale=1.02+.16*rng()
    oak(k,x+(rng()-.5)*.7,z+(rng()-.5)*.7,Math.atan2(dx,dz)+(i%2 ? Math.PI : 0)+(rng()-.5)*.24,scale)
    line.push({x,z})
  }
  // The first ranks round the clearing face it, leaving the ways in and the pale tree.
  for (let i=0;i<13;i++) {
    const a=i/13*tau, r=ring.r+11.5+3*rng(), x=ring.x+Math.cos(a)*r, z=ring.z+Math.sin(a)*r
    if (gap(path,x,z).r<9 || Math.hypot(x-moon.x,z-moon.z)<9 || fromSlab(x,z)<13 || fromHouse(x,z)<12) continue
    oak(i%4,x,z,Math.PI/2-a+(rng()-.5)*.5,1.05+.25*rng())
    line.push({x,z})
  }
  for (let j=-28;j<=28;j++) for (let i=-28;i<=28;i++) {
    const x=(i+.5*(j&1)+(rng()-.5)*.55)*15.2, z=(j+(rng()-.5)*.55)*14.2, yaw=rng()*tau, k=Math.floor(rng()*4), scale=.86+.42*rng()
    if (!wild(x,z)) continue
    const road=Math.min(gap(path,x,z).r,gap(garden,x,z).r)
    if (road<13 || fromRing(x,z)<ring.r+15 || fromSlab(x,z)<17 || Math.hypot(x-moon.x,z-moon.z)<13 || fromHouse(x,z)<15 || hollowTree(x,z)<12) continue
    if (line.some(p=>Math.hypot(p.x-x,p.z-z)<10.5)) continue
    oak(k,x,z,yaw,scale)
    line.push({x,z})
    if (rng()<.75) add(rng()<.5 ? 'bough-0' : 'bough-1',x+(rng()-.5)*9,z+(rng()-.5)*9,rng()*tau,.8+.4*rng(),6.6+2.4*rng(),{tiltZ:(rng()-.5)*.22})
  }
  for (let s=4;s<open-6;s+=6.4) {
    const {x,z,dx,dz}=onPath(s)
    if (fromRing(x,z)<ring.r-3) continue
    add(s%2>1 ? 'bough-0' : 'bough-1',x+(rng()-.5)*5,z+(rng()-.5)*5,Math.atan2(-dz,dx)+Math.PI/2+(rng()-.5)*1.5,.8+.35*rng(),7.4+1.9*rng(),{tiltZ:(rng()-.5)*.16})
  }
  // Limbs that meet over the dancers.
  for (let i=0;i<13;i++) {
    const a=i*2.4, r=4+13*rng()
    add(i%2 ? 'bough-0' : 'bough-1',ring.x+Math.cos(a)*r,ring.z+Math.sin(a)*r,a+Math.PI/2+(rng()-.5),1.15+.4*rng(),10.4+3*rng(),{tiltZ:(rng()-.5)*.2})
  }

  // Dead and dying, and their fallen brothers, round the slab.
  for (const [k,x,z,s] of [[0,15.5,14,.95],[1,8.5,20,1.05],[0,18,25,1.2],[1,-1.5,27,.9]] as const) {
    if (gap(path,x,z).r<6) continue
    add(('dead-'+k) as Kind,x,z,rng()*tau,s,-.1)
    boles.push({x,z,r:1.15*s,k:-1,home:new Matrix4()})
  }
  for (const [x,z,yaw] of [[15,5.5,.5],[12,19,2.2],[21,17,1.2],[2.5,22,-.4]] as const) add('log-0',x,z,yaw,.8+.4*rng(),-.12)

  // A roof without a gap. It sinks towards the plain.
  for (let j=-46;j<=46;j++) for (let i=-46;i<=46;i++) {
    const x=(i+(rng()-.5)*.6)*9.4, z=(j+(rng()-.5)*.6)*9.4
    if (!wild(x,z)) continue
    const inner=smooth((400-Math.hypot(x,z))/90), high=fromRing(x,z)<ring.r+6 ? 5.5 : 0
    const mouth=smooth((gap(path,x,z).s-open+14)/16)*smooth((11-gap(path,x,z).r)/4)
    const way=gap(path,x,z), day=Math.max(smooth((Math.hypot(x,z)-318)/40),smooth((way.s-open+75)/40)*smooth((58-way.r)/20))
    if (mouth>.4 || day>.5 && rng()<.22) continue
    add(day>.5 ? 'crown-0' : 'crown-1',x,z,rng()*tau,1+.3*rng(),9.8+2.6*inner+2.6*rng()+high)
  }

  // Roots and rot along the way.
  for (let s=2;s<open+4;s+=3.1) for (const hand of [-1,1]) {
    const {x,z,dx,dz}=onPath(s), r=5.5+1.4*rng(), px=x-dz*hand*r, pz=z+dx*hand*r
    if (fromSlab(px,pz)<6.5 || fromRing(px,pz)<ring.r-1) continue
    add(rng()<.5 ? 'rootwork-0' : 'rootwork-1',px,pz,Math.atan2(-dz,dx)+(rng()-.5)*.16,.55+.35*rng(),-.04)
  }
  for (const {x,z,r} of boles) if (gap(path,x,z).r<75 || rng()<.25) {
    const a=rng()*tau
    if (gap(path,x+Math.cos(a)*r*2.4,z+Math.sin(a)*r*2.4).r<10 || fromRing(x,z)<ring.r+6) continue
    add(rng()<.5 ? 'rootwork-0' : 'rootwork-1',x+Math.cos(a)*r*2.4,z+Math.sin(a)*r*2.4,rng()*tau,.8+.5*rng(),-.02)
  }

  // Fungi: the brightest line runs beside the road, the thickest beds lie round the circle.
  const free=(x: number,z: number)=>fromSlab(x,z)>5.4 && Math.min(gap(path,x,z).r,99)>2.75
  function bed0(x: number,z: number,n: number,spread: number,size: number) {
    for (let i=0;i<n;i++) {
      const a=rng()*tau, d=spread*Math.sqrt(rng()), px=x+Math.cos(a)*d, pz=z+Math.sin(a)*d
      if (!free(px,pz)) continue
      add((['bonnet','bonnet','puffball','trumpet','coral'] as const)[Math.floor(rng()*5)],px,pz,rng()*tau,size*(.55+.8*rng()))
    }
  }
  for (let s=0;s<open+10;s+=.86) for (const hand of [-1,1]) {
    const {x,z,dx,dz}=onPath(s), r=3.05+1.3*rng()
    const px=x-dz*hand*r, pz=z+dx*hand*r, close=smooth(1-Math.min(fromRing(x,z),90)/90)
    if (!free(px,pz) || rng()<.12) continue
    add(rng()<.72 ? 'bonnet' : rng()<.5 ? 'puffball' : 'coral',px,pz,rng()*tau,(.34+.46*rng()**1.6+(rng()<.06 ? .5 : 0))*(1+.4*close))
  }
  for (let i=0;i<64;i++) {
    const a=i/64*tau, r=ring.r+(rng()-.35)*4.5
    bed0(ring.x+Math.cos(a)*r,ring.z+Math.sin(a)*r,3,1.6,.72+(i%9 ? 0 : .8))
  }
  for (const {x,z,r,k,home} of boles) {
    const near=gap(path,x,z).r, inward=1/(1+fromRing(x,z)/75)
    const other=gap(garden,x,z).r<16
    if (other) continue
    const n=Math.round((near<30 ? 5 : 2.2)*(.6+inward)*(.6+.8*rng()))
    for (let i=0;i<n;i++) { const a=rng()*tau; bed0(x+Math.cos(a)*r*1.9,z+Math.sin(a)*r*1.9,1,1,.5+.55*inward+(rng()<.09 ? 1 : 0)) }
    if (near<45 || rng()<.3) for (let i=0;i<1+Math.round(2*inward+rng());i++) {
      const a=rng()*tau, h=.8+2.9*rng(), hit=bark0(k,home,v(Math.cos(a),0,Math.sin(a)),h)
      if (hit) add('bracket',hit.x,hit.z,hit.yaw,(.6+.8*rng())*(.85+.5*inward),hit.y-bed(hit.x,hit.z))
    }
  }
  // The village of the Zoogs.
  const doors: Vector3[]=[]
  for (let i=0;i<13;i++) {
    const a=-1.2+i*.31, r=9+7*((i*7)%5)/4, x=council.x+Math.cos(a)*r, z=council.z+Math.sin(a)*r
    if (boles.some(b=>Math.hypot(b.x-x,b.z-z)<b.r+2) || hollowTree(x,z)<8) continue
    const yaw=Math.atan2(ring.x-x,ring.z-z)+(rng()-.5)*.6
    add('burrow',x,z,yaw,.9+.35*rng(),-.05)
    doors.push(v(x+Math.sin(yaw)*1.3,bed(x,z),z+Math.cos(yaw)*1.3))
    bed0(x,z,3,2.6,.7)
  }

  // Ferns, moss and litter, thickest where one walks.
  for (let j=-300;j<=300;j++) for (let i=-300;i<=300;i++) {
    const x=(i+rng())*1.45, z=(j+rng())*1.45
    const g=gap(path,x,z).r
    if (rng()>(g<26 ? .8 : g<60 ? .34 : .1) || Math.hypot(x,z)>410) continue
    if (g<2.5+rng()*.8 || fromSlab(x,z)<5.2 || fromRing(x,z)<ring.r-2 && rng()<.8 || at(x,z).ground!=='forest') continue
    add(rng()<.36 ? 'fern' : 'moss',x,z,rng()*tau,.6+.85*rng())
  }

  // Lamps for everything that stands still.
  const lamps: Lamp[]=[]
  for (const p of plants) {
    const b=brightness[p.kind]
    if (b) lamps.push({at:v(p.x,p.y+.35*p.scale,p.z),ink:phosphor,power:b*p.scale*(.35+p.scale)*(gap(path,p.x,p.z).r<4.6 ? 1.7 : 1),reach:10})
  }
  const close=(x: number,y: number,z: number,r: number)=>lamps.filter(l=>Math.hypot(l.at.x-x,l.at.z-z)<r+10 && Math.abs(l.at.y-y)<r+10)
  const still=(name: string,w: Wood,position: readonly [number,number,number],extra: Lamp[]=[])=> {
    ctx.mesh({name,position,geometry:w.shade(extra).geometry(v(...position)),ink:0,tone:1})
  }

  const stones=new Wood(), hull=new Wood(), count=12
  for (let i=0;i<count;i++) {
    const a=(i+.5)/count*tau+(rng()-.5)*.16, x=ring.x+Math.cos(a)*ring.r, z=ring.z+Math.sin(a)*ring.r
    if (gap(path,x,z).r<4.4) continue
    // The one that meets whoever comes from the gate goes up through the roof and out of sight.
    const giant=[7,10,2].indexOf(i), h=giant===0 ? 17 : giant>0 ? 9.5 : 2.2+3.4*rng(), wide=giant===0 ? 2.3 : giant>0 ? 1.75 : 1.05+.45*rng()
    megalith(stones,v(x,bed(x,z)-.5,z),h,wide,-a+(rng()-.5)*.3,(rng()-.5)*.13,'stone/'+i)
    megalith(hull,v(x,bed(x,z)-.5,z),h,wide,-a,0,'')
  }
  still('elder-stones',stones,[0,0,0],close(ring.x,0,ring.z,ring.r+3))
  ctx.collider('stones',hull.geometry())

  const y=bed(slab.x,slab.z)
  still('iron-ring-slab',slabStone(slab.x,y,slab.z,slab.yaw),[slab.x,y,slab.z],close(slab.x,y,slab.z,7))
  still('iron-ring',ironRing(slab.x,y,slab.z,slab.yaw),[slab.x,y,slab.z],close(slab.x,y,slab.z,7))
  ctx.collider('slab',slabStone(slab.x,y,slab.z,slab.yaw,true).geometry())

  const pale: Lamp={at:v(moon.x,bed(moon.x,moon.z)+5.6,moon.z),ink:[.62,.85,.9],power:26,reach:26,size:6}
  const tree=new Wood()
  tree.graft(moonTree(0),new Matrix4().makeTranslation(moon.x,bed(moon.x,moon.z),moon.z))
  still('moon-tree',tree,[moon.x,0,moon.z],[...close(moon.x,0,moon.z,5),pale])
  const hy=bed(council.x,council.z), house=new Wood(), turn=Math.atan2(ring.x-council.x,ring.z-council.z)
  const upright=new Matrix4().makeRotationY(turn).setPosition(council.x,hy,council.z)
  house.graft(dwelling(0),upright)
  const hearth: Lamp={at:v(council.x,hy+.6,council.z),ink:[1,.36,.07],power:7,reach:9,size:1.4}
  const fire=new Wood()
  for (let i=0;i<9;i++) fire.limb([v(Math.cos(i*.7)*.75,.04,Math.sin(i*.7)*.75),v(Math.cos(i*.7+.4)*.3,.2,Math.sin(i*.7+.4)*.3),v(0,.42,0)],{radius:()=>.07,sides:6,rings:4,tone:.8})
  for (let i=0;i<fire.uv.length;i+=2) fire.uv[i]=-.7
  house.graft(fire,upright)
  still('council-tree',house,[council.x,hy,council.z],[...close(council.x,hy,council.z,9),hearth])

  // The hollow oak that hides the last flight.
  const old=new Wood(), hollowed=hollowOak(seam-17,stair.length+3,true), home=new Matrix4().makeTranslation(offset.x-east,offset.y-level,offset.z-south)
  const inside=new Wood(), stairs=new Wood()
  inside.graft(hollowed.inner,home); inside.graft(hollowed.glow,home)
  stairs.graft(steps(stair,seam-17,stair.length+.6,random('last flight'),true),home)
  const within=hollowed.lamps.map(l=>({...l,at:l.at.clone().applyMatrix4(home)}))
  old.graft(hollowed.shell,home)
  const foot=bed(trunk.x,trunk.z)
  old.limb([v(trunk.x+3,foot-4,trunk.z-4),v(trunk.x+1,foot+6,trunk.z-2),v(trunk.x-.6,foot+15,trunk.z),v(trunk.x+1.2,foot+25,trunk.z-2.5),v(trunk.x+3,foot+33,trunk.z-1)],
    {sides:110,rings:70,strands:23,depth:.16,twist:.045,knots:.03,tone:.8,radius:t=>9.2*(t<.3 ? 1+.7*(1-t/.3)**1.6 : 1-.2*(t-.3))})
  for (let i=0;i<12;i++) {
    const a=i/12*tau, s=rng()
    old.limb([v(trunk.x+Math.cos(a)*7,foot+7+3*s,trunk.z+Math.sin(a)*7),v(trunk.x+Math.cos(a+.1)*12,foot+3+2*s,trunk.z+Math.sin(a+.1)*12),
      ...[18,24,30].map((r,k)=> { const q=a+.2*Math.sin(i+k), x=trunk.x+Math.cos(q)*r, z=trunk.z+Math.sin(q)*r; return v(x,bed(x,z)+[.7,.35,-.6][k],z) })],
      {radius:t=>1.7*(1-t)**.8+.12,sides:16,rings:44,strands:6,depth:.2,twist:.2,knots:.08,phase:i,tone:.75})
  }
  // Props that carry the fallen bole down the slope.
  for (let s=seam+9;s<stair.length-14;s+=8) for (const hand of [-1,1]) {
    const {p,right}=stair.along(s); p.applyMatrix4(home)
    const x=p.x+right.x*hand*7.5, z=p.z+right.z*hand*7.5
    old.limb([v(p.x+right.x*hand*3,p.y-1.6,p.z+right.z*hand*3),v(p.x+right.x*hand*5.6,(p.y+bed(x,z))/2,p.z+right.z*hand*5.6),v(x,bed(x,z)-.6,z)],
      {radius:t=>.85+.5*Math.abs(t-.5),sides:15,rings:20,strands:6,depth:.22,twist:.3,phase:s,tone:.75,knots:.06})
  }
  still('hollow-oak',old,[0,0,0],lamps.filter(l=>hollowTree(l.at.x,l.at.z)<22).concat(within))
  still('hollow-inside',inside,[0,0,0],within)
  still('last-steps',stairs,[0,0,0],within)
  ctx.collider('last-stair',treadway(stair,seam-14,stair.length+1.5,3.2).applyMatrix4(home))

  for (const kind of kinds) {
    for (let l=0;l<4;l++) {
      const name=kind+'/'+l
      ctx.mesh({name,position:[0,0,0],geometry:shape[kind](l).geometry(),ink:0,tone:1},{repeated:true,authored:true})
      ctx.place(name,[new Matrix4()])
    }
  }
  for (let l=0;l<3;l++) {
    ctx.mesh({name:'zoog/'+l,position:[0,0,0],geometry:zoog(l).geometry(),ink:0,tone:1},{repeated:true,authored:true})
    ctx.place('zoog/'+l,[new Matrix4()])
  }

  // Trunks as the body meets them.
  const bark=new Wood()
  for (const {x,z,r} of boles) {
    const y=bed(x,z)
    bark.limb([v(x,y-1,z),v(x,y+1.2,z),v(x,y+4.5,z)],{radius:t=>r*(1.3-.5*t),sides:7,rings:2,tone:1})
  }
  bark.limb([v(trunk.x,foot-3,trunk.z),v(trunk.x,foot+4,trunk.z)],{radius:()=>12,sides:14,rings:1,tone:1})
  ctx.collider('boles',bark.geometry())
  // The council house can be entered through its door.
  const walls=new Wood(), {radius:R,door,wall}=hollow, half=door/R
  for (const r of [R*1.12,R-wall]) walls.sheet(26,1,(u,t)=> {
    const a=Math.PI/2+half+u*(tau-2*half)
    return v(Math.cos(a)*r,-1+t*7,Math.sin(a)*r).applyMatrix4(upright)
  },()=>({tone:1}),undefined,r>R)
  ctx.collider('council',walls.geometry())
  const bower=new Wood(), my=bed(moon.x,moon.z)
  bower.limb([v(moon.x,my-1,moon.z),v(moon.x,my+4,moon.z)],{radius:()=>.75,sides:8,rings:1,tone:1})
  ctx.collider('moon-tree',bower.geometry())

  // Watchers sit where a wanderer passes and keep away from the slab.
  const watchers: Watcher[]=[]
  for (let i=0;watchers.length<150 && i<4000;i++) {
    const {x,z,dx,dz}=onPath(rng()*(open-30)), hand=rng()<.5 ? -1 : 1, d=6.5+15*rng()**1.5
    const px=x-dz*hand*d+dx*(rng()-.5)*6, pz=z+dx*hand*d+dz*(rng()-.5)*6
    if (gap(path,px,pz).r<5.5 || fromSlab(px,pz)<27 || fromRing(px,pz)<ring.r-1 || !wild(px,pz) && fromRing(px,pz)>40) continue
    if (boles.some(b=>Math.hypot(b.x-px,b.z-pz)<b.r*1.35) || watchers.some(w=>Math.hypot(w.at[0]-px,w.at[2]-pz)<2.4)) continue
    const g=gap(path,px,pz), yaw=Math.atan2(x-px,z-pz)
    const den=doors.toSorted((a,b)=>Math.hypot(a.x-px,a.z-pz)-Math.hypot(b.x-px,b.z-pz))[0]
    const burrowed=den && Math.hypot(den.x-px,den.z-pz)<17
    const hx=burrowed ? den.x : px-Math.sin(yaw)*9, hz=burrowed ? den.z : pz-Math.cos(yaw)*9
    watchers.push({at:[px,bed(px,pz),pz],yaw,high:g.r>9 && rng()<.24,hole:[hx,bed(hx,hz),hz]})
  }

  function store(name: string,bytes: Uint8Array) {
    const width=500, rows=Math.ceil(bytes.length/4/width), image=new Uint8Array(rows*width*4)
    image.set(bytes)
    ctx.texture(name,width,rows,image)
  }
  const list=new DataView(new ArrayBuffer(4+plants.length*record))
  list.setUint32(0,plants.length,true)
  const angle=(a: number)=>((a%tau+tau)%tau)/tau*256&255
  plants.forEach((p,i)=> {
    const o=4+i*record
    list.setInt16(o,Math.round(p.x*64),true); list.setInt16(o+2,Math.round(p.y*64),true); list.setInt16(o+4,Math.round(p.z*64),true)
    list.setInt16(o+6,Math.round(p.lift*64),true)
    list.setUint8(o+8,kinds.indexOf(p.kind)); list.setUint8(o+9,angle(p.yaw)); list.setUint8(o+10,Math.min(255,Math.round(p.scale*64)))
    list.setInt8(o+11,Math.round((p.tiltX ?? 0)*127)); list.setInt8(o+12,Math.round((p.tiltZ ?? 0)*127)); list.setUint8(o+13,rng()*256)
  })
  for (let k=0;k*999_996<list.byteLength;k++) store('grove-'+k,new Uint8Array(list.buffer,k*999_996,Math.min(999_996,list.byteLength-k*999_996)))
  const folk=new DataView(new ArrayBuffer(4+watchers.length*16))
  folk.setUint32(0,watchers.length,true)
  watchers.forEach((w,i)=>[...w.at,w.yaw,Number(w.high),...w.hole].forEach((x,k)=>folk.setInt16(4+i*16+2*k,Math.round(x*64),true)))
  store('watchers',new Uint8Array(folk.buffer))

  // The light on the forest floor. RG point at it, B its strength, A the trodden way.
  const field=new Float32Array(side*side*3), cell=span/side
  for (const {at:p,power} of [...lamps,...within.filter(l=>Math.hypot(l.at.x-65,l.at.z+92)<16),{...pale,power:9},{...hearth,at:v(council.x,0,council.z),power:2}]) {
    const reach=13, i0=Math.floor((p.x-reach)/cell+side/2), j0=Math.floor((p.z-reach)/cell+side/2), n=Math.ceil(2*reach/cell)
    for (let j=Math.max(0,j0);j<=Math.min(side-1,j0+n);j++) for (let i=Math.max(0,i0);i<=Math.min(side-1,i0+n);i++) {
      const dx=p.x-(i+.5-side/2)*cell, dz=p.z-(j+.5-side/2)*cell, r=dx*dx+dz*dz
      if (r>reach*reach) continue
      const e=power*(1-Math.sqrt(r)/reach)**2/(r+.9), k=3*(j*side+i), l=Math.sqrt(r+.6)
      field[k]+=e*dx/l; field[k+1]+=e*dz/l; field[k+2]+=e
    }
  }
  const map=new Uint8Array(side*side*4)
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {
    const k=j*side+i, e=field[3*k+2], x=(i+.5-side/2)*cell, z=(j+.5-side/2)*cell
    map[4*k]=128+127*(e ? field[3*k]/e : 0); map[4*k+1]=128+127*(e ? field[3*k+1]/e : 0)
    map[4*k+2]=255*(1-Math.exp(-e*.55)); map[4*k+3]=255*smooth((4.6-gap(path,x,z).r)/3)
  }
  ctx.texture('glow',side,side,map)

  // From the plain: a low dark bank of leaves.
  const bank=new Wood()
  bank.sheet(26,7,(u,t)=> {
    const a=u*tau, r=370*(1-t)*(1+.09*Math.sin(a*5)+.05*Math.sin(a*11)), x=Math.cos(a)*r, z=Math.sin(a)*r
    return v(x,Math.min(60,bed(x,z))+(t ? 13+2*Math.sin(x*.07)+2*Math.sin(z*.09) : -2),z)
  },(_u,_t,_p,n)=>({tone:.4+.4*Math.max(0,n.y),ink:1}),[2300,370],true)
  const roof=bank.geometry()
  roof.computeVertexNormals()
  roof.deleteAttribute('strokeUv') // the compiler projects facets this large
  ctx.silhouette({name:'canopy',position:[0,0,0],geometry:roof,ink:1,tone:.6})
  console.log('wood',plants.length,'plants',Object.entries(Object.groupBy(plants,p=>p.kind)).map(([k,l])=>k+':'+l!.length).join(' '),watchers.length,'watchers')
}
