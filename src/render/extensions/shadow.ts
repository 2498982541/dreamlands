import {
  MathUtils,
  DepthTexture, Frustum, GreaterEqualCompare, InstancedBufferGeometry, InstancedMesh, LessEqualCompare,
  LinearFilter, Matrix4, Mesh, OrthographicCamera, RedFormat, Scene, UnsignedShortType, Vector3, WebGLRenderTarget,
} from 'three'
import { clipRange } from '../depth.ts'
import type { Frame, RenderExtension } from '../graph.ts'
import { cascades, shadowCalls, shadowTriangles } from '../light.ts'
import type { SurfaceMaterial } from '../material.ts'
import { occlusionPass } from '../occlusion.ts'
import type { Resources } from '../resources.ts'
import { ridges } from '../ridges.ts'

export type Caster=Mesh<Mesh['geometry'],SurfaceMaterial>
const axes=[new Vector3(),new Vector3(),new Vector3()] as const
const projection=new Matrix4(), frustum=new Frustum()
const zero=new Vector3()

export function storage(gpu:Resources,side:number) {
  const depthTexture=new DepthTexture(side,side,UnsignedShortType)
  depthTexture.minFilter=depthTexture.magFilter=LinearFilter
  const target=new WebGLRenderTarget(side,side,{depthTexture,format:RedFormat})
  target.addEventListener('dispose',gpu.queue.reserve('targets',3*side**2))
  return {target,depth:depthTexture}
}

export function sheet(gpu:Resources,{radius,side,height}:Omit<typeof cascades[number],'step'>) {
  const {target,depth}=storage(gpu,side)
  const camera=new OrthographicCamera(-radius,radius,radius,-radius,1,height+2*radius)
  const position=new Vector3(), light=new Vector3(), centre=new Vector3()
  const texel=2*radius/side
  function place(eye:Vector3) {
    camera.position.copy(position).sub(eye)
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  }
  function start(f:Frame,eye:Vector3,focus:Vector3,sun=f.uniforms.uSun.value) {
    const reversed=f.camera.reversedDepth
    depth.compareFunction=reversed ? GreaterEqualCompare : LessEqualCompare
    Object.assign(camera,{_reversedDepth:reversed})
    camera.updateProjectionMatrix()
    light.copy(sun)
    centre.copy(focus)
    camera.position.copy(light)
    camera.lookAt(zero)
    camera.updateMatrixWorld()
    camera.matrixWorld.extractBasis(...axes)
    position.copy(centre).addScaledVector(light,height+radius)
    for(let i=0;i<2;i++) {
      const axis=axes[i], at=axis.dot(centre)
      position.addScaledVector(axis,Math.round(at/texel)*texel-at)
    }
    place(eye)
    frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,reversed)
    f.renderer.setRenderTarget(target)
    f.renderer.clearDepth()
    return frustum
  }
  function project(matrix:Matrix4,eye:Vector3,view:Matrix4) {
    place(eye)
    const [near,far]=clipRange(camera.reversedDepth)
    matrix.makeScale(.5,.5,1/Math.abs(far-near)).setPosition(.5,.5,camera.reversedDepth?0:.5)
      .multiply(projection).multiply(view)
  }
  return {target,depth,camera,place,start,project,light,centre}
}

export function triangles(mesh:Mesh) {
  const g=mesh.geometry
  const count=mesh instanceof InstancedMesh ? mesh.count : g instanceof InstancedBufferGeometry ? g.instanceCount : 1
  return Math.min(g.drawRange.count,g.index?.count ?? g.attributes.position.count)*count/3
}

