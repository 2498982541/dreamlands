import { Vector3, type Mesh } from 'three'
import type { Attach } from '../../core/site.ts'
import { stableId } from '../../core/random.ts'
import type { SurfaceMaterial } from '../../render/material.ts'
import { release } from '../../travel/shapes.ts'
import { banks, bed, origin, scale } from './range.ts'
import { basalt } from './rock.ts'
import { soundings } from './sound.ts'
import { spindrift } from './spray.ts'
import { viewer } from './viewer.ts'

export const attach:Attach=async rt=>{
  const {site,gpu,root,events}=rt
  // A route may depart as soon as collision is ready. The visible
  // silhouette then belongs to the passage until the banks finish loading.
  const outline=root.parent!.getObjectByName('shrouded') as Mesh
  const material=outline.material as SurfaceMaterial
  material.uniforms.uId.value=stableId('traveller/basalt-pillars')
  const single=new URLSearchParams(location.search)
  const local=single.has('shot')||single.has('fly')
  const eye=new Vector3(...site.views[Number(single.get('view'))].eye).add(new Vector3(...origin))
  const stacks=await Promise.all(banks.map(async ([x,z,r],i)=>{
    const bank=await Promise.all([true,false].map(async close=>{
      const name=i===0 && close?'colonnade':'bank-'+i+(close?'':'-far')
      const stone=await rt.use(name,basalt)
      stone.position.set(x,-bed,z)
      stone.scale.setScalar(scale)
      root.getObjectByName(name)!.add(stone)
      return stone
    }))
    return {bank,x:x+origin[0],z:z+origin[2],radius:r*4.6}
  }))
  const {mesh:foam,factory}=spindrift()
  await gpu.mesh(foam,{site,factory})
  root.add(foam)
  const remove=local && await viewer(rt)
  let voice:ReturnType<typeof soundings>|undefined
  const off=events.on('tick',({seconds})=>{
    const dream=window.dreamlands
    if(dream) eye.copy(dream.eye)
    const sim=dream?.game?.sim
    if(sim && seconds) {
      const {x,y,z}=sim.position
      // The surveyed point lies on the seabed. Sailing between the two
      // walls counts as reaching it at the surface too.
      if(sim.frame==='surface' && Math.hypot(x-origin[0],y,z-origin[2])<250 && !dream.state.visited.has(site.id)){
        dream.state.visited.add(site.id)
        dream.state.scenes.add(14)
        events.emit('visit',{place:site.id,first:true})
      }
      if(dream.ui) {
        voice??=soundings(dream.ui.audio,sim)
        voice.update()
      }
    }
    for(const {bank,x,z,radius} of stacks) {
      const d=Math.hypot(eye.x-x,eye.z-z)-radius
      bank[0].visible=d<660
      bank[1].visible=d>=660 && d<1420
    }
  })
  return ()=>{
    off()
    voice?.dispose()
    if(remove) remove()
    for(const {bank} of stacks) for(const stone of bank) stone.removeFromParent()
    release(foam)
    foam.dispose()
  }
}
