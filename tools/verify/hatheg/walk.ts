import assert from 'node:assert/strict'
import type { Vec3 } from '../../../src/core/frames.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { start, terrain } from '../routes/slice.ts'

export function walk(name:string,path:Vec3[]) {
  const [[x,,z]]=path
  const sim=start([x,terrain.sample('surface',x,z).height,z])
  // Paving may lie over ground that is cut away.
  sim.position.y=sim.world.contact.support('surface',sim.position)+.18
  const p=sim.position,control=new Controls()
  for(let i=0;i<30;i++) sim.step(control)
  let steps=0,air=0,maxAir=0
  for(const [tx,,tz] of path.slice(1)) {
    let best=Infinity,stuck=0
    for(;;) {
      const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz)
      if(d<.32) break
      if(d<best-.05) {stuck=0;best=d}
      assert.ok(++stuck<160 && sim.mode==='walk' && sim.frame==='surface',
        name+' at '+p.toArray()+' toward '+[tx,tz]+' '+sim.mode)
      control.right=dx/d
      control.forward=-dz/d
      sim.step(control)
      if(sim.world.contact.grounded) air=0
      else maxAir=Math.max(maxAir,++air)
      steps++
    }
  }
  console.log(name,Math.round(steps/60)+' s',maxAir,'ticks unsupported',p.toArray().map(x=>x.toFixed(1)).join(' '))
  assert.ok(maxAir<24,'drop on '+name)
  return steps/60
}
