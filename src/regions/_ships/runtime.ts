import { painted } from '../../vehicles/paint.ts'
import { Group } from 'three'
import type { Attach } from '../../core/site.ts'
import { release, upload } from '../../travel/shapes.ts'
import { boat, type Boat } from '../../vehicles/boats.ts'
import { ocean } from '../../vehicles/water.ts'
import { galley } from '../../vehicles/galley.ts'

export const attach: Attach=async ({site,gpu,root,events})=>{
  const fleet=new Group()
  const day=galley(false),night=galley(true)
  night.root.position.set(82,0,94)
  fleet.add(day.root,night.root)
  const boats:Boat[]=['skiff','tender','shallop','fishing','merchant']
  for(const [i,kind] of boats.entries()) {
    const b=boat(kind)
    b.position.set(-34-i*8,0,-110-i*2)
    b.rotation.y=.42
    fleet.add(b)
  }
  const water=ocean([0,0,0])
  water.quiet.value=.18
  await upload(water.root,gpu,site,painted())
  root.add(water.root)
  await upload(fleet,gpu,site,painted())
  root.add(fleet)
  let t=1.71
  const off=events.on('tick',({seconds})=>{
    t+=seconds
    day.animate(t,1)
    night.animate(t,1)
    for(let i=0;i<fleet.children.length;i++) {
      const b=fleet.children[i]
      b.position.y=.082*Math.sin(t*1.21+i)
      b.rotation.z=.022*Math.sin(t*1.08+i)
    }
  })
  return ()=>{off();release(fleet);release(water.root)}
}
