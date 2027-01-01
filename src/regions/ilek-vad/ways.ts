import { at, half, Stone, type P, type Paint } from '../_kit-baharna/stone.ts'
import { arcade, arch, column, floor, gilt, lead, type Palace, pearl, sides, slate, wall } from './masonry.ts'
import { bridge, fork, incline, pier, rim } from './plan.ts'

function wedge(t:Palace,m:Stone,col:Paint,x:number,w:number,a:number,b:number,h:number,k:number,depth:number) {
  const row=(u:number):P[]=>[[x-w/2,k+u,b],[x+w/2,k+u,b],[x+w/2,h+u,a],[x-w/2,h+u,a]]
  const top=row(0),low=row(-depth)
  m.band(col,low,top)
  if(m===t.far) return
  t.body.fan(top)
  t.body.fan(low.toReversed())
  for(let i=0;i<4;i++) t.body.quad(top[i],top[(i+1)%4],low[(i+1)%4],low[i])
}

function spine(t:Palace) {
  const m=t.stone
  const a=(z:number)=>z<=337?incline(z):rim-.075
  // Retain the quay's centreline and heel contact, envelop its exposed piles in a viaduct.
  for(const [z,end] of [[7,337],[337,346],[346,372]]) {
    if(z===7) {
      // The centre plank already has its own slope contact in the traveller controller.
      m.quad(slate,[-2.48,a(z)+.024,z],[-2.48,a(end)+.024,end],[2.48,a(end)+.024,end],[2.48,a(z)+.024,z])
      for(const side of sides) wedge(t,m,slate,side*3.82,2.76,z,end,a(z)+.074,a(end)+.074,1.29)
    } else wedge(t,m,slate,0,10.4,z,end,a(z)+.095,a(end)+.095,1.29)
    for(const s of sides) {
      wedge(t,m,lead,s*4.95,.92,z,end,a(z)+.196,a(end)+.196,2.47)
      wedge(t,m,gilt,s*3.85,.26,z,end,a(z)+.12,a(end)+.12,.12)
    }
    wedge(t,t.far,lead,0,11,z,end,a(z),a(end),4)
  }
  for(const s of sides) {
    for(let z=13;z<371;z+=14) {
      if(z===27 && s<0) continue
      const y=a(z)
      t.lamp(4.92*s,y+.19,z,1.06)
    }
    for(const z of [131,174,215,273,309,337]) {
      const y=a(z),x=s*8.67
      m.lathe(column,x,z,[[-25,4.65],[y-6,2.5],[y-.4,3.68],[y+1,3.55],[y+2.6,2],[y+14,1.79],[y+15,2.46]],10)
      t.slab(m,lead,x,y-2,z,5.2,3.1,5)
      m.box(column,x,y+14,z,3.8,15.5,4)
      t.lamp(s*6.88,y+1.09,z-2,1.61)
      m.box(lead,x,y+29.5,z,5.62,.94,5)
    }
  }
  for(const z of [131,174,215,273,309,337])
    arch(m,at(0,a(z),z),6.85,14,12.7,29.5,4,wall,.84,14)
  // Rake the tops of the piers with the quay. Even half a bay of level
  // masonry would rise through this steep road on its seaward side.
  function support(z:number,end:number,foot:number,w:number) {
    const row=(a:number,b:number):P[]=>[[-w,b,end],[w,b,end],[w,a,z],[-w,a,z]]
    m.band(column,row(foot,foot),row(a(z)-1.06,a(end)-1.06))
  }
  for(let i=0;i<=11;i++) {
    const z=34+i*28,y=a(z)-1.22
    support(z-3,z+3,-29,4)
    if(i===11) break
    const f=at(0,0,z+14,half)
    arch(m,f,11,y-18,14,y,7.99,column,1.1)
    support(z+3,z+25,y-.06,3.98)
  }
  // Only this last shallow stretch of the quay comes flush with the brow.
  for(const s of sides) t.slab(m,floor,s*7.6,216,352,5.2,6,40)
  arcade(t,m,0,rim,364,0,1,19.8,27,5)
}

function waterSteps(t:Palace) {
  const m=t.stone
  const y=incline(fork)+.12
  t.slab(m,floor,-8.61,y-2,fork,7,2,8)
  const rise=(y-pier)/63
  let x=-12.11
  for(let j=0;j<3;j++) {
    for(let i=0;i<21;i++) {
      const h=y-rise*(21*j+i+1)
      t.slab(m,i%7?floor:pearl,x-.235,h-2,fork,.47,2,7.8)
      x-=.47
    }
    const d=j===2 ? 52+x : 3
    const h=y-rise*(j+1)*21
    t.slab(m,slate,x-d/2,-22,fork,d,h+22,8.32)
    for(const s of sides) t.lamp(x-d/2,h,fork+s*3.5)
    x-=d
  }
  t.slab(m,column,-9,-23,fork,5.89,y+22,6.7)
  for(let j=0;j<7;j++) {
    const x=-52-j*26
    t.slab(m,lead,x,-23,fork,3.8,bridge(x)+22.23,7.5)
    const a=x-13,h=Math.min(bridge(x),bridge(x-26))-1.1
    arch(m,at(a,0,fork),11.1,h-12,10.76,h,7.42,column,.68)
    for(const s of sides) {
      t.lamp(x,bridge(x),fork+s*3.42,1.1)
      const along=(u:number,k:number):P=>[x-u,bridge(x-u)+k,fork+s*3.5]
      for(let i=0;i<4;i++) {
        const u=i*6.5,v=u+6.5
        m.quad(lead,along(u,-.7),along(v,-.7),[x-v,h-.3,fork+s*3.5],[x-u,h-.3,fork+s*3.5])
      }
    }
    for(let i=0;i<4;i++) {
      const u=x-i*6.5,v=u-6.5
      const row=(k:number):P[]=>[[v,bridge(v)+k,fork+4],[u,bridge(u)+k,fork+4],[u,bridge(u)+k,fork-4],[v,bridge(v)+k,fork-4]]
      m.band(floor,row(-1),row(0))
      t.body.fan(row(0))
    }
  }
  t.slab(m,slate,-234.5,pier-1.1,fork,1,1.1,8)
  for(const x of [-130,-104]) {
    const y=bridge(x)
    for(const s of sides) {
      const z=fork+s*5.52
      m.lathe(lead,x,z,[[-25,2.6],[y,1.85],[y+1,1.94],[y+2,1.12],[y+12,1.09],[y+13,1.82]],8)
      m.lathe(gilt,x,z,[[y+11.4,1.26],[y+11.65,1.42],[y+12,1.38]],8)
    }
    arch(m,at(x,y,fork,half),4.48,11.8,6.19,19,2.7,wall,.68)
    m.box(lead,x,y+19,fork,3.12,.7,14.2)
  }
}

export function roads(t:Palace) {
  spine(t)
  waterSteps(t)
}
