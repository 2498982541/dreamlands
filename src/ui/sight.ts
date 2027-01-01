import { DoubleSide, GLSL3, Mesh, Vector3, Quaternion, RawShaderMaterial, WebGLRenderTarget } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import type { Frame, RenderPass } from '../render/graph.ts'
import type { SiteDef, View } from '../core/site.ts'
import { screenVertex } from '../render/shaders.ts'
import { stableId } from '../core/random.ts'
import { short, step } from '../core/mesh.ts'

// Sample the depth-tested id attachment of the player's main pass. The grid is in
// viewport fractions so its cost and the denominator are independent of resolution.
export function sight(onFresh?:()=>void) {
  const w=192,h=108
  const target=new WebGLRenderTarget(w,h,{depthBuffer:false})
  const ids=new Uint32Array(w*h)
  const bytes=new Uint8Array(ids.buffer)
  const quad=new FullScreenQuad(new RawShaderMaterial({
    glslVersion:GLSL3,depthTest:false,depthWrite:false,
    uniforms:{objects:{value:null}},vertexShader:screenVertex,
    fragmentShader:`
      precision highp float;
      precision highp int;
      uniform highp usampler2D objects;
      in vec2 vUv;
      out vec4 frag;
      void main() {
        uint id=texture(objects,vUv).r;
        frag=vec4((uvec4(id) >> uvec4(0,8,16,24)) & 255u)/255.;
      }`,
  }))
  // A subject seen through something has no place in the main id attachment. The
  // translucent ship casts no opaque depth, so its silhouette is tested against
  // the mountain. Water does cast depth, so what lies under it is drawn over it.
  const veil=new RawShaderMaterial({
    glslVersion:GLSL3,side:DoubleSide,depthTest:false,depthWrite:false,
    uniforms:{uOffset:{value:null},depth:{value:null},uId:{value:0},under:{value:false},reversed:{value:true}},
    vertexShader:`precision highp float;
      uniform mat4 modelViewMatrix,projectionMatrix;
      uniform vec3 uOffset;
      in vec3 position;
      void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(uOffset+position*${short*step},1.);}`,
    fragmentShader:`precision highp float;
      precision highp int;
      uniform highp sampler2D depth;
      uniform uint uId;
      uniform bool under,reversed;
      out vec4 frag;
      void main(){
        float behind=texture(depth,gl_FragCoord.xy/vec2(${w}.,${h}.)).r-gl_FragCoord.z;
        if(!under && (reversed ? behind>0. : behind<0.)) discard;
        frag=vec4((uvec4(uId) >> uvec4(0,8,16,24)) & 255u)/255.;
      }`,
  })
  const counts=new Map<number,number>()
  const gaze=new Quaternion(), origin=new Vector3(), eye=new Vector3()
  let frame='', generation=0, serial=0, confirm=0, freshPose=false
  function invalidate() {
    generation++
    valid=false
    next=0
    confirm=0
  }
  function requestSight() {
    freshPose=false
    confirm=serial+1
    requested=true
    next=0
  }
  let release:(()=>void)|undefined
  let next=0,requested=true,busy=false,valid=false
  let hour=0
  // The traveller may stand outside the site whose subject is in sight.
  let sites:readonly SiteDef[]=[], veils:{id:string; reveal:NonNullable<View['reveal']>}[]=[]
  function watch(defs:readonly SiteDef[]) {
    sites=defs
    veils=defs.flatMap(({id,views})=>views.flatMap(({reveal})=>reveal?.veil ? [{id,reveal}] : []))
  }
  function inHours(hours:readonly [number,number]) {
    const [start,end]=hours
    return start===end || (start<end ? hour>=start&&hour<end : hour>=start||hour<end)
  }
  function visibleShare(site:string,name:string,fresh=false) {
    requested=true
    if(!valid || (fresh&&!freshPose)) return 0
    const reveal=sites.find(s=>s.id===site)?.views.find(view=>view.reveal?.target===name)?.reveal
    if(reveal?.hours&&!inHours(reveal.hours)) return 0
    return (counts.get(stableId(/^(traveller|world)\//.test(name) ? name : site+'/'+name))??0)/ids.length
  }
  let sampleFrame=""
  const pass:RenderPass={
    stage:'post',
    setSize:invalidate,
    render({camera,renderer,gpu,targets,scene,uniforms,eye:pos,frame:id}:Frame) {
      hour=uniforms.uTime.value/3600%24
      eye.set(...pos)
      frame=id
      freshPose=false
      if(valid&&(sampleFrame!==frame||origin.distanceToSquared(eye)>16||Math.abs(camera.quaternion.dot(gaze))<.99985)) valid=false
      if(!requested) return
      const now=performance.now()
      if(busy||now<next) return
      next=now+40
      requested=false
      busy=true
      release??=gpu.queue.reserve('targets',ids.byteLength*2+60)
      const pose=camera.quaternion.clone(), from=eye.clone(), epoch=generation, index=++serial
      const previous=renderer.getRenderTarget()
      const material=quad.material as RawShaderMaterial
      material.uniforms.objects.value=targets.id
      renderer.setRenderTarget(target)
      quad.render(renderer)
      for(const {id,reveal} of veils) {
        if(reveal.hours&&!inHours(reveal.hours)) continue
        const subject=stableId(id+'/'+reveal.target)
        scene.getObjectByName(id)?.traverseVisible(object=>{
          if(!(object instanceof Mesh) || object.material.uniforms?.uId?.value!==subject) return
          const own=object.material, {arrived}=own.uniforms
          // The sea over a drowned subject clears only near the full moon (render/realms/water.ts).
          if(arrived ? arrived.value<.25 : pos[1]<0 || Math.cos(2*Math.PI*uniforms.uDay.value.z)>-.72) return
          veil.uniforms.under.value=!arrived
          veil.uniforms.reversed.value=renderer.capabilities.reversedDepthBuffer
          veil.uniforms.uOffset.value=own.uniforms.uOffset.value
          veil.uniforms.depth.value=targets.visibility.depthTexture
          veil.uniforms.uId.value=subject
          object.material=veil
          renderer.render(object,camera)
          object.material=own
        })
      }
      const read=renderer.readRenderTargetPixelsAsync(target,0,0,w,h,bytes)
      renderer.setRenderTarget(previous)
      void read.then(()=>{
        busy=false
        if(epoch!==generation||frame!==id||from.distanceToSquared(eye)>16||Math.abs(camera.quaternion.dot(pose))<.99985) return
        counts.clear()
        for(const id of ids) if(id) counts.set(id,(counts.get(id)??0)+1)
        gaze.copy(pose)
        origin.copy(from)
        sampleFrame=id
        valid=true
        if(confirm&&index>=confirm) {
          confirm=0
          freshPose=true
          onFresh?.()
        }
      })
    },
    dispose() {
      invalidate()
      target.dispose()
      quad.material.dispose()
      veil.dispose()
      quad.dispose()
      release?.()
    },
  }
  return {visibleShare,requestSight,invalidate,watch,pass}
}
