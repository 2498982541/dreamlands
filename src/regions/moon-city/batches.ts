import { DataTexture, DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain, type Drawable, type MaterialFactory, type SurfaceMaterial } from '../../render/material.ts'
import { beforePlants } from '../../render/extensions/flora.ts'

export interface Run {
  name:string
  distances:number[]
  margin:number
}

export async function buildings(rt:SiteRuntime,names:string[],factory:(name:string)=>MaterialFactory) {
  const models=await Promise.all(names.map(async name=>{
    const model=await rt.use(name,factory(name))
    rt.root.getObjectByName(name)!.add(model)
    return model
  }))
  return ()=>{for(const model of models) model.removeFromParent()}
}

export async function batches(rt:SiteRuntime,runs:Run[],factory:(name:string)=>MaterialFactory) {
  const {root,site,gpu}=rt
  // The film asks for a finer world than any play setting.
  const wide=Math.max(1,gpu.quality.lodScale/1.25)
  const groups=await Promise.all(runs.map(async run=>{
    const {name}=run, distances=run.distances.map(d=>d*wide)
    const data=rt.textures.get('poses-'+name+'/0/0') as DataTexture
    const list=new Float32Array(data.image.data!.buffer)
    const count=list.length/16
    const levels=await Promise.all(distances.map(async (_,i)=>{
      const id=i?name+'-'+i:name
      const proto=await rt.use(id,plain)
      const {geometry,material}=proto.children[0] as Drawable
      const mesh=new InstancedMesh(geometry,material,count)
      mesh.name=name
      mesh.frustumCulled=false
      mesh.instanceMatrix.setUsage(DynamicDrawUsage)
      mesh.instanceColor=new InstancedBufferAttribute(Float32Array.from({length:2*count},(_,k)=>k%2),2)
      const offset=(material as SurfaceMaterial).uniforms.uOffset.value.toArray()
      await gpu.mesh(mesh,{site,chunk:{name,offset},factory:factory(name),textures:rt.textures})
      mesh.count=0
      root.getObjectByName(id)!.add(mesh)
      return mesh
    }))
    return {...run,distances,list,levels}
  }))
  const last=new Vector3(Infinity), facing=new Vector3(),local=new Vector3(),direction=new Vector3()
  const frustum=new Frustum(),matrix=new Matrix4(),sphere=new Sphere()
  const base=new Vector3(...site.origin)
  const stop=beforePlants(gpu,({frame,eye,camera})=>{
    if(frame!=='moon'||!root.visible) return
    camera.getWorldDirection(direction)
    local.set(...eye).sub(base)
    if(last.distanceToSquared(local)<.18 && facing.dot(direction)>.998) return
    last.copy(local)
    facing.copy(direction)
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth)
    for(const {list,levels,distances,margin} of groups) {
      const sizes=new Uint32Array(levels.length)
      const reach=distances.at(-1)!
      for(let i=0;i<list.length && list[i+15];i+=16) {
        const d=sphere.center.fromArray(list,i+12).sub(local).length()
        if(d>reach) continue
        sphere.radius=margin+d*.12
        if(!frustum.intersectsSphere(sphere)) continue
        let k=0
        while(d>distances[k]) k++
        const buffer=levels[k].instanceMatrix.array
        const at=sizes[k]++*16
        for(let j=0;j<16;j++) buffer[at+j]=list[i+j]
      }
      for(const [i,mesh] of levels.entries()) {
        const n=sizes[i]
        mesh.count=n
        mesh.visible=n>0
        if(!n) continue
        const attribute=mesh.instanceMatrix
        void gpu.queue.schedule(64*n,()=>{
          attribute.clearUpdateRanges()
          attribute.addUpdateRange(0,n*16)
          attribute.needsUpdate=true
        })
      }
    }
  })
  return ()=>{
    stop()
    for(const {levels} of groups) for(const mesh of levels) {
      mesh.removeFromParent()
      mesh.material.dispose()
      mesh.dispose()
    }
  }
}
