import { FrontSide, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { MaterialFactory } from '../../render/material.ts'

// The air round a flame. Far off it keeps a few pixels, so that a row of
// lights still leads the eye when the lanterns themselves are lost.
const factory:MaterialFactory=()=>({
  side:FrontSide, discard:'bool clipped(){return false;}',
  vertex:`
    out float strength;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      strength=length(instanceMatrix[1].xyz);
      float d=length((modelViewMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz);
      p=transpose(mat3(modelViewMatrix))*(p*max(1.,d/170.))/strength;
    }`,
  surface:`
    in float strength;
    uniform float uTime,uHazeDistance;
    float halo;
    vec3 surface() {
      vec2 q=vUv-.5;
      float d=dot(q,q)*4.;
      halo=(.5*exp(-26.*d)+.10*exp(-5.*d))*max(0.,1.-d)*strength*mix(1.,.6,smoothstep(60.,240.,length(vView)))*(.95+.05*sin(uTime*.4+strength*90.))*exp(-length(vView)/(3.*uHazeDistance));
      return vec3(1.5,.92,.42);
    }`,
  alpha:'halo',
})

export function glow(flames:readonly { at:Vec3; power:number }[]) {
  const mesh=new InstancedMesh(new PlaneGeometry(2.6,2.6),new MeshBasicMaterial(),flames.length)
  mesh.name='glow'
  mesh.frustumCulled=false
  for(const [i,{ at,power }] of flames.entries()) mesh.setMatrixAt(i,new Matrix4().makeScale(power,power,power).setPosition(...at))
  return { mesh,factory }
}
