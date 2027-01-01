import { InstancedMesh, Mesh, type Object3D } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { ranges } from '../../stream/cells.ts'

// Cell radii include the height of the towers. Use the horizontal footprint
// for street detail, so that looking down a whole avenue stays cheap.
export function range(root:Object3D,name:string,near:number,far:number) {
  for(const bed of root.children) if(bed.name===name || bed.name.startsWith(name+'-')) for(const cell of bed.children as InstancedMesh[]) {
    const {center,radius}=cell.boundingSphere!
    ranges.set(cell,d=>{
      const gap=Math.sqrt(Math.max(0,d*d-center.y**2))
      cell.visible=gap<far+radius*.16 && (near===0 || gap>=near+radius*.16)
    })
  }
}

export function marker(rt:SiteRuntime,...names:string[]) {
  const restore:(()=>void)[]=[]
  const off=rt.events.on('tick',()=>{
    const app=window.dreamlands
    if(!app?.game) return
    off()
    for(const name of names){
      const m=app.scene.getObjectByName(name) as Mesh
      const block=app.game.sim.world.contact.cameraSolids.find(s=>s.colliders.some(b=>b.geometry===m.geometry))!
      const mask=m.layers.mask, trees=block.colliders
      m.layers.disableAll()
      block.colliders=[]
      restore.push(()=>{m.layers.mask=mask;block.colliders=trees})
    }
  })
  return ()=>{off();restore.forEach(f=>f())}
}
