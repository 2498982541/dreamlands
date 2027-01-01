import { voice } from '../audio/scene.ts'
import { random } from '../core/random.ts'
import type { Simulation } from '../travel/simulation.ts'

export function shantakCall(ridden:string[]) {
  const rand=random('shantak at the cairn'), cry=voice('shantak')
  let next=0
  return (sim:Simulation)=>{
    if(sim.time<next || sim.frame!=='surface' || !cry.ready()) return
    const v=sim.vehicles.find(v=>v.kind==='shantak' && v.frame===sim.frame && v!==sim.vehicle &&
      !ridden.includes(v.id) && v.position.distanceToSquared(sim.position)<=250**2)
    if(!v) return
    next=sim.time+13+rand()*14
    cry.play({at:[v.position.x,v.position.y+5,v.position.z],reach:90})
  }
}
