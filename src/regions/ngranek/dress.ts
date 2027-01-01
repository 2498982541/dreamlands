import { BufferGeometry, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../core/random.ts'
import type { BakeContext } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { step } from '../../core/mesh.ts'
import { shrink } from './shrink.ts'
import { boulders, drop, pebbles, pick, scatter, seat, slabs, stones, type Bed as Talus } from '../_kit-rock/rocks.ts'
import { garden } from '../../flora/index.ts'
import { bare, carved, grain, lava, length, magma, perch, trail, way } from './plan.ts'

type Bed = (x: number,z: number) => number
const zero: Vec3=[0,0,0], tau=2*Math.PI
export const pose=(x: number,y: number,z: number,yaw=0,sx=1,sy=sx,sz=sx,lean=0) =>
  new Matrix4().makeRotationY(yaw).multiply(new Matrix4().makeRotationX(lean)).scale(new Vector3(sx,sy,sz)).setPosition(x,y,z)

const lavaStone: Vec3=[.21,.145,.125], brick: Vec3=[.21,.095,.055], cloth: Vec3=[.23,.15,.085]
// Broken stone keeps its facets. Each takes its own share of the pigment.
export function broken(g: BufferGeometry,pigment: Vec3=lavaStone) {
  const flat=g.index ? g.toNonIndexed() : g
  const p=flat.attributes.position
  for (let i=0; i<p.array.length; i++) p.array[i]=Math.round(p.array[i]/step)*step
  flat.computeVertexNormals()
  const rng=random('pigment'), colour: number[]=[]
  for (let i=0; i<p.count; i+=3) {
    const k=.62+.7*rng()
    for (let j=0; j<3; j++) colour.push(...pigment.map(c => c*k))
  }
  flat.setAttribute('color',new Float32BufferAttribute(colour,3))
  for (const name of ['uv','tangent']) flat.deleteAttribute(name)
  return flat
}

export function chunk(seed: string,w=1,h=1,d=1,detail=1) {
  const rng=random(seed), g=new DodecahedronGeometry(1,detail), p=g.attributes.position
  const moved=new Map<string,number>()
  const planes=Array.from({length:9},() => new Vector3(rng()-.5,rng()-.5,rng()-.5).normalize())
  const cut=planes.map(() => .62+.32*rng()), v=new Vector3()
  for (let i=0; i<p.count; i++) {
    v.fromBufferAttribute(p,i)
    const key=v.toArray().map(x => x.toFixed(3)).join()
    if (!moved.has(key)) moved.set(key,.94+.12*rng())
    v.multiplyScalar(moved.get(key)!)
    for (const [k,n] of planes.entries()) { const e=v.dot(n)-cut[k]; if (e>0) v.addScaledVector(n,-e) }
    p.setXYZ(i,v.x*w,v.y*h,v.z*d)
  }
  return g
}

export function icicle() {
  const g=new ConeGeometry(.085,1,5,2,true).rotateX(Math.PI).translate(0,-.5,0), p=g.attributes.position
  for (let i=0; i<p.count; i++) {
    const t=-p.getY(i)
    p.setXYZ(i,p.getX(i)*(1+.25*Math.sin(t*21))+.03*t,-t,p.getZ(i)*(1+.25*Math.sin(t*17+1)))
  }
  return g
}

export function dress(ctx: BakeContext,bed: Bed) {
  const rng=random('scoria')
  const batch=(name: string,geometry: BufferGeometry,places: Matrix4[],cellSize=110) => {
    ctx.mesh({name,geometry,position:zero,ink:0,tone:1},{repeated:true,cellSize})
    ctx.place(name,places)
  }
  const solid=(name: string,g: BufferGeometry,places: Matrix4[]) =>
    ctx.collider(name,mergeGeometries(places.map(m => (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m))))

  // Scrub oak and ash on the apron, thinning out and shrinking towards the bare rock.
  const plants=garden(ctx)
  for (let i=0; i<780; i++) {
    const x=540+230*rng(), z=-520+500*rng(), up=Math.max(0,(z+470)/450), {d}=trail(x,z)
    if (d<4.2 || rng()<up**1.5*.85 || carved(x,z)>-4) continue
    const y=bed(x,z), slope=Math.hypot(bed(x+2,z)-bed(x-2,z),bed(x,z+2)-bed(x,z-2))/4
    if (slope>1 || y<-466) continue
    const size=(1.05-.62*up)*(.7+.5*rng())
    const roll=rng()
    if (roll<.17-.1*up) plants.add('oak',x,y-.2,z,rng()*tau,size)
    else if (roll<.3-.12*up) plants.add('ash',x,y-.15,z,rng()*tau,size*.82)
    else if (roll<.36+.06*up) plants.add('dead',x,y-.15,z,rng()*tau,size*.9)
    else if (roll<.5) plants.add('olive',x,y-.35,z,rng()*tau,size*.42)
  }
  // Tough grass in tufts is the last thing that grows.
  for (let i=0; i<2600; i++) {
    const m=rng()*(bare-20), [px,,pz]=way(m), a=rng()*tau, r=2.6+21*rng()**1.6
    const x=px+r*Math.cos(a), z=pz+r*Math.sin(a), tuft=grain(x/9,z/9)
    if (trail(x,z).d<2.3 || carved(x,z)>0 || tuft<-.05+.5*m/bare) continue
    plants.add('grass',x,bed(x,z)-.05,z,rng()*tau,(.6+.8*rng())*(1.1-.4*m/bare))
  }
  plants.bake()

  // Cinders and lava bombs, on the apron and along the foot of every wall.
  const talus:Talus={}
  for(let m=2;m<bare;m+=.24) {
    const [x,,z]=way(m), [u,,v]=way(m+1), yaw=Math.atan2(u-x,v-z)
    const side=rng()<.5 ? -1 : 1
    const off=side*(rng()<.12 ? rng()*1.9 : 1.87+(14+11*Math.cos(m*.085))*rng()**3)
    const a=x+off*Math.cos(yaw), b=z-off*Math.sin(yaw)
    if(carved(a,b)>-2) continue
    const {d}=trail(a,b)
    const w=Math.min(d<1.8?.09:.12+.42*(d-1.8),.055+2.2*rng()**6)
    const name=pick(w<.18?pebbles:w<.61?stones:rng()<.37?slabs:boulders,rng)
    const normal=new Vector3(bed(a-.5,b)-bed(a+.5,b),1,bed(a,b-.5)-bed(a,b+.5)).normalize()
    drop(talus,name,seat(name,a,bed(a,b)-.16*w,b,w,rng,normal.toArray()))
  }
  // What the glacier left on the last ledge. The great stones lie at its rim, out of the way.
  for (let i=0; i<430; i++) {
    const last=rng()<.55, [a,,b]=way(length-14-52*rng()), t=rng()*tau, r=last ? 9.6*rng()**.45 : 2.5*rng()
    const x=(last ? perch.x : a)+r*Math.cos(t), z=(last ? perch.z : b)+r*Math.sin(t), y=last ? 0 : trail(x,z).height
    const w=last && r>8.3 && rng()<.3 ? .3+.4*rng() : .035+.24*rng()**5
    if (Math.hypot(x,z)<1.1 && w>.12) continue
    const name=pick(w<.12 ? pebbles : w<.3 ? stones : slabs,rng)
    drop(talus,name,seat(name,x,y-.25*w,z,w,rng,[0,1,0]))
  }
  scatter(ctx,talus,{prefix:'cinder-',cellSize:71,tint:.72})
  camp(ctx,bed,batch,solid)
  vein(ctx,bed)
}

type Batch=(name: string,geometry: BufferGeometry,places: Matrix4[],cellSize?: number) => void
type Solid=(name: string,g: BufferGeometry,places: Matrix4[]) => void
export const hearth=[671,-416] as const

function camp(ctx: BakeContext,bed: Bed,batch: Batch,solid: Solid) {
  const rng=random('farthermost embers')
  const [fx,fz]=hearth, on=(x: number,z: number,yaw=0,s=1,h=s,sink=0) => pose(x,bed(x,z)-sink,z,yaw,s,h,s)
  // Burnt rings of old camps, one of them still alive.
  const rings=[[fx,fz],[fx+13,fz-9],[fx-10,fz-14],[672,-294],[662,-172]]
  const ring: BufferGeometry[]=[], ash: BufferGeometry[]=[]
  for (let i=0; i<11; i++) {
    const a=i*tau/11+.2*rng()
    ring.push(chunk('ring '+i,.2,.17,.24,0).rotateY(rng()*6).translate(.86*Math.sin(a),.07,.86*Math.cos(a)))
  }
  for (let i=0; i<9; i++) {
    const a=rng()*tau, r=.5*rng()
    ash.push(new CylinderGeometry(.045,.06,.75,10).toNonIndexed().rotateZ(1.35+.3*rng()).rotateY(a).translate(r*Math.sin(a),.09+.05*rng(),r*Math.cos(a)))
  }
  ash.push(chunk('ash',.72,.1,.7,1).translate(0,.02,0))
  batch('ring-of-stones',broken(mergeGeometries(ring)),rings.map(([x,z],i) => on(x,z,i,1.05)))
  batch('ashes',broken(mergeGeometries(ash),[.018,.015,.017]),rings.map(([x,z],i) => on(x,z,i,1.05)))
  // Only the farthermost pile still glows.
  const coals: BufferGeometry[]=[]
  for (let i=0; i<26; i++) {
    const a=rng()*tau, r=.5*Math.sqrt(rng())
    coals.push(chunk('coal '+i,.075,.05,.07,0).rotateY(rng()*6).translate(r*Math.sin(a),.14+.05*rng(),r*Math.cos(a)))
  }
  ctx.mesh({name:'embers',geometry:broken(mergeGeometries(coals).applyMatrix4(on(fx,fz,0,1.05)),[1,.2,.03]),position:zero,ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('embers',[new Matrix4()])

  // Rude altars: unhewn slabs on props, their backs to the valley.
  const slab=mergeGeometries([
    chunk('altar top',1.25,.2,.8).translate(0,1,0),chunk('altar left',.3,.62,.52).translate(-.72,.46,.03),
    chunk('altar right',.33,.62,.47).translate(.7,.46,-.04),chunk('altar back',.62,.85,.2).translate(.1,1.55,-.5),
  ])
  const altars=[on(652,-389,2.3,1.1,1.1,.12),on(666,-287,-.7,.95,.95,.1),on(642,-108,.3,1.05,1.05,.1)]
  batch('altar',broken(slab),altars)
  solid('altars',slab,altars)

  // Sacks of lava, and the choice lumps that would not go in.
  const sack=mergeGeometries([chunk('sack',.36,.42,.33).translate(0,.34,0),chunk('neck',.12,.14,.12).translate(.03,.78,0)])
  batch('sacks',broken(sack,cloth),[[3.2,1.4],[3.8,.7],[3.5,2.3],[-2.9,2.6]].map(([x,z],i) => on(fx+x,fz+z,i*1.7,1,1,.05)))

  // Walls of the hill people's brick huts, long without roofs.
  const huts: Matrix4[]=[]
  const wall: BufferGeometry[]=[]
  for (const [side,long] of [[0,5.6],[1,4.6],[2,5.6],[3,4.6]] as const) {
    const courses=9
    for (let j=0; j<courses; j++) for (let i=0; i<long/.62; i++) {
      const u=-long/2+(i+.5+(j%2)*.5)*.62
      if (u>long/2-.2 || side===0 && Math.abs(u)<.72) continue
      const stands=2.6-1.9*Math.abs(Math.sin(side*2.1+u*.55+1))
      if (j*.27>stands) continue
      wall.push(new DodecahedronGeometry(1,0).scale(.36,.155,.23).translate(u,j*.27+.1,side%2 ? 2.8 : 2.3).rotateY(side*Math.PI/2))
    }
  }
  const hut=mergeGeometries(wall)
  for (const [x,z,yaw] of [[618,-262,.4],[668,-184,1.9],[612,-120,-.3],[660,-338,.9]]) huts.push(on(x,z,yaw,1,1,.35))
  batch('brick-huts',broken(hut,brick),huts,60)
  const sides=mergeGeometries([[0,2.3,5.6],[Math.PI,2.3,5.6],[Math.PI/2,2.8,4.6],[-Math.PI/2,2.8,4.6]].flatMap(([yaw,at,long],k) => {
    const part=(from: number,to: number) => new CylinderGeometry(.3,.3,1.5,6).scale((to-from)/.6,1,.8).translate((from+to)/2,.6,at).rotateY(yaw)
    return k ? [part(-long/2,long/2)] : [part(-long/2,-.9),part(.9,long/2)]
  }))
  solid('huts',sides,huts)
}

// Dull red, crusted over, breathing at the bottom of the accursed valley.
function vein(ctx: BakeContext,bed: Bed) {
  const line: [number,number][]=[]
  for (let i=1; i<lava.length; i++) {
    const [a,b]=lava[i-1], [c,d]=lava[i], n=Math.ceil(Math.hypot(c-a,d-b)/9)
    for (let k=i===1 ? 0 : 1; k<=n; k++) line.push([a+(c-a)*k/n,b+(d-b)*k/n])
  }
  const xyz: number[]=[], faces: number[]=[], colour: number[]=[], uv: number[]=[], across=6
  let s=0
  for (const [i,[x,z]] of line.entries()) {
    const p=line[Math.max(0,i-1)], q=line[Math.min(line.length-1,i+1)], l=Math.hypot(q[0]-p[0],q[1]-p[1])
    if (i) s+=Math.hypot(x-line[i-1][0],z-line[i-1][1])
    const wide=10.5+4*Math.sin(s*.031)+2.5*Math.sin(s*.083+1)
    const bow=3.6*Math.sin(s*.052)+2*Math.sin(s*.12)
    for (let j=0; j<=across; j++) {
      const t=(j/across*2-1)*wide+bow, a=x-(q[1]-p[1])/l*t, b=z+(q[0]-p[0])/l*t
      xyz.push(a,Math.max(magma+1.1,bed(a,b)+.87)-(j===0 || j===across ? 1.6 : 0),b)
      uv.push(j/across,s)
      colour.push(1,.5,0)
      if (i && j) { const k=i*(across+1)+j; faces.push(k-across-2,k-across-1,k-1,k-across-1,k,k-1) }
    }
  }
  const g=new BufferGeometry().setIndex(faces)
  g.setAttribute('position',new Float32BufferAttribute(xyz.map(v => Math.round(v/shrink/step)*step),3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(colour,3))
  g.computeVertexNormals()
  ctx.mesh({name:'vein',geometry:g,position:zero,ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('vein',[new Matrix4().makeScale(shrink,shrink,shrink)])
}
