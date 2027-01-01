import { hillside } from './aran.ts'
import { CylinderGeometry, Matrix4, PlaneGeometry, SphereGeometry } from 'three'
import { garden } from '../../flora/index.ts'
import { kit, statuesFile } from './kit/index.ts'
import { offset } from './plan.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { flowers } from './gardens.ts'
import { lighters } from './boats.ts'
import { houses } from './houses.ts'
import { dress } from './dressing.ts'
import { fishStalls, marketStalls } from './life.ts'
import { box, join, masonry, paint, pose, type City } from './stone.ts'
import { temple } from './temple.ts'

export const inputs=['src/regions/celephais/**/*.ts','src/regions/celephais/kit/*.ts','src/flora/*.ts',
  'build/models/temple.glb',statuesFile,'build/world-patches.json']
const half=Math.PI/2
const goods=['stall-cloth','stall-fruit','stall-brass','stall-spice'] as const
const figures=['statue-trumpeter','statue-helmsman','statue-woman-with-lamp'] as const

function street(c:City) {
  const { part,stone,show,horizon,stairs }=c
  part('bronze-gate',0,23,-168,Math.PI)
  part('street-arch',0,23,-83)
  for(const s of [-1,1]) {
    part('statue-trumpeter',s*10,45.37,-164)
    part('statue-lion',s*8,23,-156)
    for(let i=0;i<3;i++) {
      const x=s*(31+i*24)
      if (s<0) part('wall-24',x,23,-168)
      if (s<0) part(figures[i],x,35.46,-168.53,Math.PI)
      part('wall-24',s*(31+i*24),23,-46)
      part(figures[i],x,35.46,-45.47)
    }
    stairs(s*94,-72,23,35.46,6,24,Math.PI)
    c.slab(s*94-3,-48,s*94+3,-43.5,35.46,23)
    part('wall-tower',s*102.5,23,-46)

    for(const z of [-145,-127,-109,-91]) {
      part('planter',s*5,23,z)
      part('lamp',s*6.3,23,z+6)
    }
  }
  for(let i=0;i<11;i++) {
    const z=-150+i*6
    part('colonnade-6',10,23,z,-half)
    if (!(i%3)) part('urn',6.3,23,z+2)
  }
  for(let i=0;i<6;i++) {
    const z=-149+i*10.7
    part(i%2?'house-2':'house-1',-11.5,23,z,half)
    if(i%2) part('awning-6',-8.26,26.21,z,half)
    if(i%2) part('vine',-9.36,26.8,z-3.68,half)
  }
  const rng=random('onyx')
  const stones=[]
  for(let x=-6;x<6;x++) for(let z=-168;z<-77;z++) {
    const g=new PlaneGeometry(1,1,3,3).rotateX(-half).translate(x+.5,.022,z+.5)
    // Veined like night sky, with a pale gold thread here and there.
    paint(g,rng()<.2?0x2b3f6e:0x1b2a50)
    const {position:p,color}=g.attributes
    for(let j=0;j<p.count;j++) {
      const vein=Math.abs(Math.sin(p.getX(j)*.9+p.getZ(j)*.37+1.3*Math.sin(p.getZ(j)*.8)))<.13?1:0
      const deep=.7+.5*rng()
      color.setXYZ(j,color.getX(j)*deep+vein*.42,color.getY(j)*deep+vein*.31,color.getZ(j)*deep+vein*.16)
    }
    stones.push(g)
  }
  show('onyx',join(stones),[0,23,0])
  for (const x of [-6,6]) stone.push(paint(box(x,23.01,-122,.16,.03,92),'gold'))
  for(const [i,{x,y,z,yaw}] of marketStalls.entries()) part(goods[i%4],x,y,z,yaw)
  for(const s of [-1,1]) part('statue-trumpeter',s*6.84,37.435,-83)
  for (const x of [-24,25]) part('fountain',x,23,-59)
  show('leaf',paint(new SphereGeometry(1,8,4).scale(.19,.026,.078),'leaf'),[27,23.71,-57.9])
  for (const x of [-37,-12,12,37]) {
    part('banner',x,23,-49)
    part('bench',x,23,-65)
  }
  stairs(60,-74,23,44,18,42)
  for(const s of [-1,1]) {
    part('statue-woman-with-lamp',60+11*s,23,-76)
    for(let i=0;i<4;i++) {
      const x=60+s*10.2,z=-79-10*i
      stone.push(paint(box(x,23,z,2.35,5+5*i,10),'marble'))
      part('urn',x,28+5*i,z)
    }
    part('minaret-52',60+s*21,44,-121)
    part('banner',60+s*14,44,-119)
  }
  part('minaret-64',21,23,-114)
  part('minaret-40',-44,23,-84)
  part('minaret-52',-19,23,-154)
  horizon.push(paint(box(0,23,-168,34,26,17),'bronze'))
  for(const [x,y,z] of [[39,96,-121],[81,96,-121],[21,87,-114],[-44,63,-84],[-19,75,-154]])
    horizon.push(paint(box(x,23,z,4,y-23,4),'marble'))
  c.slab(-10,-12,10,0,5,-8)
  show('harbour-steps',paint(box(0,-1,-6,19,1.025,12),'marble-shade'),[0,5,0])
  stairs(0,-10,5,23,18,33)
}

