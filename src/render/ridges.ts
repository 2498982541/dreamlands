import { GLSL3, HalfFloatType, RawShaderMaterial, RedFormat, Vector2, Vector3, WebGLRenderTarget, type Texture } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { field } from '../core/coordinates.ts'
import type { Frame } from './graph.ts'
import { ridgeSide, ridgeSpan, ridgeSteps } from './light.ts'
import type { Resources } from './resources.ts'
import { screenVertex } from './shaders.ts'

// Store the height at which the ray first clears all distant ridges. Unlike
// a ground mask this also shadows roofs, masts and travellers on the slope.
const fragmentShader=`
precision highp float;
precision highp int;
uniform highp sampler2D heights;
uniform vec2 origin;
uniform vec3 light;
out float horizon;

void main() {
  vec2 xy=origin+gl_FragCoord.xy;
  vec2 scale=1./vec2(textureSize(heights,0));
  vec3 dir=light/max(.001,length(light.xz));
  float reach=7.;
  horizon=-3000.;
  for(int i=0;i<${ridgeSteps};i++) {
    vec2 uv=(xy+dir.xz*reach)*scale;
    vec3 code=textureLod(heights,uv,0.).rgb;
    float h=code.b>.5 || any(greaterThan(abs(uv-.5),vec2(.5))) ?
      -3000. : dot(code.rg,vec2(.125,32.)*255.)-3000.;
    float drop=reach*dir.y*${field.step}.;
    horizon=max(horizon,h-drop);
    reach*=1.15;
  }
}`

export function ridges(gpu: Resources) {
  const target=new WebGLRenderTarget(ridgeSide,ridgeSide,{format:RedFormat,type:HalfFloatType,depthBuffer:false})
  const release=gpu.queue.reserve('targets',ridgeSide**2*2)
  const centre=new Vector3(), light=new Vector3(), origin=new Vector2()
  const heights={value:null as Texture|null}
  const material=new RawShaderMaterial({
    glslVersion:GLSL3,vertexShader:screenVertex,fragmentShader,depthTest:false,depthWrite:false,
    uniforms:{heights,origin:{value:origin},light:{value:light}},
  })
  const quad=new FullScreenQuad(material)
  function update({renderer,camera,uniforms:u}:Frame,eye:Vector3) {
    const base=u.uHeights.value
    const space=u.uRidgeSpace.value
    if(!base) {
      space.makeTranslation(-1,0,-1).scale(zero)
      return
    }
    const sun=u.uSun.value
    if(base!==heights.value || centre.distanceToSquared(eye)>(gpu.film ? field.step : 192)**2 || light.distanceToSquared(sun)>.0025**2 || !gpu.queue.controlled) {
      centre.copy(eye).divideScalar(field.step).round().multiplyScalar(field.step)
      light.copy(sun)
      heights.value=base
      origin.set((centre.x-field.minX)/field.step-ridgeSide/2,(centre.z-field.minZ)/field.step-ridgeSide/2)
      renderer.setRenderTarget(target)
      quad.render(renderer)
      u.uRidge.value=target.texture
    }
    space.makeScale(1/ridgeSpan,1,1/ridgeSpan)
      .setPosition(.5+(eye.x-centre.x)/ridgeSpan,eye.y,.5+(eye.z-centre.z)/ridgeSpan)
      .multiply(camera.matrixWorld)
  }
  return {material,update,dispose(){
    release()
    target.dispose()
    quad.dispose()
    material.dispose()
  }}
}
const zero=new Vector3()
