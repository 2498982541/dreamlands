import {
  BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, Frustum, HalfFloatType, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  NearestFilter, RedFormat, Scene, WebGLRenderTarget, type BufferGeometry, type Group,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { SiteRuntime } from '../../core/site.ts'
import { castShadows } from '../../render/sunmap.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import type { Resources } from '../../render/resources.ts'
import { sizes, type PartName } from './kit/parts.ts'
import { offset, terraces, type Quarter } from './plan.ts'

// Inscribed solids only. A single depth draw per quarter keeps hidden
// decoration, waves and the mountain out of both full shading passes.
function cores({site,root}:SiteRuntime) {
  const id=site.id as Quarter
  const [ox,,oz]=offset(id)
  const g:BufferGeometry[]=[]
  const m=new Matrix4()
  function box(x:number,y:number,z:number,w:number,h:number,d:number) {
    g.push(new BoxGeometry(w,h,d).translate(x,y+h/2,z).applyMatrix4(m))
  }
  for(const [l,b,r,f,y] of terraces[id]) box((l+r)/2-ox,-1,(b+f)/2-oz,r-l-.1,y+.95,f-b-.1)
  if(id==='celephais-gardens') box(153-ox,65,-307.5-oz,33.96,21.96,32.96)
  if(id==='celephais') {
    box(60,44,-155,27.6,3,41)
    for(const side of [-1,1]) {
      box(7.1*side,23,-83,3.5,14,4)
      box(12*side,23,-168,8,20,13)
    }
    box(0,33.9,-168,9,4,8.6)
  }
  for(const pivot of root.children) {
    const name=pivot.name
    if(!/^(far-house-|wall-24|colonnade-6|wharf-20|mole-20|bridge-arch|bridge-pier|warehouse)/.test(name)) continue
    for(const mesh of pivot.children as InstancedMesh[]) for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,m)
      m.elements[12]+=pivot.position.x
      m.elements[14]+=pivot.position.z
      if(name.startsWith('far-')) {
        const [w,d,h]=sizes[name.slice(4) as PartName]
        const n=Number(name.at(-1))
        const apron=n===4?3.38:[2,6,7].includes(n)?2.47:1.3
        // The porch of the eighth house is open in front. The seventh sets its top storey back all round.
        const inset=n===8?2.7:n===7?.76:0, rear=n===7?inset:0
        box(0,0,(rear-apron-inset)/2,w-(n===7?2.4:.9),h-[0,.8,.9,4.7,.9,1.2,.9,5.6,4.9][n],d-apron-inset-rear-.88)
      } else if(name==='wall-24') box(0,0,0,23.92,12.36,4.2)
      else if(name==='colonnade-6') {
        box(0,13.3,0,5.9,1.6,6.5)
        for(const z of [-1.91,1.91]) {
          box(0,0,z,2.7,1.25,2.7)
          g.push(new CylinderGeometry(.77,.9,11.4,12).translate(0,7,z).applyMatrix4(m))
        }
      } else if(name==='bridge-pier') box(0,0,0,12.4,23,13)
      else if(name==='warehouse') box(0,0,0,25,8.3,12)
      else {
        const [w,d,h]=sizes[name as PartName]
        box(0,h-(name.startsWith('bridge')?2:1),0,w-.08,.55,d-.15)
      }
    }
  }
  return mergeGeometries(g)
}

