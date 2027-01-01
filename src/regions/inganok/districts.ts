import { Vector3 } from 'three'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { type Bed, boulders, slabs, pick, seat, drop, scatter } from '../_kit-rock/rocks.ts'
import { type Body, Onyx, emit, copies, wall, trim, rough, gold, pose, sides, range } from '../_kit-onyx/carving.ts'
import { Quarters } from '../_kit-onyx/quarters.ts'
import { flight, grade } from '../_kit-onyx/road.ts'
import { arcade, portal } from '../_kit-onyx/arches.ts'
import { dome, needle } from '../_kit-onyx/roofs.ts'
import { docks } from './quay.ts'
import { hill, shrine, crown, quay, temple } from './plan.ts'

const half=Math.PI/2
const ramps=[-25.7,-112.94,28.2]
// Terraces cut into the crags, each with a house on it.
const raised=[[-47,-56,21,20,23.4],[-83,-55,23,21,20.88],[-101,-59,18,15,25.56],[39.2,-63.4,16.3,15.7,22.32]]
export function districts(ctx:BakeContext,b:Body,far:Onyx) {
  const m=new Onyx(),q=new Quarters(b),rng=random('Inganok quarters'),rocks:Bed={}
  // Middle and half extent of whatever stands, so that the mountain breaks out between the houses.
  const built:number[][]=[[0,-60,24,32],[-2,-7,42,27],[0,temple,32,32],...ramps.map(x=>[x,-51,2.6,17]),
    ...raised.flatMap(([x,z,w,d,y])=>[[x,z,w/2,d/2],[x,z-d/2-(y-shrine)*1.04,2.7,(y-shrine)*1.04]])]
  const row=(x:number,z:number,a:number,y=hill(z),k=1)=>{
    const id=Math.floor(rng()*10)
    built.push([x,z,7.4*k,7.4*k])
    q.add(x,y,z,a,id,k*(.875+.172*rng()),.94+.267*rng())
    if(rng()>.68&&far.vertices<2100) {
      const h=10+id*1.49
      far.box(wall,x,y-7,z,k*13,h+7,k*12)
      far.turn(trim,x,z,[[y+h,k*5.2],[y+h+5,k*4.6],[y+h+10+id,0]],5)
    }
  }
  for(const s of sides) {
    const x=s*90
    grade(m,b,x,126,quay,70,52,crown-quay)
    grade(m,b,x,74,crown,70,10,0)
    grade(m,b,x,64,crown,70,28,-crown)
    grade(m,b,x,36,0,70,76,0)
    grade(m,b,x,-40,0,70,32,shrine,0,rough)
    grade(m,b,x,-72,shrine,70,78,0)
    for(const [i,z] of [115,97,78,57,39].entries()) {
      for(const u of [37,59,82,109]) {
        if(z===39&&u===37 || s>0&&u>63&&z<52) continue
        row(s*u,z,(i+(s+1)/2)%2?s*half:-s*half,hill(z),.97)
      }
    }
    for(const z of [21,0,-19]) {
      row(s*45,z,-s*half)
      if(s<0) for(const x of [65,87,111]) row(s*x,z,rng()>.5?0:Math.PI)
    }
    for(const z of [-83,-105,-128]) {
      for(const x of [41,63,85,108]) {
        if(s>0&&Math.abs(x+.95443*z)<14) continue
        if(z===-83 && x!==63) continue
        if(s>0&&z===-105&&x>=63) continue
        row(s*x,z,aSide(s,x),shrine)
      }
    }
  }

  grade(m,b,0,-150,shrine,250,31,0)
  for(const [j,z] of [-147,-168].entries()) for(let i=0;i<13;i++)
    row(-116+i*19.4,z,j?0:Math.PI,shrine,.917)

  // The crags break through the terraces, with a broad viaduct crossing their toes.
  for(const [x,z,k] of [[-45,-57,16],[-77,-49,14],[-101,-56,13],[21,-56,4.2],[58,-42,5.2],
    [-33,-103,5],[-29,-124,7],[40,-120,9],[-76,-124,7]]) {
    for(let j=0;j<8;j++) {
      const name=pick(j<5?boulders:slabs,rng),w=k*(.29+rng()*.48)
      let u=0,v=0,far=0
      do { far+=.08; u=x+(1+far)*k*(rng()-.5); v=z+(1+far)*k*(rng()-.5) }
      while(far<1.8&&built.some(([a,b,p,q])=>Math.abs(u-a)<p+1.05*w&&Math.abs(v-b)<q+1.05*w))
      if(far>=1.8) continue
      const mat=seat(name,u,hill(v)-2,v,w,rng)
      mat.scale(new Vector3(1,1.74,.85))
      drop(rocks,name,mat)
    }
  }
  scatter(ctx,rocks,{prefix:'rock-',cellSize:115,tint:.56})
  const arches=[...range(10,i=>pose(-27.9-i*9.2,0,-32)),...range(5,i=>pose(30.5+i*9.2,0,-32))]
  copies(ctx,'viaduct',arches,p=>{
    arcade(p,9.2,6.24,4.27,5.017)
    p.box(gold,0,11.302,0,9.174,.108,5.143)
    p.pillar(3.988,0,2.551,.444,6.212)
  },54)
  for(const [i,mat] of arches.entries()) {
    if(i<10||i===14) b.box(3.993,0,0,1.239,9.634,5.212,mat)
    if(!i||i>=10) b.box(-3.993,0,0,1.239,9.634,5.212,mat)
  }
  const top=11.638
  m.slab(trim,-69.3,top-.224,-32,92,.224,5.622)
  b.box(-69.3,top-.499,-32,92,.499,5.622)
  m.slab(trim,47.24,top-.224,-32,43.92,.224,5.622)
  b.box(47.24,top-.499,-32,43.92,.499,5.622)
  copies(ctx,'causeway',ramps.flatMap(x=>range(4,j=>pose(x,0,-38.8-j*8.05,Math.PI/2))),p=>{
    arcade(p,8.05,6.481,3.03,4.61)
  },64)
  for(const x of ramps) {
    for(let j=0;j<4;j++) b.box(x,0,-35.4-j*8.05,4.6,10.12,1.244)
    const high=hill(-67)
    grade(m,b,x,-67,high,4.82,32.21,top-high,Math.PI)
  }
  flight(m,b,65.73,-3.45,0,4.91,25.74,top)
  for(let i=0;i<13;i++) {
    const h=(i+.46)*top/13
    m.slab(rough,65.73,-.26,-4.44-i*1.98,4.86,h,2.017)
    b.box(65.73,-.26,-4.44-i*1.98,4.86,h,2.017)
  }
  for(const [x,z,w,d,y] of raised) {
    m.slab(rough,x,-1,z,w,y+1,d,.31)
    m.slab(trim,x,y-.266,z,w+.39,.279,d+.46)
    b.box(x,-1,z,w,y+1,d)
    row(x,z,0,y,x>0?.897:1.06)
    for(let j=-1;j<=1;j++) m.at(pose(x+j*5.651,0,z+d/2+.14),()=>{
      m.lancet(wall,0,.07,0,2.277,y-5.8,4)
      m.reveal(2.277,y-5.721,3.963,6,[[0,0],[.184,.212,gold],[.486,.353,trim],[.56,-.272,wall]])
      m.tree(0,1.141,.05,1.535,y-4,false)
      m.pillar(2.812,0,.09,.323,y-4)
      m.point(2.812,y-.18,0,.973)
    })
    const h=y-shrine
    flight(m,b,x,z-d/2-h*2.08,shrine,4.8,h*2.08,h,Math.PI)
    for(let i=0;i<8;i++) {
      const u=z-d/2-h*2.08*(1-(i+.5)/8)
      m.slab(rough,x,shrine-3.58,u,4.755,3.289+(i+.5)*h/8,h*.264)
      b.box(x,shrine-3.58,u,4.755,3.289+(i+.5)*h/8,h*.264)
    }
  }
  const flanks=[]
  for(const s of sides) for(let i=0;i<4;i++) {
    const x=s*(20.57+.71*(i%2)),z=-44.31-i*7.64,y=hill(z)+4.39+i*1.29
    m.slab(rough,x,-.6,z,5.578,y+.6,7.076,.39)
    m.slab(trim,x,y-.24,z,6.036,.358,7.484,.11)
    b.box(x,-.6,z,5.63,y+.66,7.18)
    flanks.push(pose(x,y,z,0,1,.91+.192*i,1))
  }
  copies(ctx,'stair-pavilions',flanks,p=>{
    p.turn(wall,0,0,[[-.06,2.628],[.451,2.757],[.649,2.468],[4.829,2.418],[5.213,2.698]],14)
    p.ring(gold,0,4.661,0,2.56,.181,14)
    for(let j=0;j<10;j++) p.at(pose(0,0,0,j*Math.PI/5),()=>{
      p.lancet(trim,0,1.159,2.463,.511,2.048,.944,3)
      p.lancet(wall,0,1.229,2.512,.41,1.917,.805,3)
      p.panel(gold,0,1.269,2.526,.126,2.29)
    })
    dome(p,2.813,6.36,1,true)
    for(const s of sides) p.at(pose(2.136*s,0,-2.211),()=>needle(p,.876,13.338+1.62*s))
  },33)
  const exit=pose(100.22,shrine,-105,-.7621,2.24)
  const gate=new Onyx(1)
  for(const s of sides) {
    gate.at(exit.clone().multiply(pose(0,0,.14*s,s>0?0:Math.PI)),()=>portal(gate,true))
    b.box(2.43*s,0,0,1.33,6.12,2.4,exit)
  }
  emit(ctx,'caravan-gate',gate)
  emit(ctx,'outer-terraces',m)
  docks(ctx,b,q)
  q.bake(ctx)
}
function aSide(s:number,x:number) {return x===41?-s*half:Math.PI}
