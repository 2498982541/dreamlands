import {
  GLSL3, HalfFloatType, Mesh, type Object3D, NearestFilter, RawShaderMaterial, RedFormat, Scene, WebGLRenderTarget,
} from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { SurfaceMaterial } from '../../render/material.ts'
import type { Resources } from '../../render/resources.ts'

const solids=new Set(['white-roofs','pine','elm','peach','roses','hedge','withered','arbours','garlands','blossom',
  'akariel','galleries','endless-wall','spires','pier','crystal-arch','quartz','moon-pavilion','pagodas'])
const detail=new Set(['tiles','gilt','capitals','pall','silver-air','sleepers','lilies','petal-fall',
  'clerestories','white-walks','banks'])

// Only reject fragments hidden in all four neighbouring samples. A single
// depth sample leaks a bright outline at silhouettes under multisampling.
const mask=`
  uniform highp sampler2D coastDepth;
  uniform vec2 uResolution;
  bool clipped(){
    vec2 uv=gl_FragCoord.xy/uResolution;
    vec2 d=vec2(.5)/vec2(textureSize(coastDepth,0));
    vec2 e=vec2(d.x,-d.y);
    float a=max(texture(coastDepth,uv+d).r,texture(coastDepth,uv-d).r);
    float b=max(texture(coastDepth,uv+e).r,texture(coastDepth,uv-e).r);
    return outsideSurface() || -vView.z>max(a,b)*1.004+.056;
  }
`

const active=new WeakMap<Resources,ReturnType<typeof pass>>()

function pass(gpu:Resources) {
  const roots=new Set<SiteRuntime['root']>()
  const scene=new Scene()
  scene.matrixWorldAutoUpdate=false
  const target=new WebGLRenderTarget(1280,720,{type:HalfFloatType,format:RedFormat,
    minFilter:NearestFilter,magFilter:NearestFilter})
  const release=gpu.queue.reserve('targets',1280*720*6)
  const far=new Float32Array([60000,0,0,0])
  const originals:SurfaceMaterial[]=[]
  const prepared=new WeakMap<SurfaceMaterial,RawShaderMaterial>()
  function prepare(m:SurfaceMaterial) {
    const depth=new RawShaderMaterial({glslVersion:GLSL3,uniforms:m.uniforms,defines:m.defines,side:m.side,
      vertexShader:m.vertexShader,fragmentShader:`precision highp float;
        in vec3 vView;
        out vec4 frag;
        void main(){ frag=vec4(-vView.z); }`})
    m.addEventListener('dispose',()=>depth.dispose())
    m.uniforms.coastDepth={value:target.texture}
    // Instance cells may swap materials between frames. Keep both passes on the same coverage.
    const coverage='#define clipped outsideSurface\n'+m.coverage+'\n#undef clipped\n'+mask
    for(const program of [m,m.visibility]) {
      program.fragmentShader=program.fragmentShader.replace(m.coverage,coverage)
      program.needsUpdate=true
    }
    m.coverage=coverage
    prepared.set(m,depth)
    return depth
  }
  function collect(object:Object3D) {
    if(!(object instanceof Mesh) || !(object.material instanceof SurfaceMaterial)) return
    const name=object.name||object.parent!.name
    const cast=solids.has(name)
    if(!cast&&!detail.has(name)&&!name.startsWith('near-')) return
    const original=object.material
    const depth=prepared.get(original)??prepare(original)
    if(!cast) return
    object.material=depth
    scene.children.push(object)
    originals.push(original)
  }
  const stop=beforePlants(gpu,({renderer,camera,frame})=>{
    if(frame!=='surface') return
    for(const root of roots) if(root.parent!.visible) root.traverseVisible(collect)
    if(!scene.children.length) return
    const old=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    const gl=renderer.getContext() as WebGL2RenderingContext
    gl.clearBufferfv(gl.COLOR,0,far)
    renderer.clearDepth()
    renderer.render(scene,camera)
    renderer.setRenderTarget(old)
    for(let i=0;i<originals.length;i++) (scene.children[i] as Mesh).material=originals[i]
    scene.children.length=originals.length=0
  })
  return {roots,dispose(){
    stop()
    release()
    target.dispose()
    active.delete(gpu)
  }}
}

export function shelter({gpu,root}:SiteRuntime) {
  if(!active.has(gpu)) active.set(gpu,pass(gpu))
  const shared=active.get(gpu)!
  shared.roots.add(root)
  return ()=>{
    shared.roots.delete(root)
    if(!shared.roots.size) shared.dispose()
  }
}
