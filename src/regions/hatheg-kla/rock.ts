import type { Matrix4 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { collider, Paint, pose, tau } from './paint.ts'
import { boulders, drop, pebbles, pick, scatter, seat, slabs, splinters, stones, type Bed as Rocks } from '../_kit-rock/rocks.ts'
import { foot, ledge, length, roadPoint } from './plan.ts'

const slate=[0x908698,0xb1a5a4,0x968c99,0xbec2d2,0xdac3a9]
const ice=[0xabc6e5,0xb6cbde,0xd7e4f1,0xe7f7ff,0xfff4e3]
export function spire(seed:string,frozen=false) {
  const g=new Paint(),rng=random(seed),n=7
  const tint=frozen?ice:slate
  const rings=[[-2,.03],[.02,1.14],[.33,.74],[.39,.84],[.67,.57],[.74,.66],[.97,.36]]
  const sides=Array.from({length:n},(_,i)=>{
    const a=(i+rng()*.36)*tau/n,r=.74+rng()*.39
    return {x:r*Math.sin(a),z:r*Math.cos(a),k:.82+rng()*.32}
  })
  const rows=rings.map(([h,w])=>{
    const lean=Math.max(0,h)
    return sides.map(({x,z}):Vec3=>[
      x*(w+.09*rng())+lean*.17,h+.124*x+.167*z+.03*rng(),z*(w+.07*rng())-.1*lean,
    ])
  })
  for(let i=0;i<n;i++) {
    const j=(i+1)%n
    for(let k=0;k<rings.length-1;k++){
      const a=rows[k],b=rows[k+1],rgb=tint[[0,1,0,2,1,3][k]]
      g.quad(a[i],a[j],b[j],b[i],rgb,sides[i].k*(.88+.26*rng()))
    }
    g.tri(rows[6][i],rows[6][j],[.17,1.09,-.18],tint[4],.88+.23*rng())
    g.tri(rows[0][j],rows[0][i],[0,-2.3,0],tint[0])
  }
  return g
}

export function shard(seed:string) {
  const rng=random(seed),g=new Paint()
  const edge=Array.from({length:5},(_,i):Vec3=>{
    const a=(i+rng()*.36)*tau/5,r=.61+.58*rng()
    return [r*Math.sin(a),.18*rng(),r*Math.cos(a)]
  })
  const top=([x,,z]:Vec3):Vec3=>[x*.53+.13,.55+.19*x-.32*z,z*.45-.18]
  for(let i=0;i<5;i++) {
    const a=edge[i],b=edge[(i+1)%5]
    g.quad(a,b,top(b),top(a),slate[i],.84+.34*rng())
    g.tri(top(a),top(b),[.17,.68,-.14],slate[4],.88)
    g.tri(b,a,[.11,-1.84,.07],0x676379)
  }
  return g
}

type Bed=(x:number,z:number)=>number
// The long axis of each buttress falls away from the summit. The chisel
// beds continue across the flutes, but each flute breaks at a different lip.
function ridges(ctx:BakeContext,bed:Bed) {
  const rng=random('silent temple'),g=new Paint()
  for(let i=0;i<71;i++){
    const a=i*2.4+.27*rng(),s=Math.sin(a),c=Math.cos(a),r=86+rng()**1.21*393
    const w=19+36*rng(),l=w*(1.15+rng()*.79)
    const at=(u:number,v:number,y:number):Vec3=>[s*(r+v)+c*u,y,c*(r+v)-s*u]
    const [x,,z]=at(0,0,0),y=bed(x,z)
    if(ledge(x,z).d<l*1.3+12 || y<125 || Math.hypot(x+400,z+414)<l+58) continue
    const top=Math.min(915-rng()*37,y+58+109*rng())
    const count=15
    const flutes=Array.from({length:count},(_,j)=>{
      const b=tau*(j+rng()*.34)/count
      const radius=.67+rng()*.44
      const u=w*Math.sin(b)*radius,v=l*Math.cos(b)*radius
      const [a,,b0]=at(u,v,0)
      return {u,v,h:Math.min(top-24,bed(a,b0)),tone:.62+rng()*.53}
    })
    const rings=[[-.36,1.03],[.05,1],[.31,.89],[.35,.99],[.51,.78],[.64,.69],[.69,.74],[.88,.56],[1,.35]]
    const rows=rings.map(([k,width])=>flutes.map(({u,v,h})=>{
      const t=.88*width+.19*rng()
      const lip=top-21-.38*u-.66*v+7*rng()
      const level=k<0?h-1.32*l:h+(lip-h)*k
      return at(u*t+.16*k*w,v*t-.31*l*k,Math.min(925,level))
    }))
    for(let j=0;j<count;j++){
      const b=(j+1)%count
      for(let k=0;k<rows.length-1;k++){
        const f=rows[k],t=rows[k+1]
        const colour=[0x8c858a,0xbab0a1,0x837e86,0xcdc4bd,0xb6b3b6,0xa79895,0xd9d1be,0xd9e0ea][k]
        g.quad(f[j],f[b],t[b],t[j],colour,flutes[j].tone)
      }
      const cap=rows.at(-1)!
      g.tri(cap[j],cap[b],at(.13*w,-.34*l,top),top>735?0xfcf7ed:0xdad0b9)
    }
  }
  g.authored(ctx,'flutes',16)
  ctx.collider('flutes',g.geometry(16).scale(16,16,16))
}

export function outcrops(ctx:BakeContext,bed:Bed) {
  const rng=random('scree / Sansu')
  ridges(ctx,bed)
  const blue:Matrix4[]=[],teeth:Rocks={}
  for(let m=foot;m<length-51;m+=7+rng()*18) {
    const [x,,z]=roadPoint(m),[x1,,z1]=roadPoint(m+1)
    const a=Math.atan2(x1-x,z1-z),sign=rng()<.8?-1:1
    const width=1.4+6.6*rng(),d=sign*(8+width*1.4+6*rng())
    for(let k=0;k<4;k++) {
      const u=x+d*Math.cos(a)+k*1.4*Math.sin(a),v=z-d*Math.sin(a)+k*1.4*Math.cos(a)
      const y=bed(u,v),w=width/(1+k*.26),h=(1.19+rng()*3.1)*w
      if(ledge(u,v).d<1.85*w+4.8 || y+h>938) continue
      if(y>676 && rng()>.22) blue.push(pose(u,y-.7,v,a+.37*rng(),w,h,w*.79))
      else {
        const name=pick(k<2?splinters:boulders,rng)
        drop(teeth,name,seat(name,u,y,v,w*(k<2?1.3:.8),rng))
      }
    }
  }
  for(let j=0;j<15;j++) {
    const a=.93+rng()*1.22,r=28+18*rng()
    blue.push(pose(r*Math.sin(a),bed(r*Math.sin(a),r*Math.cos(a))-1,r*Math.cos(a),a,1+rng()*2,2+9*rng(),2))
  }
  scatter(ctx,teeth,{prefix:'chimneys-',tint:.74,cellSize:230})
  const stone=spire('seracs',true)
  stone.instances(ctx,'seracs',blue,165)
  collider(ctx,'seracs',stone.geometry(),blue)
}

// Alluvium in fans across the heel of each cliff. Slabs and blocks lie where they
// broke off, small stones run along both edges of the trail and seldom upon it.
export function rubble(ctx:BakeContext,bed:Bed,start:number,end:number,keep=(_x:number,_z:number,_w:number)=>true) {
  const rng=random('moraine / '+start)
  const beds={scree:{},shale:{},erratics:{}} as Record<'scree'|'shale'|'erratics',Rocks>
  const slope=(x:number,z:number)=>{
    const a=bed(x-1,z)-bed(x+1,z),b=bed(x,z-1)-bed(x,z+1),d=Math.hypot(a,2,b)
    return [a/d,2/d,b/d]
  }
  for(let m=start;m<end;m+=.24) {
    const [x,,z]=roadPoint(m),[u,,v]=roadPoint(m+1)
    const yaw=Math.atan2(u-x,v-z)
    const side=rng()>.5?1:-1
    const fan=.68+.31*Math.cos(.054*m)
    for(let j=0;j<6;j++) {
      const d=side*(j===0?3.4*Math.sqrt(rng()):2.6+53*fan*rng()**2)
      const a=x+d*Math.cos(yaw),b=z-d*Math.sin(yaw)
      const w=j===0?.035+.10*rng()**2:Math.min(.10+(Math.abs(d)-2.2)*.25,.07+1.9*rng()**5)
      if(ledge(a,b).d<3.23 && w>.16) continue
      const [batch,list]=w<.19?[beds.scree,pebbles] as const:w<.62?[beds.shale,rng()<.7?stones:slabs] as const:
        [beds.erratics,rng()<.62?boulders:slabs] as const
      const name=pick(list,rng)
      const rock=seat(name,a,bed(a,b),b,w,rng,slope(a,b))
      if(keep(a,b,w)) drop(batch,name,rock)
    }
  }
  for(const [prefix,batch] of Object.entries(beds))
    scatter(ctx,batch,{prefix:prefix+'-',tint:.66,cellSize:prefix==='scree'?34:prefix==='shale'?62:130,solid:.62})
}
