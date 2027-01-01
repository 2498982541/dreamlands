import { Matrix4, Vector3 } from 'three'
import { frameToLocal, localToFrame } from '../../core/coordinates.ts'
import { random } from '../../core/random.ts'
import type { Bake } from '../../core/site.ts'
import { site as thurai, way } from '../mt-thurai/site.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { collider, Paint, pose } from '../hatheg-kla/paint.ts'
import { desertPin, foot, ledge, roadPoint, trail } from '../hatheg-kla/plan.ts'
import { rubble } from '../hatheg-kla/rock.ts'
import { boulders, drop, pebbles, pick, scatter, seat, slabs, stones, type Bed } from '../_kit-rock/rocks.ts'
import { fires } from './site.ts'
import { drawn, tower } from './strata.ts'

export const inputs=['build/world-patches.json','src/regions/hatheg-kla/{paint,plan,ground,rock}.ts',
  'src/regions/_kit-rock/*.ts','src/regions/mt-thurai/site.ts','src/regions/_kit-middle/{plan,switchback}.ts']

const small=(m:Matrix4)=>m.clone().scale(new Vector3(1/drawn,1/drawn,1/drawn))

export const bake:Bake=async ctx=>{
  const bed=ground(ctx,1510,301)
  const rng=random('thirteen days')
  const cleft=tower('the cleft',84,15)
  const pair=[pose(-6.4,-1,4,.72,4.9,14,3.4),pose(7.4,-1,1,2.2,3.7,9,5.2)].map(small)
  ctx.mesh({name:'cleft',geometry:cleft,position:desertPin,ink:0,tone:1},{repeated:true,cellSize:100})
  ctx.place('cleft',pair)
  const [x,y,z]=desertPin
  const pass=trail([[x-13,y,z-52],[x+3,y,z-24],[x,y,z],[x+1,y,z+31]],56)
  const hull=tower('the cleft',21,7).toNonIndexed()
  collider(ctx,'cleft',hull,pair.map(m=>m.clone().premultiply(pose(x,y,z))))
  ctx.silhouette({name:'split-rock',position:desertPin,geometry:hull.clone().applyMatrix4(pair[0]),ink:0,tone:1})

  const knives:Matrix4[]=[], chaff:Bed={}, scree:Bed={}
  function yardang(a:number,b:number,w:number,yaw:number){
    const y=bed(a,b)
    for(let j=0;j<4;j++) {
      const r=w*(1-j*.22)
      const u=a+j*w*.65*Math.sin(yaw),v=b+j*w*.65*Math.cos(yaw)
      if(ledge(u,v).d<r*2.5+5 || pass(u,v).d<2.4*r+5) continue
      knives.push(pose(u,Math.min(y+r,bed(u,v))-.36*r,v,yaw+.16*rng(),r*.66,r*(.66+.79*rng()),r*1.32))
    }
  }
  // The desert reaches the foot of Mount Thurai. Its rocks leave that road open.
  const offRoad=(u:number,v:number,w:number)=>{
    const [x,,z]=frameToLocal(thurai,localToFrame(ctx.site,[u,0,v]))
    return way(x,z).d>w+2
  }
  const beside=(u:number,v:number,r:number)=>fires.every(([a,b])=>Math.hypot(a-u,b-v)>r)
  // Every stone has shed its own chips, downwind.
  function lay(u:number,v:number,w:number) {
    if(!offRoad(u,v,w)||!beside(u,v,w+3.2)) return
    const name=pick(w>2.1?slabs.concat(boulders):w>.8?stones.concat(slabs):stones,rng)
    drop(w>.8?scree:chaff,name,seat(name,u,bed(u,v),v,w*.8,rng))
    if(w>1.4) for(let k=0;k<3;k++) {
      const r=w*(.9+1.5*rng()),a=-.9+rng()*1.7, chip=w*(.10+.16*rng()), x=u+r*Math.sin(a),z=v+r*Math.cos(a)
      drop(chaff,pick(stones,rng),seat('stone-2',x,bed(x,z),z,chip,rng))
    }
  }
  for(let i=0;i<5800;i++) {
    const a=x+(rng()-.5)*717,b=z+(rng()-.5)*698
    if(Math.hypot(a,b)<455||Math.hypot(a-x,b-z)<6) continue
    const w=.22+4.3*rng()**4,yaw=-1.3+rng()*.9
    if(pass(a,b).d<w*1.96+3.1) continue
    if(i<73) yardang(a,b,3+15*rng(),yaw)
    lay(a,b,w)
  }
  for(let i=0;i<2600;i++) {
    const a=x+90*rng()-45,b=z+90*rng()-45,w=.05+.22*rng()**2
    if(beside(a,b,1.4)) drop(chaff,pick(w<.13?pebbles:stones,rng),seat('stone-2',a,bed(a,b),b,w,rng))
  }
  for(let i=0;i<8500;i++){
    const [a,,b]=roadPoint(235+rng()*(foot-235))
    const u=a+496*(rng()-.5),v=b+483*(rng()-.5)
    const w=.24+rng()**3*4.2, off=ledge(u,v).d
    // Small stones only where somebody walks.
    if(off<2*w+6||w<.9&&off>90||u>1030||v<601||v>1320) continue
    if(i<116) yardang(u,v,3+11*rng(),-.9+rng()*.68)
    lay(u,v,w)
  }
  const fins=knives.filter(m=>offRoad(m.elements[12],m.elements[14],m.getMaxScaleOnAxis())&&beside(m.elements[12],m.elements[14],m.getMaxScaleOnAxis()+3))
  const forms=['leeward','windward','table'].map((name,i)=>[tower(name,44,9+2*i),tower(name,16,5).toNonIndexed(),[tower(name,26,6),tower(name,15,4),tower(name,9,2)]] as const)
  for(const [i,[form,hull,coarse]] of forms.entries()) {
    const own=fins.filter((_,k)=>k%3===i).map(small)
    ctx.mesh({name:'yardangs-'+i,geometry:form,coarse,position:[0,0,0],ink:0,tone:1},{repeated:true,cellSize:240})
    ctx.place('yardangs-'+i,own)
    collider(ctx,'fins-'+i,hull,own)
  }
  // Rings of stones where the thirteen days are slept away.
  const hearth:Bed={}
  for(const [a,b] of fires) for(let k=0;k<11;k++) {
    const t=k*.571,name=stones[k%3]
    drop(hearth,name,seat(name,a+.66*Math.sin(t),bed(a,b),b+.66*Math.cos(t),.15+.06*rng(),rng))
  }
  const ash=new Paint()
  for(const [a,b] of fires) for(let k=0;k<6;k++) {
    const t=k*1.05,y=bed(a,b)
    ash.rod([a+.5*Math.sin(t),y+.04,b+.5*Math.cos(t)],[a-.1*Math.sin(t),y+.3,b-.1*Math.cos(t)],.055,.04,0x2b2320,8)
  }
  ctx.mesh(ash.surface('trunk-charred'))
  const heights=Float32Array.from(fires.flatMap(([a,b])=>[a,bed(a,b),b]))
  ctx.texture('camp',heights.length,1,new Uint8Array(heights.buffer))
  scatter(ctx,scree,{prefix:'pavement-',cellSize:110,solid:.75})
  scatter(ctx,chaff,{prefix:'flints-',cellSize:70,solid:9})
  scatter(ctx,hearth,{prefix:'hearth-',solid:9,tint:.7})
  rubble(ctx,bed,184,foot,offRoad)
}
