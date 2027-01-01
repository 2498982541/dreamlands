import { Matrix4 } from 'three'
import { build, Parts,pose,grid } from '../_kit-west/model.ts'
import { sides,tau } from '../_kit-west/plan.ts'
import { galleries,girth,road,slides,turns } from './site.ts'
import { Mass, Talus, inputs as rocks } from '../_kit-rock/mass.ts'
import { inputs as west } from '../_kit-west/model.ts'
export const inputs=[...west,...rocks]

const stone=0xc39e67, cap=0x65392d, gold=0xebba60
function shrine(scale:number) {
  const p=new Parts()
  p.box(stone,0,-1.42,0,3.16,1.64,2.2)
  for(const k of sides) {
    p.box(stone,k*1.12,.21,0,.49,2.62,1.74)
    p.box(cap,k*1.12,.42,.83,.54,.21,.23)
    p.box(gold,k*1.12,2.47,.83,.6,.21,.23)
  }
  p.box(stone,0,.16,1.22,2.8,.15,.46)
  p.box(cap,0,.02,1.42,2.97,.17,.58)
  p.box(stone,0,2.65,0,2.88,.17,2.11)
  p.box(cap,0,2.81,0,3.33,.34,2.66)
  p.box(gold,0,3.14,0,3.42,.1,2.73)
  p.post(gold,0,3.19,0,1.58,.98,.38,4).rotateY(Math.PI/4)
  p.post(cap,0,4.13,0,.34,.31,.05,6)
  p.box(0x563c35,0,.2,-.79,1.94,2.64,.23)
  for(const g of p.pieces) g.scale(scale,scale,scale)
  return p
}
export const bake=build(b=>{
  const cliff=new Mass(),scree=new Talus(b.rng,(x,z)=>b.ctx.site.terrain!.sample(x,z,0).height)
  // The same beds open out as the rising way winds on to the next turn.
  const flank=(u:number,v:number)=>{
    const t=(turns-.4)*u+.43
    const wide=52*girth(t*tau)-20
    const [,y]=road(t,-10-wide*v)
    const rise=road(Math.max(0,t-1))[1]-y
    const rift=Math.abs(Math.sin(t*62+1.7*Math.sin(t*41)-.4*v))
    const lip=(1.6+1.9*Math.sin(t*9+1))*Math.sin(17*v+3*Math.sin(13*t)+1.7*Math.sin(37*t))+.67*Math.cos(164*t+v)
    const offset=-10-wide*v+Math.sin(v*Math.PI)*(lip+9.5*rift+6*Math.sin(t*23))
    return road(t,offset,-4+rise*(v+.14*Math.sin(v*Math.PI)*rift)+5*Math.sin(t*49)*v)
  }
  cliff.patch(310,11,flank)
  b.solid.add(0,grid(360,6,flank))
  for(let i=0;i<46;i++) {
    const t=.55+(turns-.55)*(i+b.rng())/46
    const [x,y,z]=road(t,-11.7)
    const w=3+3.7*b.rng()
    cliff.spur(x,y,z,w,10+28*b.rng(),w,-.25*Math.sin(t*tau),i,8)
  }
  // Great shoulders stand across the beds and break the line of the way from turn to turn.
  for(let i=0;i<20;i++) {
    const t=.9+(turns-.9)*(i+.7*b.rng())/20, w=Math.min(8+8*b.rng(),(52*girth(t*tau)-21)/2.3), [x,y,z]=road(t,-12-1.3*w)
    cliff.spur(x,y-6,z,w,20+22*b.rng(),w*(.8+.5*b.rng()),.3*Math.sin(i*2.1),i*1.7+90,10)
  }
  for(let i=0;i<12;i++) {
    const t=turns-(i+.5)*.012, [x,y,z]=road(t,-7.4)
    cliff.spur(x,y-1,z,1.7+Math.sin(i)*.68,4.8+3.81*Math.cos(i*1.78),2.71,-.26,t,11)
  }
  for(let i=0;i<72;i++) {
    const t=turns*(i<22?1-.045*b.rng():b.rng()),[x,,z]=road(t,-4.62-4*b.rng())
    scree.stone(x,z,.08+.7*b.rng()**3)
  }
  for(const [a,c] of slides) for(let i=0;i<9;i++) {
    // One can still pick a way through the middle of it.
    const off=-5+11*b.rng(),[x,,z]=road(a+(c-a)*b.rng(),off)
    scree.stone(x,z,Math.abs(off)<2.6 ? .08+.2*b.rng()**2 : .1+.65*b.rng()**3)
  }

  scree.emit(b.ctx)
  // Where the beds hang over, the way was driven through under them. Rough piers were left
  // standing at the brink, and from the air the mountain closes over the road.
  for(const [from,to] of galleries) {
    const at=(u:number)=>from+(to-from)*u, span=(to-from)*tau*(20+52*from),n=Math.round(span/5.4)
    const vault=(u:number,v:number,out:number)=>{
      const t=at(u),ends=Math.sin(Math.PI*u)**.3,a=v*Math.PI
      const split=Math.abs(Math.sin(t*83+1.6*Math.sin(t*47)+1.1*v))
      const wild=.8*Math.sin(t*71+3*v)+.6*Math.sin(t*173-5*v)+.9*Math.sin(t*37)+(out ? 2.3*(split-.6)+1.2*Math.sin(9*v+2*Math.sin(t*29)) : 0)
      const offset=-13.4+(20.2+.8*wild)*v*(.66+.34*ends)
      return road(t,offset,-1+((out ? 11.2 : 6.6)+wild*(out ? .9 : .35))*Math.sin(a*.62+.62)**.8*(.78+.22*ends)-(out ? 0 : .4))
    }
    cliff.patch(n,7,(u,v)=>vault(u,1-v,1))
    cliff.patch(n,4,(u,v)=>vault(u,v,0))
    // The brow is broken, not cut.
    cliff.patch(n,2,(u,v)=>{
      const a=vault(u,1,0),c=vault(u,1,1),[x,y,z]=[0,1,2].map(k=>a[k]+(c[k]-a[k])*v)
      const out=v===.5 ? 1+.0035*(1+Math.sin(u*n*1.7)) : 1
      return [x*out,y,z*out]
    })
    for(const u of [0,1]) for(const turned of [0,1]) cliff.patch(5,1,(v,w)=>{
      const a=vault(u,turned ? v : 1-v,1),c=vault(u,turned ? v : 1-v,0)
      return [0,1,2].map(k=>a[k]+(c[k]-a[k])*w) as [number,number,number]
    })
    const piers=Math.round(span/15)
    for(let k=0;k<=piers;k++) {
      const t=at((k+.12*(b.rng()-.5))/piers),[x,y,z]=road(t,5.3+.5*b.rng())
      const w=1.05+.7*b.rng()
      cliff.spur(x,y-3.4,z,w,11.2,w*1.15,.05*(b.rng()-.5),k*1.9+from*31,7)
      b.solid.box(stone,x,y-2,z,1.5*w,9,1.5*w,t*tau)
    }
  }
  // Crags in front of the brink take the way out of sight and give it back.
  for(let i=0;i<9;i++) {
    const t=.35+(turns-.6)*(i+.7*b.rng())/9
    if(galleries.some(([a,c])=>t>a-.03&&t<c+.03)) continue
    const w=2.6+3.4*b.rng(),[x,y,z]=road(t,6.8+w*.9)
    cliff.spur(x,y-7,z,w,11+13*b.rng(),w*(.8+.5*b.rng()),.22*Math.sin(t*tau)*(b.rng()-.3),i*2.3+140,8)
  }

  // The way itself: laid slabs on the terraces, bare rock in the galleries, nothing but rubble
  // where a bed has slid. It is of the mountain's own stone.
  const path=new Parts(),rows=430
  const kept=(t:number)=>!slides.some(([a,c])=>t>a&&t<c)
  const half=(t:number)=>2.75+.85*Math.sin(t*5.3)+.55*Math.sin(t*19+1)+.24*Math.sin(t*83)
  for(let k=0,start=0;k<=rows;k++) {
    const t=turns*k/rows
    if(k<rows&&kept(t)) continue
    if(k-start>2) {
      const a=turns*start/rows,e=turns*(k-1)/rows
      path.add(0x9d9489,grid(k-start,4,(u,v)=>{
        const t=e+(a-e)*u,s=v*2-1,ragged=.10*Math.sin(t*151+2*s)+.07*Math.sin(t*389+s)
        const width=half(t)*Math.min(1,.35+(t-a)*60,.35+(e-t)*60)
        return road(t,s*width*(1+(Math.abs(s)>.9 ? ragged : 0)),.105-.13*Math.abs(s)**5+.018*Math.sin(t*907+3*s))
      }))
    }
    start=k+1
  }
  b.show('winding',path)
  // Dry walls guard the terraces, as far as they still stand.
  const guard=new Parts(),low=new Parts()
  for(const [i,[x,y,w,h]] of ([[-1.7,-.05,2.5,.92],[-.1,-.05,.75,.6],[1.6,-.05,2.7,.86]] as const).entries())
    guard.box([0x8f8579,0xa59b8d,0x7e766d][i%3],x,y,.04*Math.sin(i*5),w,h,.56+.07*Math.sin(i*3.1),.04*Math.sin(i*4))
  for(const [i,[x,w,h]] of ([[-1.8,2.1,.42],[.9,2.7,.52]] as const).entries())
    low.box([0x8f8579,0xa59b8d,0x7e766d][i],x,-.07,.07*Math.sin(i*3),w,h,.6,.08*Math.sin(i*2+1))
  const whole:Matrix4[]=[],broken:Matrix4[]=[]
  for(let t=.06;t<turns-.03;) {
    const r=Math.hypot(...road(t).filter((_,k)=>k!==1)),pace=5.9/(tau*r)
    const stands=Math.sin(t*23+1.4*Math.sin(t*9))+.6*Math.sin(t*61)
    if(kept(t)&&stands>-.55&&!galleries.some(([a,c])=>t>a&&t<c)) {
      const at=(d:number)=>road(t+d,3.75+.35*Math.sin((t+d)*11))
      const [x,y,z]=at(0),p=at(-.004),q=at(.004),yaw=Math.atan2(-(q[2]-p[2]),q[0]-p[0])
      const fall=Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2]))
      const list=stands>.25 ? whole : broken
      list.push(pose(x,y+.04,z,yaw).multiply(new Matrix4().makeRotationZ(fall)))
      b.solid.box(stone,x,y-1,z,5.8,stands>.25 ? 1.95 : 1.4,.6,yaw)
    }
    t+=pace
  }
  b.repeat('guard',guard,whole)
  b.repeat('low-guard',low,broken)
  cliff.emit(b.ctx,'escarpment',8)
  const alcove=shrine(1),steps=[]
  alcove.oval(0x966642,0,1.13,0,.47,.86,.39,6)
  alcove.oval(gold,0,2.03,0,.32,.45,.34,6)
  alcove.post(cap,0,.21,0,.64,.31,.52,8)
  for(let i=0;i<76;i++) {
    const t=turns*(i+1)/76,a=t*tau
    const [x,y,z]=road(t,-6.83)
    const s=.95+.21*b.rng()
    steps.push(pose(x,y,z,a,s))
    b.solid.box(stone,x,y-1.2,z,3*s,4.44*s+1,2.2*s,a)
    if(i%2===0) b.horizon.box(stone,x,y-3,z,3.2,7.4,2.3,a)
  }
  b.repeat('niches',alcove,steps)
  b.join(shrine(1.85/4.44),pose(0,0,0))
  b.solid.box(stone,0,-.35,0,1.32,2.2,.92)
  for(const k of sides) {
    b.floor(stone,k*3.71,-1,8,1.05,6.1,1.53)
    b.box(cap,k*3.71,4.83,8,1.51,.78,1.92)
    b.horizon.box(stone,k*3.71,-2,8,1.44,7.74,1.92)
  }
  b.box(stone,0,5.54,8,9.75,1.33,1.88)
  b.box(cap,0,6.81,8,10.2,.42,2.37)
  b.horizon.box(cap,0,5,8,10,2.1,2.2)
},[[stone],[cap],[gold],[0x563c35]])
