import type { Bake, BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { garden } from '../../flora/index.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { horizon, tau } from '../_kit-coast/form.ts'
import { Body, Stone, pose, sides, type P } from '../_kit-oukranos/stone.ts'
import { boulders, drop, pebbles, pick, scatter, seat, slabs, splinters, stones, type Bed } from '../_kit-rock/rocks.ts'
import { mending } from '../sunset-city/mend.ts'
import { gates, hut, mile, near, pin, port, rain, trail, type Gate } from './plan.ts'

export const inputs=['src/regions/_kit-oukranos/stone.ts','src/regions/_kit-coast/form.ts','src/regions/_kit-rock/rocks.ts','src/regions/sunset-city/mend.ts','src/flora/*.ts','build/world-patches.json']
const rock=0, tooled=1, dry=3, oak=4, reed=5, metal=6, hour=7
const {sin,cos,abs,min}=Math
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const greys=[0xe9e0d2,0xd8cfc4,0xf2e8d8,0xc9c4bd]

// Three or four blocks to a post, one across, one underfoot. The wood has gone, the pins of the hinges are left.
function frame(m:Stone,g:Gate) {
  const r=m.rand,a=g.w/2,t=1.25+.06*g.h,d=1.5
  m.inlay(rock,()=>{
    for(const s of sides) {
      let y=-1.6
      while(y<g.h-.02) {
        const h=min(g.h-y,1.7+1.5*r()),left=g.h-y-h
        const k=left<1.1?g.h-y:h
        m.at(pose(s*(a+t/2+.02),y,0,(r()-.5)*.035),()=>m.slab(greys[Math.floor(r()*4)],(r()-.5)*.05,0,(r()-.5)*.06,t,k-.025,d*(.94+.12*r()),.10))
        y+=k
      }
      // A foot wider than the post, half in the turf.
      m.slab(greys[1],s*(a+t/2+.05),-1.5,0,t+.7,1.85,d+.8,.16)
    }
    const w=2*(a+t)+1.1
    m.at(pose(.12,g.h,0,.012),()=>m.slab(greys[2],0,0,0,w,1.35,d+.35,.14))
    m.at(pose(-.05,g.h+1.35,0,-.02),()=>m.slab(greys[0],0,0,0,w-.9,.55,d+.7,.12))
  })
  m.inlay(tooled,()=>{
    for(const s of sides) for(const f of sides) { m.slab(0xf3e8d2,s*(a-.10),.0,f*.44,.24,g.h,.30,.05); m.slab(0xe7dac2,s*(a+.14),.0,f*(d/2+.02),.34,g.h+.3,.22,.05) }
    for(const f of sides) { m.slab(0xf3e8d2,0,g.h-.24,f*.44,2*a,.25,.30,.05); m.slab(0xe7dac2,0,g.h+.02,f*(d/2+.10),2*a+.9,.36,.26,.05) }
  })
  // The threshold is hollow with feet.
  m.inlay(rock,()=>m.patch(0xe8dcc8,16,6,(u,v)=>{
    const x=(u-.5)*2*(a+.05),z=(.5-v)*(d+.9),k=(1-(2*u-1)**4)*(.35+.65*(1-(2*v-1)**2))
    return [x,.20-.13*k-(v===0||v===1?.45:0),z]
  }))
  m.inlay(metal,()=>{ for(const y of [.16,.5,.84]) { m.rod(0x9b6a38,[-a+.02,g.h*y-.2,.62],[-a+.02,g.h*y+.2,.62],.055,.055,8); m.slab(0x8a5c30,-a-.12,g.h*y-.05,.6,.36,.1,.1,.02) } })
}

export const bake:Bake=async raw=>{
  const ctx:BakeContext=mending(raw),body=new Body(),rng=random('potent and mystical'),plants=garden({...ctx,mesh:(s,o)=>ctx.mesh(s,/grass|meadow|lavender|poppy|iris/.test(s.name)?{...o,repeated:true,cellSize:64}:o)})
  const {sample}=bakedTerrain('build/assets/world')
  const land=(x:number,z:number)=>sample('surface',x+port.origin[0],z+port.origin[2])
  const high=(x:number,z:number)=>land(x,z).height
  const own=(name:string,m:Stone,at:readonly [number,number,number]=[0,0,0])=>{
    ctx.mesh({name,geometry:m.geometry().translate(-at[0],-at[1],-at[2]),position:[...at],ink:0,tone:1},{repeated:true,authored:true})
    ctx.place(name,[pose(...at as [number,number,number])])
  }
  const all=[...gates,rain]

  const frames=new Stone('frames'),hours=new Stone('hours'),spill=new Stone('spill')
  for(const [i,g] of all.entries()) {
    const stand=pose(g.x,g.y,g.z,g.yaw),a=g.w/2,t=1.25+.06*g.h
    frames.at(stand,()=>frame(frames,g))
    // The number of the hour is its green. The chart counts metres from the middle of the sill.
    const c=(0x20<<16)|((20+i*40)<<8)|0x20
    hours.inlay(hour,()=>hours.at(stand,()=>{ hours.face(c,[-a,.02,0],[a,.02,0],[a,g.h,0],[-a,g.h,0]) }))
    for(const s of sides) body.box(s*(a+t/2),-1,0,t+.1,g.h+3,1.7,stand)
    body.box(0,g.h,0,2*a+2*t,1.9,1.8,stand)
    if(g===rain) body.box(0,0,0,2*a,g.h,.12,stand)
    // Its light on the turf, before and behind. It follows the ground a hand above it.
    for(const f of sides) {
      const l=g===rain?9:17
      if(g===rain&&f<0) continue
      spill.patch(c,12,18,(u,v)=>{
        const q=.9+l*v,x=(u-.5)*(g.w*(1+.075*q)+.6),k=f>0?1:-1
        const X=g.x+cos(g.yaw)*x*k+sin(g.yaw)*q*k,Z=g.z-sin(g.yaw)*x*k+cos(g.yaw)*q*k
        return [X,high(X,Z)+.07+.004*q,Z]
      })
    }
  }
  own('frames',frames)
  own('hours',hours)
  own('spill',spill)

  // --- the halt: a cairn on the mapped place, a milestone at the road, a hut below the pass
  const cairn=new Stone('cairn'),bed:Bed={}
  cairn.inlay(dry,()=>cairn.at(pose(pin[0],0,pin[2]),()=>{
    let y=pin[1]-.3
    for(let k=0;k<9;k++) { const r=1.05-.085*k; for(let i=0;i<Math.max(1,7-Math.floor(k*.7));i++) { const n=Math.max(1,7-Math.floor(k*.7)),b=i*tau/n+k*.6; cairn.at(pose((n>1?r*.62:0)*sin(b),y,(n>1?r*.62:0)*cos(b),b+(cairn.rand()-.5)*.4),()=>cairn.slab(greys[(i+k)%4],0,0,0,r*.95,.25,r*.72,.07)) } y+=.235 }
    cairn.at(pose(.05,y-.02,0,.3),()=>cairn.slab(greys[2],0,0,0,.34,.85,.26,.08))
  }))
  body.post(pin[0],pin[1],pin[2],1,2)
  own('cairn',cairn,pin)
  const stone=new Stone('milestone'),my=high(mile.x,mile.z)
  stone.at(pose(mile.x,my,mile.z,.5),()=>{
    stone.inlay(rock,()=>{
      stone.slab(greys[2],0,-.5,0,.86,2.3,.5,.12); stone.slab(greys[1],0,-.4,0,1.5,.62,1.1,.12)
      // Five doorframes are cut into it, the fourth is struck out. No figure and no letter.
    })
    stone.inlay(tooled,()=>{ for(let i=0;i<5;i++) { const x=-.27+i*.135; for(const s of sides) stone.slab(0xbcae98,x+s*.036,.86,.252,.014,.30,.012,.003); stone.slab(0xbcae98,x,1.16,.252,.10,.016,.012,.003) } })
  })
  body.box(0,-.5,0,1.2,2.2,.8,pose(mile.x,my,mile.z,.5))
  const house=new Stone('hut')
  house.at(pose(hut.x,hut.y,hut.z,hut.yaw),()=>{
    const wall=(R:number,r:number,h:number)=>{
      // An oval of dry stone with a gap for the door.
      const gap=.24
      const at=(v:number,o:number,y:number):P=>{ const a=mix(gap,tau-gap,v); return [(R+o)*sin(a),y,(r+o)*cos(a)] }
      house.inlay(dry,()=>{
        house.patch(0xe0d6c6,26,4,(u,v)=>at(u,.05*sin(u*61+v*9)-.16*v,mix(-.8,h,v)))
        house.patch(0xb9ae9e,26,2,(u,v)=>at(1-u,-.62,mix(-.2,h,v)))
        house.patch(0xe0d6c6,26,1,(u,v)=>at(u,mix(-.16,-.62,v),h))
      })
    }
    wall(3.7,2.9,2.25)
    house.inlay(rock,()=>{ for(const s of sides) house.slab(greys[0],s*.78,-.3,2.62,.42,2.7,.78,.07); house.slab(greys[2],0,2.36,2.62,2.3,.38,.9,.09); house.slab(greys[1],0,-.12,3.0,1.5,.2,.9,.06) })
    house.inlay(reed,()=>{
      const line=[[1.92,1.20],[2.14,1.24],[3.0,.90],[4.15,.44],[4.9,.13],[5.06,.0]]
      house.patch(0xf0ead8,line.length-1,28,(u,v)=>{ const [y,k]=line[Math.round(u*(line.length-1))],a=v*tau; return [3.9*k*sin(a),y+(.05*sin(a*9)+.05*sin(a*23))*k,-3.1*k*cos(a)] },.4)
      house.patch(0xb0a890,1,28,(u,v)=>{ const a=v*tau,k=mix(.8,1.16,u); return [3.9*k*sin(a),2.06,3.1*k*cos(a)] })
    })
    house.inlay(oak,()=>{ house.slab(0x7a5636,.36,0,2.35,.1,2.2,.1,.02); for(const y of [.4,1.3]) house.slab(0x8a6240,-.05,y,2.3,.8,.12,.08,.02); for(let i=0;i<4;i++) house.slab(0x99714a,-.4+i*.2,.05,2.36,.18,2.15,.05,.01); house.slab(0x99714a,2.3,.42,3.4,1.7,.09,.42,.02); for(const s of sides) house.slab(0x7a5636,2.3+s*.65,-.2,3.4,.1,.64,.32,.02) })
    house.inlay(rock,()=>house.slab(greys[1],-2.2,2.4,-.7,.8,2.6,.8,.1))
  })
  for(let i=0;i<16;i++) { const a=i*tau/16; if(cos(a)>.93) continue; body.box(3.4*sin(a),-.6,2.6*cos(a),1.5,3,.7,pose(hut.x,hut.y,hut.z,hut.yaw)) }
  body.box(0,0,0,4.6,2.6,3.4,pose(hut.x,hut.y,hut.z,hut.yaw))
  own('hut',house)
  // The fold where the goats spend the night.
  for(let i=0;i<30;i++) { const a=i*tau/30; if(abs(a-.6)<.25) continue; const x=hut.x-14+7*sin(a),z=hut.z+6+5.6*cos(a); for(let k=0;k<3;k++) { const n=pick(stones,rng); drop(bed,n,seat(n,x+(rng()-.5)*.6,high(x,z)+k*.36,z+(rng()-.5)*.5,.42-.06*k,rng)) } }

  // --- stones: they lie thickest under the crest and round the feet of the frames
  const place=(names:readonly (typeof boulders)[number][],x:number,z:number,r:number)=>{ const n=pick(names,rng),s=land(x,z); drop(bed,n,seat(n,x,s.height,z,r,rng,s.normal)) }
  for(const g of all) for(let i=0;i<34;i++) { const a=rng()*tau,d=4.6+rng()**2*9; const x=g.x+d*sin(a),z=g.z+d*cos(a); if(near(x,z).distance<2.4||g===rain&&(x-g.x)*sin(g.yaw)+(z-g.z)*cos(g.yaw)>0) continue; place(i<3?boulders:i<12?stones:pebbles,x,z,i<3?.6+.7*rng():i<12?.2+.25*rng():.05+.09*rng()) }
  for(let i=0;i<1200;i++) {
    const x=mix(-190,225,rng()),z=mix(-355,300,rng()),d=near(x,z).distance
    if(d>70||d<2.2||rng()<d/90) continue
    // Nothing lies on the way from the cairn to the hut, nor before the glass.
    const t=Math.max(0,Math.min(1,((x-pin[0])*(hut.x-pin[0])+(z-pin[2])*(hut.z-pin[2]))/Math.hypot(hut.x-pin[0],hut.z-pin[2])**2))
    if(Math.hypot(x-mix(pin[0],hut.x,t),z-mix(pin[2],hut.z,t))<5||Math.hypot(x-rain.x,z-rain.z)<12) continue
    const s=land(x,z),steep=1-s.normal[1]
    if(rng()>.16+2.2*steep) continue
    const k=rng()
    place(k<.05?boulders:k<.09?slabs:k<.12?splinters:k<.42?stones:pebbles,x,z,k<.05?.5+1.5*rng()**2:k<.12?.5+.7*rng():k<.42?.18+.3*rng():.05+.1*rng())
  }
  scatter(ctx,bed,{prefix:'hill-',cellSize:128})

  // --- what grows along the way
  const grow=(kind:Parameters<typeof plants.add>[0],x:number,z:number,k:number)=>plants.add(kind,x,high(x,z)-.06,z,rng()*tau,k)
  for(const [node,side,kind,k] of [[8,-10,'magnolia-tree',1.25],[27,-10,'gold-ginkgo',1.2],[31,-9,'magnolia-tree',1.3],[34,8,'gold-ginkgo',1.5],[37,-7,'magnolia-tree',1.2],[40,8,'gold-ginkgo',1.3],[43,-8,'magnolia-tree',1.25]] as const) {
    const [x,z]=trail[node],[u,v]=trail[node+1],l=Math.hypot(u-x,v-z)
    grow(kind,x+(v-z)/l*side,z-(u-x)/l*side,k)
  }
  for(let i=0;i<420;i++) {
    const x=mix(-190,225,rng()),z=mix(-355,300,rng()),d=near(x,z).distance,s=land(x,z)
    if(d<34||s.normal[1]<.78||all.some(g=>Math.hypot(g.x-x,g.z-z)<17)||Math.hypot(x-hut.x,z-hut.z)<9) continue
    if(rng()<.16) grow((['magnolia-tree','gold-ginkgo','gold-ginkgo'] as const)[Math.floor(rng()*3)],x,z,.7+.7*rng())
  }
  for(let i=0;i<800;i++) {
    const node=Math.floor(rng()*(trail.length-1)),[x,z]=trail[node],[u,v]=trail[node+1],t=rng(),l=Math.hypot(u-x,v-z),o=(rng()<.5?-1:1)*(1.9+rng()**1.6*8)
    const X=mix(x,u,t)+(v-z)/l*o,Z=mix(z,v,t)-(u-x)/l*o
    const patch=sin(X*.19)*sin(Z*.23+1)
    grow(patch>.35?'lavender':patch<-.4?'poppy':rng()<.62?'grass':rng()<.6?'meadow':'iris',X,Z,.5+.4*rng())
  }
  plants.bake()
  body.bake(ctx)
  const far=new Stone('far frames')
  for(const g of all) far.at(pose(g.x,g.y,g.z,g.yaw),()=>{ const t=1.25+.06*g.h; for(const s of sides) far.box(0xb8aca0,s*(g.w/2+t/2),-1,0,t,g.h+1,1.5); far.box(0xc8bcae,0,g.h,0,g.w+2*t+1,1.9,1.8) })
  horizon(ctx,far)
}
