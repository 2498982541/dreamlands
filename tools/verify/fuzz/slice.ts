import assert from 'node:assert/strict'
import { Triangle, Vector3 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { random } from '../../../src/core/random.ts'
import { port } from '../../../src/regions/celephais/plan.ts'
import { origin, point } from '../../../src/regions/onyx-path/track.ts'
import { site } from '../../../src/regions/serannian/site.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, dt, type Simulation } from '../../../src/travel/simulation.ts'
import { reload, solids, start, step, terrain } from '../routes/slice.ts'

const sky=(x:number,y:number,z:number)=>localToFrame(site,[x,y,z])
const city=(x:number,y:number,z:number)=>localToFrame(port,[x,y,z])

function pockets() {
  for(const [x,z] of [[1038.5,1726.5],[1072.8,1747.1]]) {
    const sim=start([x,5.2,z])
    sim.yaw=Math.PI
    let landings=0
    for(let i=0;i<540;i++) {
      const waiting=!!sim.snapshot().shore
      step(sim,{forward:1})
      if (waiting && sim.authority==='player') {
        landings++
        assert.equal(sim.position.y,5,'under the harbour paving')
      }
    }
    assert.ok(landings && sim.frame==='surface' && !sim.world.contact.enclosed(sim.frame,sim.position,false,true))
  }
  for (const p of [[1051.1,3.4,1738.4],[1065.8,3.4,1746.2]] as const) {
    for (const [forward,right] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const sim=reload(start(p))
      step(sim,{forward,right},120)
      assert.ok(sim.frame==='surface' && sim.position.distanceTo(new Vector3(...p))>.5,'wedged at '+p)
    }
  }
  console.log('Both harbour falls, rescues and saved pockets passed')
}

// Cancel shared edges of the actual baked floor triangles, including stair slopes,
// rail tops and gangways. Sweep every remaining edge end to end with overlapping capsules.
function edges() {
  const town=solids.find(s=>s.id===site.id)!
  const contact=new Contact(terrain,[town])
  const edges=new Map<string,Vector3[]>()
  const normal=new Vector3()
  for(const {geometry} of town.colliders) {
    const pos=geometry.attributes.position
    for(let i=0;i<pos.count;i+=3) {
      const tri=[0,1,2].map(j=>new Vector3().fromBufferAttribute(pos,i+j))
      if (Triangle.getNormal(tri[0],tri[1],tri[2],normal).y<=.65) continue
      for(let j=0;j<3;j++) {
        const a=tri[j],b=tri[(j+1)%3]
        const key=[a.toArray().join(),b.toArray().join()].sort().join('/')
        if (!edges.delete(key)) edges.set(key,[a,b])
      }
    }
  }
  const p=new Vector3(), v=new Vector3(), side=new Vector3()
  let sweeps=0, accessible=0
  const foot=new Vector3(), townOrigin=new Vector3(...site.origin)
  for(const [a,b] of edges.values()) {
    const n=Math.ceil(a.distanceTo(b)/.25)
    const before=sweeps
    side.set(a.z-b.z,0,b.x-a.x).normalize()
    for(let j=0;j<=n;j++) {
      let inset=.025
      for(;inset<1.4;inset+=.2) {
        p.lerpVectors(a,b,j/n).add(townOrigin).addScaledVector(side,-inset)
        const y=contact.floor('surface',p,.5,.5)
        if(Math.abs(y-p.y)>.25) continue
        p.y=y
        if(contact.clear('surface',p)) break
      }
      if (inset>=1.4) continue
      foot.copy(p)
      for(const angle of [-1.2,-.65,0,.65,1.2]) {
        p.copy(foot)
        const c=7.8*Math.cos(angle),s=7.8*Math.sin(angle)
        contact.grounded=true
        for(let t=0;t<3+inset/(c*dt);t++) {
          v.set(side.x*c-side.z*s,-9.81*dt,side.z*c+side.x*s)
          contact.move('surface',p,v,dt,false,true)
          if(contact.floor('surface',p,.5,.5)<p.y-.5) throw Error('unsupported at '+p.toArray()+' on '+a.toArray()+' to '+b.toArray())
        }
        sweeps++
      }
    }
    if (sweeps>before) accessible++
  }
  assert.equal(accessible,edges.size,'unreached Serannian edges')
  assert.ok(sweeps>100000)
  const sim=start([247,8024,-121])
  step(sim,{forward:1},898)
  sim.yaw=Math.PI/4
  step(sim,{forward:1},660)
  assert.equal(sim.position.y,8024)
  sim.settings.travel.free=true
  step(sim,{forward:1,rise:.5},120)
  assert.ok(sim.position.z<-195 && sim.position.y>8025)
  console.log(edges.size,'baked edges,',accessible,'accessible,',sweeps,'sweeps, wind court and deliberate flight passed')
}

function field(x:number,z:number):Vec3 {
  return [x,terrain.sample('surface',x,z).height,z]
}

function walks(name:string,starts:Vec3[]) {
  const rng=random('footing/'+name)
  const c=new Controls(), anchor=new Vector3()
  let falls=0,rescues=0,ticks=0,legs=0,probes=0
  function escape(sim:Simulation) {
    probes++
    anchor.copy(sim.position)
    const turn=rng()*Math.PI*2
    for(let i=0;i<4;i++) {
      const probe=reload(sim)
      probe.yaw=turn+i*Math.PI/2
      for(let t=0;t<120;t++) {
        probe.step(c)
        if(probe.mode==='waking') assert.equal(name,'quarry','unexpected wake '+name)
        if(probe.position.distanceToSquared(anchor)>.25) return probe
      }
    }
    throw Error(name+' could not leave '+anchor.toArray()+' for two seconds at leg '+legs)
  }
  for(let i=0;i<100;i++) {
    let sim=start(starts[i%starts.length])
    for(let j=0;j<36;j++) {
      const p=sim.position
      legs++
      c.forward=1
      c.sprint=rng()<.52
      sim.yaw=rng()*Math.PI*2
      const duration=36+Math.floor(70*rng())
      anchor.copy(p)
      let still=0
      for(let t=0;t<duration;t++) {
        c.jump=name!=='sky' && t===15 && j%3===0
        const waiting=sim.authority==='waiting',fall=sim.velocity.y < -4
        sim.step(c)
        ticks++
        if(sim.mode==='waking') {
          assert.equal(name,'quarry','unexpected wake '+name+' '+p.toArray())
          step(sim,{},65)
          assert.equal(sim.frame,'threshold')
          sim=escape(sim)
          break
        }
        if(sim.authority==='waiting') continue
        if(waiting) rescues++
        if(fall && sim.world.contact.grounded) falls++
        if(p.distanceToSquared(anchor)>.25) { anchor.copy(p); still=0 }
        if(++still===30 || waiting || fall && sim.world.contact.grounded) {
          sim=escape(sim)
          break
        }
      }
      if(sim.frame==='threshold') break
      if(name==='sky') assert.ok(p.y>=7999.9,'walked off '+p.toArray())
    }
  }
  console.log(name,{legs,ticks,falls,rescues,probes})
}

export function slice(part?:string) {
  const starts:Record<string,Vec3[]>={
    quay:[city(-24,5,-6),city(16,5,-6),city(54,5,24),city(-102,5,30),docks.get('celephais')!.home.shore],
    city:[city(0,23,-60),city(60,23,-60),city(0,23,-127),city(-94,23,-74),city(0,44,-242),city(-59,65,-299)],
    sky:[sky(-6,0,3),sky(0,0,-31),sky(0,12,-68),sky(-41,24,-105),sky(34,24,-152),sky(83,0,24)],
    quarry:[636,531,430,339,160,72,14,-48,-250,-700].map(z=>localToFrame({origin,yaw:0},point(z,0,.12))),
    desert:[field(-268,-6420),field(-400,-6304),field(-243,-6550),field(-245,-6780)],
    sentinels:[field(-240,-7263),field(-250,-7080),field(-349,-7320),field(-210,-7450)],
  }
  if(part) assert.ok(part in starts || part==='edges' || part==='pockets','unknown slice check '+part)
  if(!part || part==='pockets') pockets()
  if(!part || part==='edges') edges()
  for(const [name,points] of Object.entries(starts)) if(!part || part===name) walks(name,points)
}