export default function install(gpu:Resources):RenderExtension {
  const mountains=ridges(gpu)
  const eye=new Vector3(), focus=new Vector3()
  const live=new Set<Caster>(), actors:Caster[]=[]
  const scene=new Scene(), paints:SurfaceMaterial[]=[]
  scene.matrixWorldAutoUpdate=false
  // The film: twice as far and twice as fine.
  const specs=gpu.film ? cascades.map(c=>({...c,side:4*c.side,radius:2*c.radius,height:2*c.height})) : cascades
  const moving=storage(gpu,specs[0].side)
  const maps=specs.map(spec=>({
    front:sheet(gpu,spec),back:sheet(gpu,spec),todo:[] as Caster[],
  }))

  function add(mesh:Caster) {
    scene.children.push(mesh)
    const object:Mesh=mesh
    paints.push(mesh.material)
    object.material=mesh.material.caster
  }
  function submit(f:Frame,camera:OrthographicCamera) {
    if(!scene.children.length) return
    f.renderer.render(scene,camera)
    for(let i=0;i<paints.length;i++) (scene.children[i] as Mesh).material=paints[i]
    scene.children.length=paints.length=0
  }

  // Keep a fixed light camera over the whole refresh, even across a world
  // rebase. Only expose the depth attachment when its last batch has landed.
  function refresh(f:Frame,index:number,full:boolean) {
    const map=maps[index], {back,todo}=map
    const spec=specs[index]
    if(full || !todo.length || back.centre.distanceToSquared(focus)>spec.radius**2 ||
        back.light.distanceToSquared(f.uniforms.uSun.value)>.02) {
      todo.length=0
      back.start(f,eye,focus)
      for(const mesh of live) {
        if(!gpu.film && !index && mesh.material.mobile) continue
        if(mesh.material.uniforms.uStep?.value>spec.step) continue
        if(mesh.frustumCulled && !frustum.intersectsObject(mesh)) continue
        todo.push(mesh)
      }
    } else {
      back.place(eye)
      f.renderer.setRenderTarget(back.target)
    }
    let cost=0
    while(todo.length) {
      const mesh=todo.pop()!
      if(!live.has(mesh)) continue
      cost+=triangles(mesh)
      add(mesh)
      if(!full && (cost>=shadowTriangles || paints.length>=shadowCalls)) break
    }
    submit(f,back.camera)
    if(!todo.length) {
      map.back=map.front
      map.front=back
    }
  }
  let turn=0
  const turns=[0,1,0,2]
  function render(f:Frame) {
    const {uniforms:u,camera,renderer}=f
    const sun=u.uSun.value
    u.uShadowStrength.value.setScalar(0)
    // In a take that runs through dawn or dusk the shadows must be gone before the key light changes hands.
    const low=u.uSolar.value.y, shown=!gpu.film || !u.uOwnDay.value ? 1 :
      low>0 ? MathUtils.smoothstep(low,0,.08) : MathUtils.smoothstep(-low,.06,.2)
    u.uShadowScale.value.set(gpu.film ? 2 : 1,gpu.film ? 4 : 1,shown)
    eye.set(...f.eye)
    if(!gpu.queue.controlled || f.frame==='surface') mountains.update(f,eye)
    if(f.frame!=='surface' || sun.y<=0) return
    focus.copy(u.uTraveller.value)
    if(!focus.lengthSq()) focus.copy(eye)
    u.uShadowCentre.value.copy(focus).sub(eye).applyMatrix4(camera.matrixWorldInverse)
    u.uToLight.value.copy(sun).transformDirection(camera.matrixWorldInverse)
    const city=u.uCityDepth.value
    u.uCityDepth.value=null
    f.scene.traverseVisible(object=>{
      if(!(object instanceof Mesh) || !object.material.visible || !object.material.caster.visible) return
      live.add(object)
      if(object.material.mobile) actors.push(object)
    })
    if(gpu.film || !gpu.queue.controlled) {
      for(let i=0;i<maps.length;i++) refresh(f,i,true)
    } else {
      refresh(f,turns[turn],false)
      turn=(turn+1)%turns.length
    }
    for(let i=0;i<maps.length;i++) {
      const {front}=maps[i]
      const offset=front.centre.distanceTo(focus)/specs[i].radius
      const valid=front.light.distanceToSquared(sun)<.02 && offset<.9
      if(valid) {
        u.uShadowStrength.value.setComponent(i,Math.min(1,1.08-offset))
        front.project(u.uShadowSpace.value[i],eye,camera.matrixWorld)
      }
    }
    const near=maps[0].front
    u.uNearShadow.value=u.uShadowStrength.value.x ? near.depth : null
    if(!gpu.film && actors.length && u.uShadowStrength.value.x) {
      // Only the moving silhouettes need repainting between static refreshes.
      moving.depth.compareFunction=near.depth.compareFunction
      renderer.initRenderTarget(moving.target)
      renderer.copyTextureToTexture(near.depth,moving.depth)
      renderer.setRenderTarget(moving.target)
      for(const mesh of actors) add(mesh)
      submit(f,near.camera)
      u.uNearShadow.value=moving.depth
    }
    u.uMiddleShadow.value=u.uShadowStrength.value.y ? maps[1].front.depth : null
    u.uFarShadow.value=u.uShadowStrength.value.z ? maps[2].front.depth : null
    u.uCityDepth.value=city
    live.clear()
    actors.length=0
  }
  return {passes:[{
    stage:'cascades',render,setSize(){},screens:()=>[mountains.material],
    dispose() {
      for(const {front,back} of maps) {
        front.target.dispose()
        back.target.dispose()
      }
      moving.target.dispose()
      mountains.dispose()
    },
  },occlusionPass(gpu)]}
}
