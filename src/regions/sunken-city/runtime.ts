import {
  BoxGeometry, DataTexture, DynamicDrawUsage, Frustum, InstancedBufferAttribute, InstancedMesh, LinearFilter, Matrix4,
  Mesh, MeshBasicMaterial, Sphere, Vector3, Vector4,
} from 'three'
import type { Attach, SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import type { Drawable, MaterialFactory, SurfaceMaterial } from '../../render/material.ts'
import { trail } from '../../vehicles/water.ts'
import { ceiling, glaze } from './glaze.ts'
import { origin } from './plan.ts'
import { viewer } from './viewer.ts'

function matrices({textures}:SiteRuntime) {
  const groups=new Map<string,Float32Array>()
  for(const [key,image] of textures) {
    if(!key.startsWith('poses-')) continue
    const [name,,y]=key.slice(6).split('/')
    const data=(image as DataTexture).image.data as Uint8Array
    const values=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
    const all=groups.get(name)
    const end=Number(y)*16+values.length
    if(!all || all.length<end) {
      const m=new Float32Array(end)
      if(all) m.set(all)
      groups.set(name,m)
    }
    groups.get(name)!.set(values,Number(y)*16)
  }
  return groups
}

const detail:Record<string,number>={
  'drowned-colonnade':59,sphinx:56,arcades:45,wrack:21,spalls:15,school:23,'round-window':34,
}
const range:Record<string,number>={wrack:52,spalls:39,algae:73,air:118,school:110,stumps:151}
async function models(rt:SiteRuntime,name:string,list:Float32Array,factory:MaterialFactory) {
  const pivot=rt.root.getObjectByName(name)!
  const far=rt.root.getObjectByName(name+'-far')
  const meshes=await Promise.all((far?[pivot,far]:[pivot]).map(async p=>{
    const source=await rt.use(p.name,factory)
    const {geometry,material}=source.children[0] as Drawable
    const count=list.length/16
    const mesh=new InstancedMesh(geometry,material,count)
    mesh.frustumCulled=false
    mesh.name=name
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.instanceColor=new InstancedBufferAttribute(new Float32Array(count*2).map((_,i)=>i%2?1:0),2)
    const offset=(material as SurfaceMaterial).uniforms.uOffset.value.toArray()
    await rt.gpu.mesh(mesh,{site:rt.site,chunk:{name,offset},factory})
    p.add(mesh)
    return mesh
  }))
  const radius=({dolphins:16,school:6,air:35} as Record<string,number>)[name] ??
    meshes[0].geometry.boundingSphere!.radius*2.8
  return {meshes,list,radius,near:far?(detail[name]??33):Infinity,far:range[name]??235}
}

export const attach:Attach=async rt=>{
  const {root,gpu,site,events}=rt
  const baked=(rt.textures.get('light/0/0') as DataTexture).image
  const chart=new DataTexture(baked.data as Uint8Array,baked.width,baked.height)
  chart.magFilter=chart.minFilter=LinearFilter
  await gpu.texture(chart,baked.data!.byteLength)
  const tide={value:0},keel={value:new Vector4(origin[0],origin[2],0,-1)}
  const factory=glaze(tide,keel,chart)
  const lists=matrices(rt)
  const groups=await Promise.all([...lists].map(([name,list])=>models(rt,name,list,factory)))
  await Promise.all(root.children.filter(p=>!p.name.endsWith('-far')&&!lists.has(p.name)).map(async p=>{
    p.add(await rt.use(p.name,factory))
  }))
  const surface=new Mesh(new BoxGeometry(1060,340,1060),new MeshBasicMaterial())
  surface.name='ceiling'
  surface.position.y=33.74-170
  await gpu.mesh(surface,{site,factory:ceiling(tide,keel)})
  root.add(surface)
  const alone=new URLSearchParams(location.search).get('shot')===site.id
  const leave=alone && await viewer(rt)
  const sailor=root.getObjectByName('oriab')!
  const anchor=new Vector3(...origin),knot=anchor.clone().add(sailor.position)
  const elapsed=events.on('tick',({seconds})=>{ tide.value+=seconds })
  const last=new Vector3(Infinity),local=new Vector3(),gaze=new Vector3(),forward=new Vector3()
  const frustum=new Frustum(),matrix=new Matrix4(),sphere=new Sphere()
  const stop=beforePlants(gpu,({frame,eye,camera,uniforms})=>{
    if(frame!=='surface' || !root.visible) return
    const sim=window.dreamlands?.game?.sim
    if(sim?.vehicle?.mode==='aboard') keel.value.copy(trail.value)
    else if(sim) {
      const v=sim.vehicles.find(v=>v.mode==='aboard' && v.position.distanceToSquared(anchor)<50**2)
      if(v) keel.value.set(v.position.x,v.position.z,-Math.sin(v.yaw),-Math.cos(v.yaw))
      else keel.value.set(0,0,0,-1)
    }
    if(alone) uniforms.uClimate.value.w=+(eye[1]<0)
    surface.visible=eye[1]<-.27
    local.set(...eye)
    sailor.visible=local.distanceToSquared(knot)>32**2 && uniforms.uTraveller.value.distanceToSquared(knot)>32**2
    local.sub(anchor)
    camera.getWorldDirection(forward)
    if(last.distanceToSquared(local)<.25 && gaze.dot(forward)>.999) return
    last.copy(local)
    gaze.copy(forward)
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth)
    for(const {meshes,list,radius,near,far} of groups) {
      for(const mesh of meshes) mesh.count=0
      for(let i=0;i<list.length;i+=16) {
        const d=sphere.center.fromArray(list,i+12).sub(local).length()
        if(d>far) continue
        sphere.radius=radius+1+d*.09
        if(!frustum.intersectsSphere(sphere)) continue
        const mesh=meshes[d<near?0:1],o=mesh.count*16
        for(let k=0;k<16;k++) mesh.instanceMatrix.array[o+k]=list[i+k]
        mesh.count++
      }
      for(const m of meshes) {
        m.visible=!!m.count
        if(!m.count) continue
        m.instanceMatrix.clearUpdateRanges()
        m.instanceMatrix.addUpdateRange(0,m.count*16)
        m.instanceMatrix.needsUpdate=true
      }
    }
  })
  return ()=>{
    stop()
    elapsed()
    if(leave) leave()
    chart.dispose()
    surface.removeFromParent()
    surface.geometry.dispose()
    surface.material.dispose()
    for(const {meshes} of groups) for(const mesh of meshes) {
      mesh.removeFromParent()
      mesh.material.dispose()
      mesh.dispose()
    }
  }
}
