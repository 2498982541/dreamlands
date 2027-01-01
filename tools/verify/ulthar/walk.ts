import assert from 'node:assert/strict'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import { edge, ground, paving, places, streets } from '../../../src/regions/ulthar/plan.ts'
import { inn, settle } from '../../../src/regions/ulthar/town.ts'
import { seat } from '../../../src/regions/ulthar/inn.ts'
import { site } from '../../../src/regions/ulthar/site.ts'
import { tower } from '../../../src/regions/_kit-ulthar/temple.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { Vector3 } from 'three'
import { balcony, tour, ways, type Way } from './ways.ts'
import { start } from '../routes/slice.ts'


// Walks with the player's own simulation, pushing straight on to the next corner.
function follow(name:string,way:Way,expect?:(x:number,y:number,z:number)=>void) {
  const [x0,z0,y0]=way[0], from=localToFrame(site,[x0,(y0 ?? ground(x0,z0))+.4,z0])
  const sim=start(from), input=new Controls(), p=sim.position
  for(let i=0;i<30;i++) sim.step(input)
  let ticks=0, low=Infinity, high=-Infinity
  for(const [x,z] of way.slice(1)) {
    const [gx,,gz]=localToFrame(site,[x,0,z])
    let best=Infinity,stuck=0
    for(;;) {
      const dx=gx-p.x,dz=gz-p.z,d=Math.hypot(dx,dz)
      if(d<.3) break
      if(d<best-.02) { best=d; stuck=0 }
      const [u,h,v]=frameToLocal(site,p.toArray())
      if(++stuck>90) throw Error(name+' blocked at '+[u,h,v].map(q=>q.toFixed(2))+' going to '+[x,z].map(q=>q.toFixed(1)))
      input.right=dx/d
      input.forward=-dz/d
      sim.step(input)
      ticks++
      low=Math.min(low,h)
      high=Math.max(high,h)
      assert.equal(sim.mode,'walk',name+' '+sim.mode)
      assert.ok(sim.frame==='surface')
      expect?.(u,h,v)
    }
  }
  console.log(name.padEnd(22),(ticks/60).toFixed(0).padStart(4),'s ',low.toFixed(1),'to',high.toFixed(1),'m')
  return frameToLocal(site,p.toArray())
}
const both=(name:string,way:Way,expect?:(x:number,y:number,z:number)=>void)=>{
  const end=follow(name,way,expect)
  follow(name+' back',[[...way.at(-1)!.slice(0,2),end[1]],...way.slice(0,-1).reverse()],expect)
}

export function walk(only?:string) {
  if(only==='yards') return yards()
  const paved=(x:number,y:number,z:number)=>{ if(edge(x,z)<-3 && paving(x,z)<-.5) assert.ok(Math.abs(y-ground(x,z))<1.2,'off the paving at '+[x,y,z].map(q=>q.toFixed(1))) }
  for(const [name,way] of Object.entries(ways)) both(name,way,streets.some(s=>s.name===name)?paved:undefined)
  both('balcony of the inn',balcony,(x,y,z)=>{
    const q=new Vector3(x,0,z).applyMatrix4(seat.clone().invert())
    if(q.z<-8.3) assert.ok(Math.abs(y-inn.y)<.2,'fell from the balcony '+y)
  })
  const end=follow('temple stair',tour)
  assert.ok(Math.abs(end[1]-places[1][3]-tower.floor)<.3,'the shrine lies at '+end[1])
  follow('temple stair back',[[...tour.at(-1)!,end[1]],...tour.slice(0,-1).reverse()])

  yards()
}

// Whoever lands behind a wall finds a way out on foot: spread back from the paving over every spot where one can stand.
function yards() {
  const e=.5, x0=-84,z0=-72,w=400,d=412, {contact}=start(localToFrame(site,[0,ground(0,0)+.3,0])).world
  const height=new Float32Array(w*d).fill(NaN), out=new Uint8Array(w*d), queue:number[]=[], p=new Vector3()
  // Nobody gets into the closed houses, only through their passages.
  const houses=settle(), rooms=(x:number,z:number)=>houses.some(h=>{
    const c=Math.cos(h.yaw),s=Math.sin(h.yaw),u=x-h.x,v=z-h.z,a=u*c-v*s,b=u*s+v*c
    return Math.abs(a)<h.w/2+.1&&b<.1&&b>-h.d-.1&&!(h.pend&&Math.abs(a-(h.pend===2?0:h.pend*(h.w/2-1.15)))<.75)
  })
  for(let i=0;i<w*d;i++) {
    const x=x0+i%w*e,z=z0+Math.floor(i/w)*e
    if(edge(x,z)>3 || rooms(x,z)) continue
    p.set(...localToFrame(site,[x,ground(x,z)+.35,z]))
    const y=contact.support('surface',p)
    p.y=y+.02
    if(Math.abs(y-site.origin[1]-ground(x,z))>1 || !contact.clear('surface',p)) continue
    height[i]=y
    if(paving(x,z)<-.6||edge(x,z)>2) { out[i]=1; queue.push(i) }
  }
  for(const i of queue) for(const j of [i-1,i+1,i-w,i+w]) {
    if(out[j] || !(height[i]-height[j]<.95)) continue
    out[j]=1
    queue.push(j)
  }
  const reached=out.slice(), sim=start(p.toArray()), input=new Controls()
  // The grid is coarse for a slit: there the player's own simulation has to feel for the way.
  function escapes(a:number) {
    const from=localToFrame(site,[x0+a%w*e,0,z0+Math.floor(a/w)*e])
    for(let k=0;k<24;k++) {
      sim.position.set(from[0],height[a]+.02,from[2])
      sim.velocity.setScalar(0)
      input.right=Math.sin(k*Math.PI/12)
      input.forward=Math.cos(k*Math.PI/12)
      for(let t=0;t<420;t++) sim.step(input)
      const [x,,z]=frameToLocal(site,sim.position.toArray())
      if(reached[Math.round((z-z0)/e)*w+Math.round((x-x0)/e)]) return true
    }
    return false
  }
  const lost:number[][]=[]
  for(let i=0;i<w*d;i++) if(!Number.isNaN(height[i])&&!out[i]) {
    const patch=[i]
    out[i]=1
    for(const a of patch) for(const j of [a-1,a+1,a-w,a+w]) if(!out[j]&&!Number.isNaN(height[j])) { out[j]=1; patch.push(j) }
    // Only from above can one come into a closed yard, and not where the eaves meet over it.
    const fallen=patch.filter(a=>{
      const x=x0+a%w*e,z=z0+Math.floor(a/w)*e
      for(let up=2;up<17;up+=1.5) if(!contact.clear('surface',p.set(...localToFrame(site,[x,0,z])).setY(height[a]+up))) return false
      return true
    })
    if(fallen.length&&!patch.some(escapes)) lost.push(patch)
  }
  const list=lost.sort((a,b)=>b.length-a.length).map(q=>{
    const mid=q[q.length>>1]
    return `${(q.length*e*e).toFixed(1)} m2 at ${x0+mid%w*e},${z0+Math.floor(mid/w)*e}`
  })
  console.log(queue.length*e*e,'m2 in reach,',list.length,'pockets',list.join('  '))
  assert.equal(list.length,0,'pockets')
}
