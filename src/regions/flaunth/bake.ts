import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { at, Body, solid, inputs as common, pose, Relief, skyline, tau } from '../pnath/relief.ts'
import { fissures, trail } from './plan.ts'
import { boulders, drop, pick, scatter, seat, slabs, stones, type Bed } from '../_kit-rock/rocks.ts'
import { Mass,inputs as rocks } from '../_kit-rock/mass.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'

export const inputs=[...rocks,...common,'src/regions/flaunth/plan.ts','build/world-patches.json']
const {sin,cos}=Math
const mod=(i:number)=>(i%47+47)%47
export const bake:Bake=async ctx=>{
  const rng=random('Flaunth'),lava=new Relief(),sil=new Relief(),lips=new Relief()
  // A broken cone below the rim, with an intermittent fountain in the breach.
  const cut=Array.from({length:47},()=>rng()-.5)
  const wall=(u:number,v:number)=>{
    const a=u*tau,flow=Math.floor(u*23+.4*sin(v*11)),bed=Math.floor(v*7+.5*sin(a*3))
    const r=42-28*v+3.4*cut[mod((flow*5+bed*11))]+1.7*sin(5*a+v)+.8*sin(13*a+5*v)
    return [sin(a)*r,-9+v*(33+5*sin(3*a)+3*cut[mod(flow)]),cos(a)*r] as const
  }
  lips.grid(96,26,wall,(_u,v)=>.45+.5*v)
  lips.grid(48,6,(u,v)=>{ const [x,y,z]=wall(1-u,1),k=1-.62*v; return [x*k,y-13*v**.6,z*k] },.9)
  lips.emit(ctx,'scoria')
  ctx.collider('cone',lips.geometry())
  // The pool in the throat, and tongues that have found the low places of the lip.
  lava.grid(40,8,(u,v)=>{ const a=u*tau,r=13.4*(1-v); return [r*sin(a),17+.5*sin(v*17+3*a),r*cos(a)] },(_u,v)=>.55+.45*v)
  for(let i=0;i<7;i++) {
    const u=(i+.3*rng())/7,w=.012+.010*rng()
    lava.grid(6,22,(p,q)=>{ const [x,y,z]=wall(u+(p-.5)*w*(1+q)+.012*sin(q*7+i),1-q),k=1.018+.004*Math.sin(p*3.14); return [x*k,y+.28*Math.sin(p*3.14),z*k] },(p,q)=>Math.sin(p*3.14)**.6*(1-.75*q))
  }
  // Fissures run down the whole mountain. The crust has closed over most of each.
  const {sample}=bakedTerrain('build/assets/world')
  const ground=(x:number,z:number)=>sample('underworld',x+ctx.site.origin[0],z+ctx.site.origin[2]).height-ctx.site.origin[1]
  // The breach facing south lies below the rim path. Lava has
  // slumped inwards everywhere else, exposing the ends of the flows.
  const rim=new Mass(),riven=random('rim of the vent')
  for(let i=0;i<61;i++) {
    const a=tau*(i+.5)/61
    if(cos(a)>.94) continue
    const r=58+11*riven(),x=r*sin(a),z=r*cos(a)
    const top=ground(77*sin(a),77*cos(a)),height=top*(.72+.37*riven())
    rim.spur(x,-2,z,5+riven()*4,height,6+riven()*3,-.42*sin(a),i,18)
    rim.spur(x*.82,-6,z*.82,5.1,height*.58,6,-.45*sin(a),i+1,14)
  }
  // Behind the rim, the blocks that have slipped down the outer wall
  // stop short of the final turn of the way and the saddle.
  for(let i=0;i<62;i++) {
    const a=tau*(i+.38*riven())/62,r=116+23*riven()
    const way=91+775*((Math.PI-a+tau)%tau)/(3*tau)
    if(Math.abs(way-r)<36) continue
    const x=r*sin(a), z=r*cos(a)
    const lip=ground(104*sin(a),104*cos(a)), foot=ground(x*1.15,z*1.15)
    const h=Math.max(18,lip-foot)+8+17*riven()
    rim.spur(x,foot-3,z,10+6*riven(),h,12+5*riven(),-.53*sin(a),i,14)
  }
  rim.emit(ctx,'rim',4)
  ctx.collider('rim',rim.geometry())
  // In one piece, so that no plane of the packing cuts slivers off it.
  const cracks=new Relief()
  cracks.unit=16
  const fissure=(a0:number,r0:number,r1:number,wide:number,seed:number)=>{
    const n=Math.ceil((r1-r0)/4)
    cracks.grid(5,n,(p,q)=>{
      const r=r0+q*(r1-r0),a=a0+.10*sin(r*.021+seed)+.035*sin(r*.083+seed*3)+.012*sin(r*.31+seed)
      const w=wide*(.45+.55*sin(q*3.1)**.5)*(.7+.5*sin(r*.13+seed))*(p-.5),x=r*sin(a)+w*cos(a),z=r*cos(a)-w*sin(a)
      return [x,ground(x,z)+.22+.55*Math.sin(p*3.14),z]
    },(p,q)=>Math.sin(p*3.14)**.7*(1-.6*q)*Math.min(1,14*q,9*(1-q))*(.66+.34*sin(q*n*.45+seed)))
  }
  for(const {a,r0,r1,wide} of fissures) {
    fissure(a,r0,r1,wide,a*7)
    fissure(a+.10,r0+.42*(r1-r0),r1*.93,wide*.55,a*11)
  }
  lava.emit(ctx,'lava')
  cracks.instances(ctx,'lava-fissures',[pose(0,0,0)],16,2400)
  // Clots in the act of leaving the throat, one torn from the other.
  const jet=new Relief()
  for(let i=0;i<64;i++){
    const a=rng()*tau,h=rng()**1.4,r=(2.1+7*h)*rng(),size=(2.5-1.7*h)*(.5+.8*rng())
    jet.bulb(r*sin(a),15+34*h,r*cos(a),size*.8,size*(1.1+.9*rng()),size*.75,7,1-.35*h,at(0,0,0,0),1)
  }
  jet.emit(ctx,'fountain')
  const bed:Bed={}
  for(let i=0;i<90;i++) {
    const a=rng()*tau,r=17+rng()**.7*52,x=r*sin(a),z=r*cos(a),name=pick([...boulders,...stones],rng)
    drop(bed,name,seat(name,x,r<43?-9+33*(42-r)/28:ground(x,z),z,.35+1.5*rng()**3,rng))
  }
  scatter(ctx,bed,{prefix:'bomb-',cellSize:120,solid:99,tint:.5})
  const way:Bed={},body=new Body()
  for(let i=0;i<651;i++){
    const [x,y,z]=trail((i+rng())/670)
    const a=Math.atan2(x,z),d=(i%3?1:-1)*(5.64+rng()*1.5)
    const u=x+d*sin(a),v=z+d*cos(a),t=.19+rng()**2
    const name=pick(t>.6?boulders:slabs,rng)
    drop(way,name,seat(name,u,y-1228,v,t*1.5,rng))
    if(t>.48) solid(body,u,y-1230,v,3*t,2+2.34*t,3*t)
  }
  ctx.collider('basalt',body.geometry())
  scatter(ctx,way,{prefix:'basalt-breaks-',cellSize:212,solid:99,tint:.55})
  sil.turn([[-12,51],[54,13],[82,4],[116,.8]],17,.86)
  skyline(ctx,sil)
}
