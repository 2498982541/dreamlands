import { painted } from '../../vehicles/paint.ts'
import { Group } from 'three'
import type { Attach } from '../../core/site.ts'
import { release, upload } from '../../travel/shapes.ts'
import { boat } from '../../vehicles/boats.ts'

export const attach: Attach = async ({root,site,gpu,events})=>{
  const town=new Group()
  const boats=[boat('merchant'),boat('fishing'),boat('shallop')]
  boats[0].position.set(-63,-1,-8)
  boats[1].position.set(22,-1,2)
  boats[2].position.set(69,0,17)
  town.add(...boats)
  await upload(town,gpu,site,painted())
  root.add(town)
  const off=events.on('tick',({clock})=>{
    const t=clock.hours*120
    for(let i=0;i<boats.length;i++) {
      boats[i].position.y=-1+.38*Math.sin(.66*t+i)
      boats[i].rotation.set(.02*Math.cos(t+i),.25+i,.04*Math.sin(.4*t+i))
    }
  })
  return ()=>{off();release(town)}
}
