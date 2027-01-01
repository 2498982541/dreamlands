import { CylinderGeometry, Line3, Vector3, type InstancedMesh, type Mesh } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { Simulation } from '../../travel/simulation.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { ranges } from '../../stream/cells.ts'
import { tunnel } from '../scenery.ts'
import { outer, pitch, radius, turns } from './well.ts'

function replace(app:Window['dreamlands'],upper:boolean) {
  const {sim}=app.game!
  const names=upper?['leng-slide-exit','sarkomand-entry']:['sarkomand-exit']
  const restore=names.map(name=>{
    const marker=app.scene.getObjectByName(name) as Mesh
    const proxy=sim.world.contact.cameraSolids.find(s=>s.colliders.some(b=>b.geometry===marker.geometry))!
    const mask=marker.layers.mask,trees=proxy.colliders
    proxy.colliders=[]
    marker.layers.disableAll()
    return ()=>{marker.layers.mask=mask;proxy.colliders=trees}
  })
  // The route camera works in the unfolded frame. Keep its tread probes
  // but bring the boom in to the new lining before rounding each turn.
  if(upper){
    const route=sim.world.routes.find(r=>r.id==='sarkomand')!
    const {meshes,colliders}=tunnel(route)
    const [x,y,z]=route.segments[0].entry.position
    const depth=2*turns*pitch-6
    const wall=new CylinderGeometry(outer,outer,depth,64,1,true).translate(x-radius,y-depth/2,z)
    const blocker=new MeshBVH(wall)
    colliders.push(blocker)
    for(const m of meshes) {
      const mask=m.layers.mask
      m.layers.disableAll()
      restore.push(()=>{m.layers.mask=mask})
    }
    restore.push(()=>{colliders.splice(colliders.indexOf(blocker),1);wall.dispose()})
  }
  return ()=>restore.forEach(f=>f())
}

// Walking onto either flight must join the same path as taking it with F.
// Continue from the tread already reached, even after returning from a jump.
export function enterSpiral(sim:Simulation,upper:boolean,x:number,y:number,z:number) {
  if(sim.authority!=='player' || !sim.world.contact.grounded || (sim.mode!=='run' && sim.mode!=='walk')) return
  const p=sim.position,h=(p.y-y)*(upper?-1:1)
  if(h<.28 || h>turns*pitch) return
  const r=Math.hypot(p.x-x+radius,p.z-z)
  if(r>outer) return
  const route=sim.world.routes.find(r=>r.id==='sarkomand')!
  sim.depart({kind:'passage',route,reverse:!upper,distance:0,ship:undefined,diving:undefined})
  const j=sim.journey!
  let best=Infinity,at=j.segment.start
  const segment=new Line3(),foot=new Vector3()
  for(const span of j.segment.spans) {
    segment.set(span.a,span.b)
    const t=segment.closestPointToPointParameter(p,true)
    const d=segment.at(t,foot).distanceToSquared(p)
    if(d<best) {best=d;j.distance=at+t*span.length}
    at+=span.length
  }
  j.sample()
}

export function surroundings({root,site,gpu,events}:SiteRuntime) {
  const upper=site.frame==='surface'
  const [x,y,z]=site.origin
  let restore:(()=>void)|undefined
  for(const c of root.getObjectByName('granite-scree')!.children as InstancedMesh[])
    ranges.set(c,d=>c.visible=d<92)
  const outside=root.children.filter(p=>!/-soot|-moss|-nitre|cloud-lid/.test(p.name))
  const off=events.on('tick',()=>{
    const sim=window.dreamlands?.game?.sim
    if(sim?.frame===site.frame) enterSpiral(sim,upper,x,y,z)
  })
  const stop=beforePlants(gpu,({eye,frame,uniforms})=>{
    const app=window.dreamlands
    if(app?.game) restore??=replace(app,upper)
    if(frame!==site.frame) return
    const height=eye[1]-y
    const r=Math.hypot(eye[0]-x+radius,eye[2]-z)
    const inside=r<outer+.15 && (upper?height<-.12:height>5)
    for(const p of outside) p.visible=!(inside && Math.abs(height)>15)
    if(inside) {
      uniforms.uHazeDistance.value=75
      uniforms.uHorizon.value.setHex(upper?0x396244:0x273338)
      if(app?.game) {
        app.game.terrain.root.getObjectByName(frame)!.visible=false
        for(const e of app.game.stream.entries) if(e.site.id!==site.id) e.stream.root.visible=false
      }
    }
    for(const name of ['architecture-moss','architecture-moss-rest','architecture-soot','architecture-limestone-nitre'])
      root.getObjectByName(name)!.visible=inside || r<57
  })
  return ()=>{off();stop();restore?.()}
}
