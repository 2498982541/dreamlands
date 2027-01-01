import { Vector3, type DataTexture, type Group } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Attach } from '../../core/site.ts'
import { basalt } from '../_kit-basalt/paint.ts'
import { glow } from '../_kit-basalt/glow.ts'
import { smoke } from '../_kit-basalt/smoke.ts'
import { attachLife } from '../../life/index.ts'
import { population } from './life.ts'
import { release } from '../../travel/shapes.ts'
import { frameToLocal } from '../../core/coordinates.ts'
import { front, level, taverns } from './plan.ts'
import { flames, lamplight } from './light.ts'

const banks=[[-96,46,48,150],[-48,72,60,210],[4,58,84,190],[40,84,66,220],[92,52,58,170],[-20,38,130,180],[60,34,128,170],[-30,104,40,190],[118,38,96,140]]
  .map(([x,y,z,size])=>({ at:[x,y,z] as Vec3,size }))

const pierTop=1.15
const traders=[[1.7,229.5,-2.9],[-1.8,226.6,2.8],[1.9,205,-2.7],[-18.2,149,3.1],[-20.3,149.3,2.9],[-9.8,118,1.7]] as const

export const attach:Attach=async rt=>{
  const {root,site,gpu,textures,events}=rt
  const chart=textures.get('lamplight/0/0')!
  const {minX,minZ,span,side,low,high}=lamplight
  const factory=basalt(site,{ value:chart },[minX,minZ,1/span,side],[low,high-low],taverns)
  let model:Group
  await Promise.all(root.children.map(async pivot=>{
    const part=await rt.use(pivot.name,factory)
    if(pivot.name==='stranger') model=part
    else pivot.add(part)
  }))
  const lights=glow(flames((textures.get('lanterns/0/0') as DataTexture).image.data as Uint8Array))
  const breath=smoke(banks)
  await Promise.all([gpu.mesh(lights.mesh,{ site,factory:lights.factory }),gpu.mesh(breath.mesh,{ site,factory:breath.factory })])
  root.add(breath.mesh,lights.mesh)
  // They never leave the way to the ship for long, and they always know who is coming.
  const guests=traders.map(([x,z,yaw])=>{
    const g=model!.clone()
    g.position.set(x,z>front ? pierTop : level(z),z)
    g.rotation.y=yaw
    root.add(g)
    return g
  })
  const eye=new Vector3()
  const off=events.on('tick',({seconds})=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim) return
    const [x,,z]=frameToLocal(site,sim.position.toArray())
    eye.set(x,0,z)
    for(const [i,g] of guests.entries()) {
      const dx=eye.x-g.position.x, dz=eye.z-g.position.z, near=dx*dx+dz*dz<26**2
      const turn=(near ? Math.atan2(dx,dz) : traders[i][2])-g.rotation.y
      g.rotation.y+=Math.sin(turn)*Math.min(1,seconds*.55)
    }
  })
  const people=await attachLife(rt,population())
  return ()=>{
    for(const mesh of [lights.mesh,breath.mesh]) {
      mesh.dispose()
      release(mesh)
    }
    off()
    guests.forEach(g=>g.removeFromParent())
    people()
  }
}
