import { HalfFloatType, Mesh, MeshBasicMaterial, NearestFilter, RedFormat, Scene, WebGLRenderTarget } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import type { SurfaceMaterial } from '../../render/material.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { depthPaint } from '../celephais/depth.ts'

// The shafts lean across one another. Cull against their actual faces, leaving the
// contour to MSAA wherever the nearest samples disagree.
export const occluded=`
  uniform highp sampler2D uCityDepth;
  uniform vec2 uResolution;
  bool clipped() {
    vec2 uv=gl_FragCoord.xy/uResolution;
    vec2 px=.5/vec2(textureSize(uCityDepth,0));
    vec4 d=vec4(texture(uCityDepth,uv+px).r,texture(uCityDepth,uv-px).r,
                texture(uCityDepth,uv+vec2(px.x,-px.y)).r,texture(uCityDepth,uv+vec2(-px.x,px.y)).r);
    float farthest=max(max(d.x,d.y),max(d.z,d.w));
    return all(greaterThan(d,vec4(0.)))&&-vView.z>farthest*1.012+.12;
  }
`
export async function streets({gpu,site,root}:SiteRuntime) {
  const scene=new Scene()
  scene.matrixWorldAutoUpdate=false
  const walls:Mesh[]=[]
  for(const name of ['towers','paving','quay']) {
    root.getObjectByName(name)!.traverse(m=>{if(m instanceof Mesh) walls.push(m)})
  }
  await Promise.all(walls.map(async m=>{
    const mesh=new Mesh(m.geometry,new MeshBasicMaterial())
    const offset=(m.material as SurfaceMaterial).uniforms.uOffset.value.toArray()
    await gpu.mesh(mesh,{site,chunk:{name:'walls',offset},factory:depthPaint})
    scene.add(mesh)
  }))
  const target=new WebGLRenderTarget(1280,720,{type:HalfFloatType,format:RedFormat,
    minFilter:NearestFilter,magFilter:NearestFilter})
  const free=gpu.queue.reserve('targets',1280*720*6)
  const zero=new Float32Array(4)
  const stop=beforePlants(gpu,({frame,renderer,camera,uniforms})=>{
    if(frame!=='moon'||!root.visible) return
    for(const m of scene.children) m.matrixWorld.copy(root.matrixWorld)
    const prior=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    const gl=renderer.getContext() as WebGL2RenderingContext
    gl.clearBufferfv(gl.COLOR,0,zero)
    renderer.clearDepth()
    renderer.render(scene,camera)
    renderer.setRenderTarget(prior)
    uniforms.uCityDepth.value=target.texture
  })
  return ()=>{
    stop()
    for(const m of scene.children as Mesh[]) (m.material as SurfaceMaterial).dispose()
    free()
    target.dispose()
  }
}
