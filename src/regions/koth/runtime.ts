import { enter } from '../../routes/koth/stair.ts'
import { MathUtils, type InstancedMesh } from 'three'
import type { Attach } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { tunnel } from '../../routes/scenery.ts'
import { marker } from '../pnath/distance.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire, light, red, together } from '../pnath/flames.ts'
import { braziers, flightFires } from './fires.ts'
import { ranges } from '../../stream/cells.ts'

export const attach:Attach=async rt=>{
  const above=flightFires()
  const flames=await light(rt,together(...braziers.map(([x,y,z,r])=>fire(x,y+.2*r,z,r*1.35,red,'koth',r>1)),...above.map(([x,y,z])=>fire(x,y,z,.8,red,'stair'))))
  const lamps=kindle(rt.gpu,rt.site,[...braziers.map(([x,y,z,r])=>({at:[x*.93,y+1.6+r,z+.8] as [number,number,number],ink:0xff8a4e,power:3.8,reach:r>1?52:30,flicker:1})),
    ...above.map(([x,y,z])=>({at:[x-1.2,y+2.4,z] as [number,number,number],ink:0xff8444,power:3.6,reach:34,flicker:1}))])
  const release=marker(rt,'tower-of-koth')
  const high=rt.root.children.filter(o=>/^(vault-basalt|giant-treads|worn-rubble|arch-ribs|stair-scree)/.test(o.name))
  for(const part of high){
    part.visible=false
    for(const cell of part.children as InstancedMesh[]){
      const limit=cell.boundingSphere!.radius+98
      ranges.set(cell,d=>{cell.visible=d<limit})
    }
  }
  const join=rt.events.on('tick',()=>{
    const sim=window.dreamlands?.game?.sim
    if(sim) enter(sim)
  })
  const stop=beforePlants(rt.gpu,({frame,scene,uniforms:u})=>{
    const game=window.dreamlands?.game
    if(!game) return
    const j=game.sim.journey
    const climbing=j?.active && j.route.id==='koth'
    const below=frame==='underworld'
    const z=game.sim.position.z-rt.site.origin[2]
    for(const part of high) part.visible=!!climbing && below && z<20 && z>=-453
    if(!climbing) return
    // The shared enclosure crosses the frame seam just below the slab.
    for(const m of tunnel(j.route).meshes) m.visible=!below || z< -453
    if(!below) return
    scene.getObjectByName('firmament')!.visible=false
    if(z<33){
      u.uHazeDistance.value=21+105*MathUtils.smoothstep(z,-6,33)
      u.uHorizon.value.setHex(0)
    }
    if(z<-23){
      game.terrain.root.getObjectByName('underworld')!.visible=false
      for(const e of game.stream.entries) if(e.site.id!==rt.site.id || z< -453) e.stream.root.visible=false
    }
  })
  return ()=>{lamps.put();flames.put();release();join();stop()}
}
