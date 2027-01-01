import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { Mass } from '../_kit-rock/mass.ts'
import { boulders, drop, pebbles, pick, scatter, seat, slabs, stones, type Bed, type Rock } from '../_kit-rock/rocks.ts'
import { smooth } from '../kadath/stone.ts'
import { Crags, small } from './crags.ts'
import { axis, drifts, floor, horned, width } from './plan.ts'

export const inputs=['src/regions/_kit-rock/{mass,rocks}.ts','src/regions/kadath/{figures,stone}.ts','build/world-patches.json']

const up=new Vector3(0,1,0)

export const bake:Bake=async ctx=>{
  const {sample}=bakedTerrain('build/assets/world'), [ox,oy,oz]=ctx.site.origin
  const ground=(x:number,z:number)=>{
    const h=sample('surface',ox+x,oz+z).height-oy
    return Math.abs(x)<60 && Math.abs(z)<110 ? floor(x,z,h) : h
  }
  const rng=random('kadath-pass')

  // Split rock at the size of towers. Each stands sunk in the wall behind it and leans
  // away from the south, as if pulled. Three quarters of a height is seen.
  const crags=new Crags(), raise=crags.raise.bind(crags)
  const turn=new Quaternion(), lean=new Quaternion()
  // From below the ground, or from out of the gulf in the west, up to a height over the lane.
  function tower(name:Rock,x:number,z:number,wide:number,top:number,tip:number,side:number) {
    const foot=Math.max(-70,ground(x,z))-7, tall=(Math.max(top,foot+24)-foot)/2
    turn.setFromAxisAngle(up,rng()*6.28).premultiply(lean.setFromAxisAngle(new Vector3(-1,0,-.8*side).normalize(),tip))
    raise(name,new Matrix4().compose(new Vector3(x,foot+tall,z),turn,new Vector3(wide,tall/(name==='splinter-1' ? 1.38 : 1.12),wide*(.8+.4*rng()))))
  }
  for(const side of [-1,1]) for(let i=0;i<13;i++) {
    const z=-100+i*16.5+7*(rng()-.5), near=1-smooth(20,95,Math.abs(z)), mouth=smooth(60,104,Math.abs(z))
    const x=axis(z)+side*(width(z)+13+6*rng()+9*mouth)
    const base=Math.max(0,ground(x,z)), high=base+14+34*rng()**1.5+20*near-20*mouth
    tower(i%2 ? 'splinter-1' : 'splinter-2',x,z,13+9*rng()**2,high,.05+.12*rng(),side)
    // The shoulder in front of its foot, and the broken teeth over it.
    const s=2.2+3.8*rng()**2, u=z+8*(rng()-.5), v=axis(u)+side*(width(u)+s*.8+1.6)
    raise(pick(boulders,rng),new Matrix4().compose(new Vector3(v,ground(v,u)+s*.5,u),turn.setFromAxisAngle(up,rng()*6.28),new Vector3(s,s*(1.5+rng()),s*(.8+.5*rng()))))
    tower('splinter-2',x+side*(13+9*rng()),z+9,14+8*rng(),Math.max(high,ground(x+side*20,z+9))+high*(.2+.5*rng())+12,.04+.1*rng(),side)
  }
  // Three horns on one body, against the stars at either end of the way.
  for(const [x,z,k,yaw] of horned) for(const [u,h,w] of [[-.60,1.22,.55],[0,1.95,.66],[.64,1.44,.52]]) {
    const a=x+k*u*Math.cos(yaw), b=z+k*u*Math.sin(yaw), foot=Math.max(-70,ground(a,b))-12, tall=(k*h+Math.max(0,foot)-foot)/2
    turn.setFromAxisAngle(up,yaw+u*2).premultiply(lean.setFromAxisAngle(new Vector3(-.75,0,-u).normalize(),.08+.14*Math.abs(u)))
    raise('splinter-1',new Matrix4().compose(new Vector3(a,foot+tall,b),turn,new Vector3(k*w,tall/1.38,k*w*.85)))
  }
  crags.emit(ctx,'crags')

  // The mountain on either hand, one skin behind the towers.
  const mass=new Mass()
  for(const side of [-1,1]) {
    // In the north-east the mountain itself is the wall.
    const north=side<0 ? -140 : -8
    mass.ridge(side<0 ? 64 : 34,(u,t):Vec3=>{
      const z=north+(140-north)*u, x=axis(Math.max(-95,Math.min(95,z)))+side*(44+22*smooth(70,140,Math.abs(z)))
      const foot=Math.max(-70,ground(x,z))-9
      // Clefts go down between the pinnacles, and stars stand in them.
      const cleft=smooth(.62,.95,Math.abs(Math.sin(u*9.4+side*1.1)))
      const top=Math.max(0,foot)+26+(54+20*Math.sin(u*41+2*side)+15*Math.abs(Math.sin(u*77)))*cleft
      return [x+side*9*t,foot+(top-foot)*t,z]
    },30,side*3.1+5)
  }
  mass.emit(ctx,'flank',small)

  const bed:Bed={}
  const lay=(name:Rock,x:number,z:number,w:number)=>{
    const n=new Vector3(ground(x-.5,z)-ground(x+.5,z),1,ground(x,z-.5)-ground(x,z+.5)).normalize()
    drop(bed,name,seat(name,x,ground(x,z),z,w,rng,n.toArray()))
  }
  // Falls of stone gather under the walls in fans and leave the middle of the way free.
  for(let i=0;i<26;i++) {
    const z=-98+196*rng(), side=i%2 ? 1 : -1, w=.9+1.7*rng()**2, x=axis(z)+side*(width(z)*(.92+.25*rng())+w*.4)
    lay(pick(rng()<.35 ? slabs : boulders,rng),x,z,w)
    for(let k=0;k<11;k++) {
      const a=6.28*rng(), d=w*(1+2.2*rng()), s=w*(.08+.24*rng()**2), u=x+d*Math.cos(a), v=z+1.4*d*Math.sin(a)
      if(Math.abs(u-axis(v))>3.1+s) lay(pick(s<.15 ? pebbles : stones,rng),u,v,s)
    }
  }
  for(let i=0;i<520;i++) {
    const z=-104+208*rng(), side=rng()<.5 ? -1 : 1, off=width(z)*(1.1-.75*rng()**1.7), w=.04+.24*rng()**4
    lay(pick(w<.14 ? pebbles : stones,rng),axis(z)+side*off,z,w)
  }
  scatter(ctx,bed,{prefix:'fall-',cellSize:52,tint:.8})

  // Snow driven low over the lane. Three sheets of it, each a little higher and thinner.
  const xyz:number[]=[], uv:number[]=[], index:number[]=[], rows=70, cols=8
  for(const [k,y] of drifts.entries()) for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
    const z=-96+192*j/rows, u=2*i/cols-1, x=axis(z)+u*width(z)*1.05
    xyz.push(x,Math.max(ground(x,z),floor(axis(z),z,0))+y,z)
    uv.push(u*.5+.5,k)
    if(i && j) { const n=xyz.length/3-1, m=n-cols-1; index.push(m-1,n-1,n,m-1,n,m) }
  }
  const drift=new BufferGeometry().setIndex(index)
  drift.setAttribute('position',new Float32BufferAttribute(xyz,3))
  drift.setAttribute('uv',new Float32BufferAttribute(uv,2))
  drift.computeVertexNormals()
  ctx.mesh({name:'drift',geometry:drift,position:[0,0,0],ink:2,tone:1},{repeated:true,authored:true})
  ctx.place('drift',[new Matrix4()])

  const outline=new Mass()
  for(const side of [-1,1]) outline.patch(14,3,(u,v)=>{
    const z=-130+260*u, x=side*(20+44*v)
    return [x,(v===0 ? -8 : v<.5 ? 38 : v<.9 ? 66 : 80)+(v ? 14*Math.sin(u*31+side*2) : 0),z]
  })
  ctx.silhouette({name:'outline',geometry:outline.geometry(),position:[0,0,0],ink:0,tone:.5})
}
