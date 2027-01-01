import { Float32BufferAttribute } from 'three'
import { build, Parts,pose,grid } from '../_kit-west/model.ts'
import { arm,banks } from './site.ts'
import { along,drift } from '../../terrain/grain.ts'
import { furnish,landOf,paved,planted,strewn,wall,type Plant } from '../_kit-west/yard.ts'
import { town } from '../_kit-west/houses.ts'
import { sides } from '../_kit-west/plan.ts'
export { inputs } from '../_kit-west/yard.ts'

const russet=0xad4c2b, brick=0xb7795b, dark=0x573832
export const bake=build(b=>{
  const spans=[]
  town(b,{wall:0xe1b38b,roof:russet,beam:dark,trim:0xe09951,top:'gable'},banks)
  const brace=new Parts(),gables=[]
  for(const k of sides) {
    brace.rod(dark,[k*2.74,2.16,0],[k*2.74,4.13,1.13],.17,.12)
    brace.rod(dark,[k*2.74,4.14,0],[k*2.74,4.14,1.37],.15)
  }
  brace.box(0xc56636,0,4.25,.66,6.43,.19,1.48)
  for(const {x,y,z,a,type} of banks) {
    const d=type===1?5:4
    if(type!==0) gables.push(pose(x+Math.sin(a)*d,y,z,a))
  }
  b.repeat('jetty',brace,gables)
  const bridge=new Parts()
  bridge.box(brick,0,-.51,0,31,.63,3.24)
  for(const k of sides) {
    const curve=(u:number)=>5.4*Math.sin(u*Math.PI)
    bridge.add(dark,grid(20,1,(u,v)=>[k*(26*u-13),-6+curve(u)+v*(5.51-curve(u)),k*1.55]))
    bridge.add(brick,grid(20,1,(u,v)=>[k*(26*u-13),-6.45+curve(u)+v*.56,k*1.63]))
    bridge.box(dark,0,.081,k*1.459,30,.33,.27)
    bridge.box(0xd9b989,0,.411,k*1.459,30.2,.14,.36)
    for(const j of sides) bridge.post(brick,j*14,-.14,k*1.46,.36,1.1,.31,7)
  }
  bridge.add(dark,grid(20,1,(u,v)=>[26*u-13,-6.45+5.4*Math.sin(u*Math.PI),3.24*v-1.62]))
  for(let i=-4;i<=4;i++) {
    const z=i*11
    spans.push(pose(0,17,z))
    b.solid.box(brick,0,16.49,z,31,.63,3.24)
    b.horizon.box(brick,0,16,z,31,1.1,3.2)
    for(const k of sides) {
      const x=k*14.4
      b.rod(brick,[x,10,z+1.45],[x,17,z+1.45],1.12,.47)
      b.post(0xd9b989,x,17,z+1.45,.53,.34,.8)
    }
  }
  b.repeat('spans',bridge,spans)
  for(const k of sides) {
    const strata=(u:number,v:number)=>{
      const z=k*(105*u-52.5)
      const y=-.41+10.61*v+.61*Math.cos(z*.49+v*8)*v
      const x=6.17+y*.31+.21*Math.cos(.31*z+k)+.32*Math.cos(5*y-z*.19)
      return [x*k,y,z] as const
    }
    for(let j=0;j<4;j++) {
      const wall=b.add([0x836450,0x936f57,0x855f46,0x916c55][j],grid(56,3,(u,v)=>strata(u,(j+v)/4)))
      b.solid.add(brick,wall.clone())
    }
  }
  for(let i=0;i<91;i++) {
    const r=.3+b.rng()*.9
    b.oval(i%2?0x875948:0xa98a79,(b.rng()>.5?-1:1)*(3+b.rng()*4),-.05,b.rng()*99-49,r,r*.75,1.3*r,6)
  }
  // The colours of the water are its depth and the way it runs.
  let way:(readonly [number,number])[]=[...arm]
  for(let k=0;k<3;k++) way=way.flatMap((p,i)=>{
    const q=way[i+1] ?? p
    return i===0?[p,[(p[0]+q[0])/2,(p[1]+q[1])/2]]:i===way.length-1?[p]:[[p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25],[p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75]]
  })
  const water=new Parts(),run=way.slice(1).reduce((n,[x,z],i)=>n+Math.hypot(x-way[i][0],z-way[i][1]),0),n=150
  const at=(s:number)=>{
    let left=Math.max(0,Math.min(run,s)),i=1
    for(;;i++) {
      const [x,z]=way[i-1],[u,v]=way[i],l=Math.hypot(u-x,v-z)
      if(left<=l||i===way.length-1) return [x+(u-x)*left/l,z+(v-z)*left/l]
      left-=l
    }
  }
  const level=landOf(b.ctx), tint:number[]=[]
  // It never climbs, whatever lies in the bed.
  const falls=Array.from({length:n+1},(_,j)=>{ const [x,z]=at(run*j/n); return level(x,z)+(z<-112?.3:.85) })
  falls[0]=Math.min(falls[0],4.7)
  for(let j=1;j<=n;j++) falls[j]=Math.min(falls[j],falls[j-1])
  const surface=(s:number)=>{ const t=Math.max(0,Math.min(n,s/run*n)),i=Math.min(n-1,Math.floor(t)); return falls[i]+(falls[i+1]-falls[i])*(t-i) }
  const sheet=grid(10,n,(u,v)=>{
    const s=run*v,[x,z]=at(s),[p,q]=at(s-5),[g,h]=at(s+5),l=Math.hypot(g-p,h-q),y=surface(s)
    const wide=8.4-4.6*Math.min(1,Math.max(0,(-z-104)/24)),k=(2*u-1)*wide
    const X=x-(h-q)/l*k,Z=z+(g-p)/l*k
    const deep=Math.min(1,(1-Math.abs(2*u-1))*2.6)*Math.min(1,(run-s)/26)
    const drop=Math.min(1,Math.max(.22,(surface(s-3)-surface(s+3))*.6))
    tint.push(deep,.5+.5*drop*(g-p)/l,.5+.5*drop*(h-q)/l)
    return [X,y,Z]
  })
  water.add(0xffffff,sheet).setAttribute('color',new Float32BufferAttribute(tint,3))
  b.effect('zuro-arm',water)

  const rows:Plant[]=[]
  for(let i=0;i<150;i++) {
    const s=run*(.05+.72*b.rng()),[x,z]=at(s),k=(i%2?1:-1)*(5.7+1.5*b.rng())
    if(drift(z,k,11)<.45 && z>-60) continue
    rows.push(['reeds',x+k,z,.55+.4*b.rng()])
  }
  rows.push(['willow',-20,-66,.9],['willow',23,-63,.8],['poplar',-39,40,.8],['poplar',-41,30,.72],['poplar',39,-24,.8],['olive',38,14,1],['olive',-37,-16,.9],
    ['hawthorn',37,-2,1],['apple',38,28,1],['apple',-37,8,.9],['meadow',-21,57],['grass',20,56],['grass',-19.6,-52])
  planted(b.ctx,level,rows)
  furnish(b.ctx,level,[['cart',-19,53,2.6],['sacks',-20.4,49.6,.4],['well',19.4,-52.6],['bench',-19.6,5.6,Math.PI/2],['bench',19.8,-16.4,-Math.PI/2],['barrel',20.2,27.6],['barrel',20.4,28.6,1],
    ['crate',-20.2,-27.4,.3],['nets',19.5,38.6,Math.PI/2],['tub',-20,16.8],['tub',20,5.8],...wall([-36,46],[-36,22]),...wall([36,-46],[36,-30])])
  strewn(b.ctx,level,b.rng,46,()=>{ const s=run*b.rng(),[x,z]=at(s); return [x+(b.rng()-.5)*17,z] },(x,z)=>along(arm,x,z).d<8.8&&Math.abs(x)<40,.55)
  for(const k of sides) paved(b.ctx,'paving-'+(k>0?'east':'west'),()=>17,[[k*17.2,-50],[k*17.2,50]],3.4,0xd8bfa4)
})
