import type { Attach } from '../../core/site.ts'

// The two old men turn their heads after a visitor, and shake them, slowly.
export const attach: Attach=({root,events})=> {
  const men=['nasht','kaman-thah'].map(name=>root.getObjectByName(name)!)
  let time=0
  const off=events.on('tick',({seconds})=> {
    time+=seconds
    for (const [i,man] of men.entries()) {
      const wake=Math.sin(time*.23+i*2.1)
      man.rotation.y=.05*Math.sin(time*.31+i)+(wake>.8 ? .05*Math.sin(time*2.6)*(wake-.8)*5 : 0)
      man.rotation.x=.008*Math.sin(time*.9+i*1.7)
    }
  })
  return off
}
