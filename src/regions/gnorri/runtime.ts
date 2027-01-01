import { MathUtils, Vector3, type InstancedMesh, type Mesh, type Texture } from 'three'
import type { Attach } from '../../core/site.ts'
import type { SurfaceMaterial } from '../../render/material.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { mount } from '../_kit-baharna/use.ts'
import { paint } from './paint.ts'
import { tiers, turns, walks } from './plan.ts'

export const attach:Attach=async rt=>{
  const {root,site,events}=rt, base=new Vector3(...site.origin)
  await mount(rt,paint,{reefs:174})
  const folds=['rising','sinking'].map(k=>root.getObjectByName(k)!)
  const head=root.getObjectByName('worklight')!
  const forms=['gnorri','gnorri-far'].map(name=>root.getObjectByName(name)!)
  const crews=forms.map(form=>{
    const own=form.children[0], crew=walks.map(()=>own.clone())
    own.visible=false
    form.add(...crew)
    return crew
  }), eye=rt.gpu.frame.uWorldEye, at=new Vector3()
  // The pane already contains the ocean copy. Skip the second clear layer beneath it.
  for(const mesh of root.getObjectByName('glazing')!.children as Mesh[]) {
    mesh.renderOrder=-2
    const pane=mesh.material as SurfaceMaterial
    pane.depthWrite=true
    pane.visibility.visible=true
  }
  // Leave the opaque seabed in the ocean copy. Once the opaque scene is drawn,
  // the pane's existing depth also masks the expensive waves beneath the glass.
  let distance:Texture
  for(const mesh of root.getObjectByName('sea-gallery')!.children as Mesh[]) {
    const colour=mesh.material
    mesh.renderOrder=100
    mesh.onAfterRender=()=>{
      if(mesh.material===colour) rt.gpu.frame.uCityDepth.value=distance
    }
  }
  let date=-1
  const off=events.on('tick',({clock})=>{
    const day=Math.floor(clock.hours/24)
    if(day!==date) {
      for(const [i,{count,depth}] of tiers(day).entries()) {
        const g=folds[i]
        g.position.set(-256,-7-depth,-256)
        for(const part of g.children as InstancedMesh[]) part.count=count
      }
      const [x,,z]=turns[day%turns.length]
      head.position.set(x,-6.81,z)
      if(date!==-1) events.emit('event',{site:site.id,name:'new-passage'})
      date=day
    }
    for(const i of walks.keys()) {
      const near=at.set(...walks[i]).add(base).distanceTo(eye.value)<36, worker=crews[near ? 0 : 1][i]
      worker.visible=true
      crews[near ? 1 : 0][i].visible=false
      const [x,y,z]=walks[i],s=i%2?1:-1
      const t=(clock.hours*4.5+.06+i*.382)%1
      const walk=(t-.5)*24
      const turn=MathUtils.smoothstep(t,.43,.56)
      const lift=-5*(1-MathUtils.smoothstep(Math.min(t,1-t),.02,.18))
      worker.position.set(x+s*Math.min(walk,0),y+.19+.14*Math.sin(walk*.6)+lift,z+s*Math.max(walk,0))
      worker.rotation.y=(s>0?0:Math.PI)+(1-turn)*Math.PI/2
      worker.rotation.x=.08+.15*Math.sin(i+clock.hours*280)
      worker.scale.setScalar(1.04+.12*Math.sin(3*i))
    }
  })
  const silt=root.getObjectByName('silt')!
  silt.visible=new URLSearchParams(location.search).get('shot')===site.id
  const near=root.children.filter(m=>m!==silt&&m.name!=='sea-gallery'&&m.name!=='glazing')
  const stop=beforePlants(rt.gpu,({eye,targets})=>{
    distance=targets.distance
    const d=Math.hypot(eye[0]-site.origin[0],eye[1],eye[2]-site.origin[2])
    for(const m of near) m.visible=d<322
    root.visible=d<865
  })
  return ()=>{off();stop();forms.forEach((form,i)=>form.remove(...crews[i]))}
}