function bridge(c:City,trees:Matrix4[]) {
  const {part,horizon}=c
  c.stone.push(paint(new PlaneGeometry(140,14).rotateX(-half).translate(-280,23.05,-86),0x35496f))
  part('bridge-arch-60',-280,-6.8,-86)
  horizon.push(paint(box(-280,20,-86,140,3,16),'marble'))
  for(const s of [-1,1]) {
    part('bridge-arch-40',-280+s*50,.2,-86)
    for (const u of [30,70]) {
      const x=-280+s*u
      part('bridge-pier',x,-.375,-86)
      for(const z of [-77.63,-94.37]) part(s<0?'statue-helmsman':'statue-trumpeter',x,23.54,z,z<-86?Math.PI:0)
      horizon.push(paint(box(x,0,-86,13,23,21),'marble'))
    }
  }
  for(let x=-340;x<-213;x+=12) part('banner',x,23,-79.7)
  c.stairs(-110,-10,5,23,8,33)
  c.part('minaret-64',-163,23,-143)
  c.part('minaret-40',-114,23,-90)
  for(let x=-197;x<-120;x+=24) {
    part('wall-24',x,23,-46)
    part('statue-helmsman',x,35.46,-45.47)
  }
  const rng=random('orchards')
  for(let i=0;i<10;i++) for(let j=0;j<8;j++) {
    const x=-440+i*8.6,z=-148+j*10.6
    if(Math.abs(z+86)>6) trees.push(pose(x+rng()*1.8,23,z+rng()*2.3,rng()*6))
  }
}

function gardens(c:City,trees:Matrix4[]) {
  c.stairs(0,-192,23,44,16,42)
  c.stairs(139,-192,23,44,17,42)
  c.stairs(-59,-249,44,65,19,42)
  c.stairs(8,-249,44,65,12,42)
  for(const [x,z] of [[-114,-320],[137,-368]]) c.part('minaret-64',x,65,z)
  c.part('minaret-52',-15,44,-258)
  c.part('rose-crystal-palace',-65,65,-340)
  c.horizon.push(paint(box(-65,65,-340,78,36,66),'rose-crystal'))
  for (const x of [-107,-23]) {
    c.part('minaret-40',x,65,-307)
    for(let i=0;i<8;i++) trees.push(pose(x,65,-316-i*7))
  }
  for(const x of [-77,-40,-9,21]) {
    for(let i=0;i<6;i++) trees.push(pose(x,44,-252-i*7))
    c.part('planter',x,65,-294)
  }
  for(const x of [-88,32,124]) c.part('fountain',x,44,-243)
}

