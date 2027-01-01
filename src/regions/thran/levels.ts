import { DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, Matrix4, Sphere, Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import type { Drawable, SurfaceMaterial } from '../../render/material.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { shade } from '../_kit-west/live.ts'
import { floats } from '../_kit-ulthar/open.ts'
import { gates, streets } from './sight.ts'
import { gate, inner, outer } from './plan.ts'
import { enamel } from '../_kit-pearl/light.ts'

async function family(rt:SiteRuntime,name:string,reach:number) {
  const pivot=rt.root.getObjectByName(name)!
  const data=floats(rt,name), count=data.length/16
  const levels=await Promise.all(rt.root.children.filter(o=>o===pivot||o.name.startsWith(name+'/')).map(async o=>{
    const {geometry,material}=(await rt.use(o.name,enamel)).children[0] as Drawable
    const offset=(material as SurfaceMaterial).uniforms.uOffset.value.toArray()
    const mesh=new InstancedMesh(geometry,material,count)
    mesh.name=name
    mesh.renderOrder=o===pivot?-2:-1
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(count*2).map((_,i)=>i%2),2)
    mesh.frustumCulled=false
    mesh.count=1
    await rt.gpu.mesh(mesh,{site:rt.site,chunk:{name,offset},factory:enamel})
    mesh.count=0
    pivot.add(mesh)
    return mesh
  }))
  const geometry=levels[0].geometry
  const size=geometry.boundingBox!.getSize(new Vector3()),scale=new Vector3()
  const places=Array.from({length:count},(_,i)=>{
    const transform=new Matrix4().fromArray(data,16*i)
    const bounds=geometry.boundingSphere!.clone().applyMatrix4(transform)
    const {x,y,z}=bounds.center
    scale.setFromMatrixScale(transform)
    const h=size.y*scale.y*.5+1
    const radius=.5*Math.hypot(size.x*scale.x,size.z*scale.z)+1
    const interior=Math.hypot(x,z)+radius<inner-1
    return {transform,bounds,interior,span:{x,z,radius,bottom:y-h,top:y+h}}
  })
  const wall=/^(gate-|turret-|balustrade|hanging-garden)/.test(name)
  const vault=/^(gate-|arch-)/.test(name)
  const cuts=levels.length===4?[10,35,176]:levels.length===2?[32]:[]
  return {levels,places,pivot,reach,wall,vault,cuts}
}

export async function buildings(rt:SiteRuntime,fixed:string[],limits:Record<string,number>) {
  const remove=await Promise.all(fixed.map(name=>shade(rt,name,enamel)))
  const parts=await Promise.all(rt.root.children.filter(o=>rt.textures.has(o.name+'/0/0')).map(o=>
    family(rt,o.name,limits[o.name]??(o.name.startsWith('near-')?55:o.name.startsWith('bazaar-')?77:Infinity))))
  const frustum=new Frustum(), clip=new Matrix4(), sphere=new Sphere()
  const eye=new Vector3(),last=new Vector3(Infinity),turn=new Vector3(),dir=new Vector3()
  const meshes=parts.flatMap(p=>p.levels)
  const drums=parts.find(p=>p.pivot.name==='tower-marble')!.places
  const blocked=streets(drums.map(({span,transform})=>({
    ...span,radius:Math.min(5.2,6*new Vector3().setFromMatrixScale(transform).x),top:span.top-2,
  })))
  const lifetime=new AbortController()
  let aspect=0
  const off=beforePlants(rt.gpu,({camera})=>{
    if(!rt.root.visible||!rt.root.parent!.visible) return
    eye.set(0,0,0).applyMatrix4(clip.copy(rt.root.matrixWorld).invert())
    camera.getWorldDirection(dir)
    // A small turn or step stays inside the extra margin of the last list.
    if(camera.aspect===aspect && last.distanceToSquared(eye)<.8 && turn.dot(dir)>.9985) return
    aspect=camera.aspect
    last.copy(eye)
    turn.copy(dir)
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(rt.root.matrixWorld)
    frustum.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth)
    for(const mesh of meshes) mesh.count=0
    let bytes=0
    const visible=gates(eye),behind=blocked(eye)
    const r=Math.hypot(eye.x,eye.z),outside=eye.y<88&&r>200
    const tunnel=eye.y<42&&r>inner+4&&r<outer-5
    const axis=Math.round(Math.atan2(eye.x,eye.z)/gate)*gate
    for(const {levels,places,pivot,reach,wall,vault,cuts} of parts) {
      if(!pivot.visible) continue
      for(const {transform,bounds,span,interior} of places) {
        const d=(bounds.center.distanceTo(eye)-bounds.radius)/rt.gpu.quality.lodScale
        if(d>reach) continue
        // The near arc hides the reverse, except from above the cornice.
        const c=bounds.center
        if(outside&&wall&&eye.x*c.x+eye.z*c.z<128*Math.hypot(c.x,c.z)) continue
        sphere.copy(bounds)
        sphere.radius+=2+.07*Math.max(d,0)
        if(d>14&&!frustum.intersectsSphere(sphere)) continue
        if(tunnel&&vault&&Math.cos(Math.atan2(span.x,span.z)-axis)<Math.cos(gate/2)) continue
        if(visible&&interior&&!visible(span)) continue
        if(behind?.(span)) continue
        let level=0
        while(level<cuts.length&&d>=cuts[level]) level++
        const mesh=levels[level]
        mesh.setMatrixAt(mesh.count++,transform)
        bytes+=64
      }
    }
    void rt.gpu.queue.schedule(bytes,()=>{
      for(const mesh of meshes) {
        mesh.visible=mesh.count>0
        if(!mesh.visible) continue
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
        mesh.instanceMatrix.needsUpdate=true
      }
    },lifetime.signal,true)
  })
  return ()=>{
    off()
    lifetime.abort()
    for(const detach of remove) detach()
    for(const mesh of meshes) {
      mesh.removeFromParent()
      mesh.material.dispose()
      mesh.dispose()
    }
  }
}
