import { Matrix4, Mesh, Scene, Vector3, type DepthTexture } from 'three'
import { sheet, storage, triangles, type Caster } from '../render/extensions/shadow.ts'
import type { Frame } from '../render/graph.ts'
import { shadowCalls, shadowTriangles } from '../render/light.ts'
import type { Resources } from '../render/resources.ts'

export const moonlit={radius:70,side:2048,height:260}
const step=4, still=new Matrix4()

// The first moon keeps the maps of the sun. The second needs one of its own. Its light
// stands still, so the map is laid out anew only as the traveller walks on.
export function secondShadow(gpu:Resources,light:Vector3) {
  let front=sheet(gpu,moonlit), back=sheet(gpu,moonlit), ready=false, began=false
  const moving=storage(gpu,moonlit.side)
  const todo:Caster[]=[], live=new Set<Caster>(), actors:Caster[]=[], paints:Caster['material'][]=[]
  const scene=new Scene(), eye=new Vector3(), focus=new Vector3()
  scene.matrixWorldAutoUpdate=false
  const space=new Matrix4(), centre=new Vector3()
  function submit(f:Frame,list:Caster[],camera:typeof front.camera) {
    for(const mesh of list) {
      const object:Mesh=mesh
      scene.children.push(mesh)
      paints.push(mesh.material)
      object.material=mesh.material.caster
    }
    f.renderer.render(scene,camera)
    for(let i=0;i<paints.length;i++) (scene.children[i] as Mesh).material=paints[i]
    scene.children.length=paints.length=0
  }
  function refresh(f:Frame) {
    if(!began) {
      if(ready && front.centre.distanceTo(focus)<.18*moonlit.radius) return
      const sight=back.start(f,eye,focus,light)
      began=true
      todo.length=0
      for(const mesh of live) {
        if(mesh.material.mobile || mesh.material.uniforms.uStep?.value>step) continue
        if(!mesh.frustumCulled || sight.intersectsObject(mesh)) todo.push(mesh)
      }
    } else {
      back.place(eye)
      f.renderer.setRenderTarget(back.target)
    }
    const batch:Caster[]=[]
    for(let cost=0;todo.length && cost<shadowTriangles && batch.length<shadowCalls;) {
      const mesh=todo.pop()!
      if(!live.has(mesh)) continue
      cost+=triangles(mesh)
      batch.push(mesh)
    }
    submit(f,batch,back.camera)
    if(todo.length) return
    const old=front
    front=back
    back=old
    ready=true
    began=false
  }
  return {
    space,centre,
    /** Undefined until the first map is whole. */
    render(f:Frame):DepthTexture | undefined {
      eye.set(...f.eye)
      focus.copy(f.uniforms.uTraveller.value)
      const city=f.uniforms.uCityDepth.value
      f.uniforms.uCityDepth.value=null
      f.scene.traverseVisible(object=>{
        if(!(object instanceof Mesh) || !object.material.visible || !object.material.caster?.visible) return
        live.add(object)
        if(object.material.mobile) actors.push(object)
      })
      refresh(f)
      let depth:DepthTexture | undefined
      if(ready) {
        moving.depth.compareFunction=front.depth.compareFunction
        f.renderer.initRenderTarget(moving.target)
        f.renderer.copyTextureToTexture(front.depth,moving.depth)
        front.place(eye)
        f.renderer.setRenderTarget(moving.target)
        submit(f,actors,front.camera)
        front.project(space,eye,still)
        centre.copy(front.centre).sub(eye)
        depth=moving.depth
      }
      f.uniforms.uCityDepth.value=city
      live.clear()
      actors.length=0
      return depth
    },
    dispose() {
      front.target.dispose()
      back.target.dispose()
      moving.target.dispose()
    },
  }
}
