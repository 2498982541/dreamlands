import { InstancedMesh, MathUtils, Vector3 } from 'three'
import type { Attach } from '../../core/site.ts'
import { save } from '../../core/save.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { ranges } from '../../stream/cells.ts'
import { ajar, glowing } from './paint.ts'
import { gate } from './plan.ts'

const far:Record<string,number>={'leaves-fallen':38,'foliage-grass':36,'foliage-meadow':38,'foliage-iris':38}
export const attach:Attach=async rt=>{
  attachGarden(rt)
  for(const pivot of rt.root.children) {
    const reach=far[pivot.name]
    if(reach) for(const mesh of pivot.children) if(mesh instanceof InstancedMesh) {
      const end=reach+mesh.boundingSphere!.radius,before=ranges.get(mesh)
      ranges.set(mesh,d=>{ mesh.visible=d<end; before?.(d) })
    }
  }
  const paint:MaterialFactory=ctx=>glowing(ctx,plain(ctx))
  const [leaf,beyond]=await Promise.all([rt.use('gate-leaf',ctx=>{ ctx.uniforms.pose={value:0}; return paint(ctx) }),rt.use('beyond',paint)])
  leaf.position.set(-gate.half+.02,0,.12)
  rt.root.add(leaf,beyond)
  const at=new Vector3()
  let open=.24,white=0,gone=false
  const off=rt.events.on('tick',({seconds:dt})=>{
    const {game,state,ui}=window.dreamlands??{}, sim=game?.sim
    let wanted=.24
    if(sim&&sim.frame==='surface'&&sim.mode!=='free') {
      at.copy(sim.position)
      at.x-=rt.site.origin[0]; at.y-=rt.site.origin[1]; at.z-=rt.site.origin[2]
      const d=Math.hypot(at.x,at.z+.5)
      if(d<9&&Math.abs(at.y)<5) wanted=1.75
      // Frames still run while the page reloads, and the white must not be saved again.
      if(!gone&&(white||Math.abs(at.x)<gate.half&&at.z>.05&&at.z<gate.deep&&at.y<3)) {
        // Neither land nor sea. After it the game rests at its title, and whoever
        // takes the dream up again finds the gate behind them.
        white+=dt
        sim.dark=false
        sim.fade=MathUtils.smoothstep(white,0,4.6)
        if(white>6.6&&ui) {
          gone=true
          sim.position.set(rt.site.origin[0]+.4,rt.site.origin[1]+.1,rt.site.origin[2]-15)
          sim.settle()
          sim.yaw=sim.facing=0
          sim.fade=0
          rt.events.emit('event',{site:'bronze-gate',name:'oblivion'})
          game!.snapshot()
          save(state!)
          location.reload()
        }
      }
    }
    open=MathUtils.damp(open,wanted,wanted>open?.9:.35,dt)
    leaf.rotation.y=-open
    ajar.value=.16+.62*open/1.75+white*.4
  })
  return ()=>{ off(); leaf.removeFromParent(); beyond.removeFromParent() }
}
