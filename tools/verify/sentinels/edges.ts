import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { site as desert } from '../../../src/regions/rock-desert/site.ts'
import { site as north } from '../../../src/regions/sentinels/site.ts'
import type { Contact } from '../../../src/travel/collision.ts'
import { dt } from '../../../src/travel/simulation.ts'
import { find } from '../world/fields.ts'

// The northward bearings follow separate lines through the pass west of
// Kadath's escarpment. Each row crosses the actual patch perimeter.
export const edges=[
  {site:north, offsets:[0,32,666,-126,-151,-180,664,-156]},
  {site:desert,offsets:[0,80,0,76,0,-76,0,-72]},
].flatMap(({site,offsets})=>{
  const [l,t,r,b]=site.terrain!.bounds
  return offsets.map((offset,i)=>{
    const dx=Math.round(Math.sin(i*Math.PI/4)), dz=Math.round(Math.cos(i*Math.PI/4))
    const x=dz ? offset : dx>0 ? r : l
    const z=dz ? dz>0 ? b : t : offset
    return {site:site.id,x:x+site.origin[0],z:z+site.origin[2],dx,dz}
  })
})

export function crossings(contact:Contact) {
  for(const site of [north,desert]) {
    const pin=find(site.id)
    assert.ok(Math.abs(pin[1]-site.origin[1])<=.0625,site.id+' patch height')
  }
  for(const {site,x,z,dx,dz} of edges) {
    const heading=new Vector3(dx,0,dz).normalize()
    const p=new Vector3(), v=new Vector3(), sky=new Vector3()
    let maxStep=0
    for(const air of [false,true]) for(const sign of [1,-1]) {
      p.set(x,0,z).addScaledVector(heading,-sign*6)
      p.y=contact.ground('surface',p).height+(air ? 24 : 0)
      contact.grounded=!air
      const speed=air ? 24 : 3
      for(let i=0;i<12/(speed*dt);i++) {
        const y=p.y
        v.copy(heading).multiplyScalar(sign*speed)
        if(!air) v.y=-.18
        contact.move('surface',p,v,dt,air,!air)
        const ground=contact.ground('surface',p)
        sky.copy(p).y=3000
        assert.ok(!contact.occluded('surface',p,sky),site+' beneath a solid '+p.toArray())
        assert.ok(ground.hasGround && !ground.excluded,site+' missing ground')
        assert.ok(air ? p.y===y : contact.grounded && Math.abs(p.y-ground.height)<.01,site+' contact '+p.toArray())
        maxStep=Math.max(maxStep,Math.abs(p.y-y))
      }
      assert.ok(sign*((p.x-x)*heading.x+(p.z-z)*heading.z)>5.9,site+' blocked '+p.toArray())
    }
    assert.ok(maxStep<.06,site+' step '+maxStep)
    console.log(site,'bearing',dx,dz,'walk and flight both ways, max rise',maxStep.toFixed(3))
  }
}