function quays(c:City) {
  const {part,horizon,slab,stairs}=c
  // The wharves' own decks are plain. Lay the quay's pattern over them.
  function pave(l:number,b:number,r:number,f:number) {
    c.stone.push(paint(new PlaneGeometry(r-l,f-b).rotateX(-half).translate((l+r)/2,5.014,(b+f)/2),0xe9d8bf))
  }
  pave(-9.5,-12,9.5,-.4)
  for(const s of [-1,1]) {
    pave(s*60-50,-12,s*60+50,-.4)
    for(const x of [54,102]) pave(s*x-5.4,-.4,s*x+5.4,39.6)
    slab(s>0?110:-111,-12,s>0?111:-110,0,5,-4)
    for(let i=0;i<5;i++) part('wharf-20',s*(20+i*20),.42,-6)
    for(const x of [54,102]) for(const z of [10,30]) part('wharf-20',s*x,.42,z,-half)
    slab(s*60-50,-12,s*60+50,0,.43,-4)
    for(const x of [54,102]) slab(s*x-6,0,s*x+6,40,.43,-4)
    part('warehouse',s*85,5,-33)
    part('crates',s*85,5,-22)
    for(const x of [26,44]) part('house-4',s*x,5,-33)
    for(const z of [5,32,55]) part('crane',s*114,5,z,-s*half)
    for(let i=0;i<6;i++) part('lamp',s*(15+i*16),5,-1)
    for(let i=0;i<4;i++) {
      part('lamp',s*103,5,5+i*10)
      part('lamp',s*50,5,5+i*10)
    }
    part('crates',s*55,5,37)
    part('jars',s*57,5,36)
    part('banner',s*52,5,38)
    part('banner',s*56,7,124)
    for(let i=0;i<3;i++) part('mole-20',s*115,.42,76+i*20,half)
    slab(s*115-4.5,66,s*115+4.5,126,.43,-5)
    slab(s*81-30,117,s*81+30,126,.43,-5)
    stairs(s*115,62,5,7,7,4,Math.PI)
    horizon.push(paint(box(s*115,0,96,9,7,60),'marble'))
    for(let i=0;i<3;i++) part('mole-20',s*(101-20*i),.42,121.5)
    for(const x of [75,93,108]) part('lamp',s*x,7,121)
  }
  // Roof gardens of the two taverns face the fleet.
  for(const s of [-1,1]) {
    for(const x of [26,44]) {
      part('planter',s*x+5,15.14,-33)
      if(x===26) for(const u of [-3,3]) part('balustrade-6',s*x+u,15.14,-31)
    }
    const roof=5+kit['house-4'].sockets!.roof[1]
    stairs(s*53,-12,5,roof,4,19)
    slab(s*53-2,-35,s*53+2,-31,roof,5)
  }
  for (const {x,y,z,yaw} of fishStalls) part('stall-fish',x,y,z,yaw)
  slab(99,126,124,156,7,-10)
  part('lighthouse',111,7,143)
  horizon.push(paint(new CylinderGeometry(4,10,72,10).translate(111,43,143),'marble'))
}

function east(c:City, trees:Matrix4[]) {
  c.part('minaret-64',162.6,35,-155)
  c.stairs(184,-76,23,35,14,25)
  c.stairs(110,-10,5,23,8,33)
  for(let i=0;i<4;i++) {
    const x=123+24*i
    c.part('wall-24',x+4,23,-46)
    c.part('statue-trumpeter',x+4,35.46,-45.47)
    trees.push(pose(x,23,-50))
  }
}
export const bake:Bake=async ctx=>{
  const c=masonry(ctx)
  const trees=houses(c)
  switch(c.id) {
    case 'celephais': hillside(ctx,c); street(c); await temple(c); break
    case 'celephais-orchards': bridge(c,trees); break
    case 'celephais-gardens': gardens(c,trees); break
    case 'celephais-quays': quays(c); lighters(c); break
    case 'celephais-east': east(c,trees); break
  }
  const plants=garden(ctx)
  const [ox,,oz]=offset(c.id)
  const rng=random('boughs')
  const orchard=c.id==='celephais-orchards'
  for(const tree of trees) {
    const [x,y,z]=tree.elements.slice(12,15)
    plants.add(orchard?'orange':'cypress',x-ox,y,z-oz,rng()*6,.69+rng()*.38)
  }
  flowers(c,plants)
  dress(c)
  plants.bake()
  c.finish()
}
