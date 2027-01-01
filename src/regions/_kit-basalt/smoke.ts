import { FrontSide, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { MaterialFactory } from '../../render/material.ts'

// The breath of the chimneys, one bank over the whole town. From the plain it
// is seen before the towers. It thins out before the walker stands under it.
const factory:MaterialFactory=()=>({
  side:FrontSide, discard:'bool clipped(){return false;}',
  vertex:`
    uniform float uTime;
    out vec2 bank; out float veil;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
      vec3 centre=(modelViewMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
      float s=length(instanceMatrix[0].xyz), d=length(centre);
      veil=smoothstep(70.,260.,d);
      bank=vec2(p.x*s,p.y*s)*.006+instanceMatrix[3].xz*.13;
      vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);
      vec3 right=normalize(cross(up,-normalize(centre)));
      p=transpose(mat3(modelViewMatrix))*(right*p.x+up*p.y*.42);
      p.x+=.02*sin(uTime*.004+instanceMatrix[3].x);
    }`,
  surface:`
    in vec2 bank; in float veil;
    uniform float uTime;
    uniform vec3 uHorizon;
    uniform highp sampler2D uNoise;
    float density;
    vec3 surface() {
      vec2 q=vUv*2.-1., s=vec2(textureSize(uNoise,0));
      vec2 drift=vec2(uTime*.0011,-uTime*.0004);
      vec4 a=texture(uNoise,(bank*vec2(5.,9.)+drift)/s), b=texture(uNoise,(bank*vec2(17.,31.)+a.rg*3.+2.*drift)/s);
      float mass=.6*a.b+.4*b.g;
      density=veil*.85*smoothstep(1.,.15,length(q))*smoothstep(.28,.62,mass);
      return uHorizon*(.34+.6*b.r*mass+.2*smoothstep(-.2,.9,q.y));
    }`,
  alpha:'density',
})

export function smoke(banks:readonly { at:Vec3; size:number }[]) {
  const mesh=new InstancedMesh(new PlaneGeometry(1,1),new MeshBasicMaterial(),banks.length)
  mesh.name='smoke'
  mesh.frustumCulled=false
  for(const [i,{ at,size }] of banks.entries()) mesh.setMatrixAt(i,new Matrix4().makeScale(size,size,size).setPosition(...at))
  return { mesh,factory }
}