// What stands in the streets, reduced to the outline of its shadow.
function furniture({root}:SiteRuntime) {
  const g:BufferGeometry[]=[]
  const m=new Matrix4()
  const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>g.push(new BoxGeometry(w,h,d).translate(x,y,z).applyMatrix4(m))
  const pole=(r:number,h:number,foot=0,x=0)=>g.push(new CylinderGeometry(r,r,h,8,1,true).translate(x,foot+h/2,0).applyMatrix4(m))
  const crown=(r:number,h:number,y:number)=>g.push(new SphereGeometry(1,8,5).scale(r,h,r).translate(0,y,0).applyMatrix4(m))
  for(const pivot of root.children) {
    const name=pivot.name
    if(!/^(stall-|tub-tree|lamp|banner|statue-|minaret|skyline|wall-tower|fountain|planter|cart|basin|awning-|foliage-(cypress|orange|magnolia-tree)|street-arch|crane|lighthouse)/.test(name)) continue
    for(const mesh of pivot.children as InstancedMesh[]) for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,m)
      m.elements[12]+=pivot.position.x
      m.elements[13]+=pivot.position.y
      m.elements[14]+=pivot.position.z
      if(name.startsWith('stall-')) { box(0,2.45,0,3.3,.1,2.4); box(0,.5,.4,3,.9,1.2) }
      else if(name==='tub-tree') { crown(1.05,.85,2.95); pole(.07,3); box(0,.4,0,.9,.7,.9) }
      else if(name==='lamp-garland') box(0,-1,0,13.4,.05,2)
      else if(name==='lamp') { pole(.1,3.1); pole(.3,.7,3.1) }
      else if(name==='banner') { pole(.07,6.4,0,-.61); box(.05,4.9,0,1.1,2.4,.1) }
      else if(name==='statue-lion') box(0,1.8,0,1.4,3.4,4)
      else if(name.startsWith('statue-')) { pole(.75,5.6); box(.3,5.6,0,2,.5,.5) }
      else if(name==='skyline' || name.startsWith('minaret-') || name==='lighthouse') {
        const h=name==='skyline'?52:name==='lighthouse'?72:Number(name.slice(8))
        pole(h*.052,h*.66)
        pole(h*.03,h*.3,h*.66)
      } else if(name==='wall-tower') pole(4.4,25)
      else if(name==='fountain') { pole(4,.9); pole(1.9,.6,2.8); pole(.3,3) }
      else if(name==='basin') pole(1.4,.6)
      else if(name==='planter') pole(.75,1.7)
      else if(name==='cart') box(0,.95,0,1.4,.5,2.1)
      else if(name==='awning-6' || name==='awning-3') { const w=name==='awning-6'?6:3; box(0,w*.12,0,w,.06,w*.38) }
      else if(name==='street-arch') box(0,14.2,0,17,2,4.6)
      else if(name==='crane') pole(.6,9)
      else if(name==='foliage-cypress') g.push(new ConeGeometry(1.2,9,8,1,true).translate(0,5,0).applyMatrix4(m))
      else crown(2.2,1.7,3.4)
    }
  }
  return g
}

const active=new WeakMap<Resources,ReturnType<typeof depthPass>>()
function depthPass(gpu:Resources) {
  const scene=new Scene()
  scene.matrixWorldAutoUpdate=false
  const target=new WebGLRenderTarget(1280,720,{type:HalfFloatType,format:RedFormat,
    minFilter:NearestFilter,magFilter:NearestFilter})
  const release=gpu.queue.reserve('targets',1280*720*6)
  const roots=new Map<Mesh,Group>()
  const zero=new Float32Array(4)
  const frustum=new Frustum(), projection=new Matrix4()
  const stop=beforePlants(gpu,({renderer,camera,frame,uniforms})=>{
    if(frame!=='surface') return
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,camera.reversedDepth)
    let visible=false
    for(let i=0;i<scene.children.length;i++) {
      const body=scene.children[i] as Mesh
      const root=roots.get(body)!
      body.matrixWorld.copy(root.matrixWorld)
      body.visible=root.visible && frustum.intersectsObject(body)
      visible ||= body.visible
    }
    if(!visible) return
    uniforms.uCityDepth.value=target.texture
    const old=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    const gl=renderer.getContext() as WebGL2RenderingContext
    gl.clearBufferfv(gl.COLOR,0,zero)
    renderer.clearDepth()
    renderer.render(scene,camera)
    renderer.setRenderTarget(old)
  })
  return {roots,scene,dispose(){
    stop()
    release()
    target.dispose()
    active.delete(gpu)
  }}
}

export const depthPaint:MaterialFactory=ctx=>({...plain(ctx),surface:'vec3 surface(){return vec3(-vView.z);}'})

export async function shelters(rt:SiteRuntime) {
  const {gpu,root,site}=rt
  const solid=cores(rt)
  const remove=await castShadows(rt,[solid.clone(),...furniture(rt)])
  const body=new Mesh(solid,new MeshBasicMaterial())
  await gpu.mesh(body,{site,factory:depthPaint})
  if(!active.has(gpu)) active.set(gpu,depthPass(gpu))
  const pass=active.get(gpu)!
  pass.roots.set(body,root)
  pass.scene.add(body)
  return ()=>{
    remove()
    pass.roots.delete(body)
    body.removeFromParent()
    body.material.dispose()
    body.geometry.dispose()
    if(!pass.roots.size) pass.dispose()
  }
}
