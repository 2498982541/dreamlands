import {
  GLSL3, HalfFloatType, Matrix4, NearestFilter, RawShaderMaterial, RedIntegerFormat, UnsignedIntType,
  Vector2, Vector3, WebGLRenderTarget,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { stableId } from '../core/random.ts'
import type { Frame } from './graph.ts'
import type { Resources } from './resources.ts'
import { screenVertex } from './shaders.ts'
import type { Targets } from './targets.ts'

const resolve = `
precision highp float;
precision highp int;
uniform highp sampler2D image, history, metres, motion;
uniform highp usampler2D ids, previousIds;
uniform mat4 toPrevious, previousProjection, cameraWorld, inverseProjection;
uniform vec2 offset, uResolution;
uniform float trust;
uniform bool still;
in vec2 vUv;
layout(location=0) out vec4 result;
layout(location=1) out uint owner;

vec3 opponent(vec3 c) {
  return vec3(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),.5*c.g-.25*(c.r+c.b));
}
vec3 rgb(vec3 v) { return vec3(v.x+v.y-v.z,v.x+v.z,v.x-v.y-v.z); }

void main(){
  ivec2 i=ivec2(gl_FragCoord.xy);
  float z=texelFetch(metres,i,0).r;
  owner=texelFetch(ids,i,0).r;
  // History is always on the unjittered pixel grid.
  vec2 at=vUv+offset;
  vec3 c=texture(image,at).rgb;
  result=vec4(c,z);
  if(trust==0.) {
    // The same ray can round differently in hardware texture filtering.
    // Hold sub-perceptual changes against the last printed colour. The
    // threshold is absolute, so even a slow change of light gets through.
    if(still && texelFetch(previousIds,i,0).r==owner) {
      vec4 h=texelFetch(history,i,0);
      if(abs(h.a-z)<=.001*z && all(lessThan(abs(sqrt(c)-sqrt(h.rgb)),vec3(.011))))
        result.rgb=h.rgb;
    }
    return;
  }
  vec4 ray=inverseProjection*vec4(vUv*2.-1.,.5,1.);
  vec3 move=texelFetch(motion,i,0).xyz;
  vec3 p=mat3(cameraWorld)*ray.xyz/(-ray.z);
  vec4 old=toPrevious*(z>0.?vec4(p*z+move,1.):vec4(p,0.));
  vec4 clip=previousProjection*old;
  vec2 uv=clip.xy/clip.w*.5+.5;
  if(clip.w<=0. || any(greaterThanEqual(abs(uv-.5),vec2(.5)))) return;
  ivec2 j=ivec2(uv*uResolution);
  if(texelFetch(previousIds,j,0).r!=owner) return;
  float depth=texelFetch(history,j,0).a;
  if(z>0. && abs(depth+old.z)>.009*clip.w+.006) return;
  vec3 h=opponent(texture(history,uv).rgb);
  vec2 px=1./uResolution;
  vec3 a=opponent(texture(image,at+vec2(px.x,0.)).rgb);
  vec3 b=opponent(texture(image,at-vec2(px.x,0.)).rgb);
  vec3 d=opponent(texture(image,at+vec2(0.,px.y)).rgb);
  vec3 e=opponent(texture(image,at-vec2(0.,px.y)).rgb);
  vec3 f=opponent(c);
  vec3 mean=(a+b+d+e+f)*.2;
  vec3 sigma=sqrt(max(vec3(0.),(a*a+b*b+d*d+e*e+f*f)*.2-mean*mean));
  float speed=length((uv-vUv)*uResolution);
  float weight=trust*mix(.84,.46,smoothstep(6.,56.,speed));
  // Never borrow a bright sky sample through a moving hem, even where
  // the nearest depth agrees but the bilinear footprint straddles it.
  bool cloak=owner==${stableId('traveller/dreamer')}u;
  vec3 radius=(cloak ? .87 : 1.55)*sigma+vec3(.0016);
  vec3 excess=abs(h-mean)/radius;
  float outside=max(excess.x,max(excess.y,excess.z));
  h=mean+(h-mean)/max(1.,outside);
  weight*=1.-.86*smoothstep(1.45,4.,outside);
  result.rgb=mix(c,max(vec3(0.),rgb(h)),cloak ? weight*.57 : weight);
}
`

function storage() {
  const target=new WebGLRenderTarget(1,1,{count:2,type:HalfFloatType,depthBuffer:false})
  const id=target.textures[1]
  id.format=RedIntegerFormat
  id.type=UnsignedIntType
  id.internalFormat='R32UI'
  id.minFilter=id.magFilter=NearestFilter
  return target
}

// Centred, paired subpixel samples. A stationary eye always gets the original
// four MSAA locations and the original unfiltered print.
const sequence:[number,number][]=[[1,-3],[-1,3],[3,1],[-3,-1],[1,3],[-1,-3],[-3,1],[3,-1]]

export function temporal(gpu:Resources,targets:Targets) {
  let read=storage(), write=storage(), sample=0, layer:Frame['frame'] | undefined
  const lastEye=new Vector3(), delta=new Vector3()
  const cameraWorld=new Matrix4(), toPrevious=new Matrix4(), previousProjection=new Matrix4()
  const inverseProjection=new Matrix4(), offset=new Vector2()
  const uniforms={
    history:{value:read.texture}, previousIds:{value:read.textures[1]}, image:{value:targets.colour.texture},
    ids:{value:targets.id}, metres:{value:targets.distance}, motion:{value:targets.motion},
    offset:{value:offset}, trust:{value:0}, still:{value:false}, uResolution:gpu.frame.uResolution,
    cameraWorld:{value:cameraWorld}, toPrevious:{value:toPrevious},
    previousProjection:{value:previousProjection}, inverseProjection:{value:inverseProjection},
  }
  const material=new RawShaderMaterial({glslVersion:GLSL3,uniforms,vertexShader:screenVertex,fragmentShader:resolve,
    depthTest:false,depthWrite:false})
  const quad=new FullScreenQuad(material)
  const projection=new Matrix4()
  let release:()=>void
  function resize(w:number,h:number) {
    release?.()
    release=gpu.queue.reserve('targets',w*h*2*(8+4))
    read.setSize(w,h)
    write.setSize(w,h)
    layer=undefined
  }
  function begin({camera,eye,frame,uniforms:u}:Frame) {
    delta.set(...eye).sub(lastEye)
    const moved=delta.lengthSq()>1e-9 ||
      cameraWorld.elements.some((v,i)=>Math.abs(v-camera.matrixWorld.elements[i])>1e-6)
    const valid=layer===frame && delta.lengthSq()<100 && previousProjection.equals(camera.projectionMatrix)
    uniforms.still.value=valid && !moved && !uniforms.trust.value
    uniforms.trust.value=+(valid && moved)
    u.uEyeDelta.value.copy(delta)
    toPrevious.copy(cameraWorld).invert()
    toPrevious.setPosition(delta.applyMatrix4(toPrevious))
    cameraWorld.copy(camera.matrixWorld)
    previousProjection.copy(camera.projectionMatrix)
    inverseProjection.copy(camera.projectionMatrixInverse)
    lastEye.set(...eye)
    layer=frame
    offset.set(0,0)
    if(valid && moved) {
      offset.set(...sequence[sample++%sequence.length]).multiplyScalar(.1).divide(u.uResolution.value)
      const m=camera.projectionMatrix.elements
      m[8]-=offset.x*2
      m[9]-=offset.y*2
      u.uInvProjection.value.copy(camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert())
    }
  }

  function render(f:Frame) {
    const {camera,renderer}=f
    projection.copy(camera.projectionMatrix)
    renderer.initRenderTarget(read)
    f.uniforms.uPreviousTime.value=f.uniforms.uTime.value
    uniforms.image.value=f.input
    uniforms.history.value=read.texture
    uniforms.previousIds.value=read.textures[1]
    renderer.setRenderTarget(write)
    quad.render(renderer)
    const old=read
    read=write
    write=old
    camera.projectionMatrix.copy(previousProjection)
    camera.projectionMatrixInverse.copy(inverseProjection)
    f.uniforms.uInvProjection.value.copy(inverseProjection)
    f.input=read.texture
  }
  function dispose() {
    release()
    read.dispose()
    write.dispose()
    material.dispose()
    quad.dispose()
  }
  return {material,begin,render,resize,dispose,projection,trust:uniforms.trust}
}
