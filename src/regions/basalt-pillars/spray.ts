import { FrontSide, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from 'three'
import { random } from '../../core/random.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { edge } from '../../render/extensions/water.ts'
import { origin } from './range.ts'

const vertex=`
  uniform float uWaveTime;
  out float power;
  out vec2 seed;
  ${edge}
  void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
    seed=instanceMatrix[3].xy;
    float z=${origin[2]}+instanceMatrix[3].z;
    float r=instanceMatrix[0].x;
    float life=fract(seed.x+uWaveTime*(.11+.14*seed.y));
    // Thrown up where the water bends over, carried out and drawn down by the fall.
    float out0=life*r*2.6-r*.5;
    float h=r*(.75*sin(3.1416*life)-1.5*life*life*life);
    vec3 center=vec3(brink(z)- ${origin[0]}.-out0,h,z-${origin[2]}+life*r*.42);
    vec3 right=transpose(mat3(viewMatrix))*vec3(1,0,0);
    vec3 up=transpose(mat3(viewMatrix))*vec3(0,1,0);
    vec3 card=right*p.x*(1.+.6*seed.y)*(.6+life)+up*p.y*(.6+.8*life);
    float d=length((modelViewMatrix*vec4(center,1.)).xyz);
    power=4.*life*(1.-life)*smoothstep(2.6,8.,d/r)*(1.-smoothstep(1350.,1850.,d));
    p=(center-instanceMatrix[3].xyz)/r+card*step(.001,power);
  }`

// Spray along the lip, soft against the water it comes from.
export function spindrift() {
  const rand=random('spouts')
  const mesh=new InstancedMesh(new PlaneGeometry(),new MeshBasicMaterial(),440)
  mesh.name='spray-clouds'
  mesh.frustumCulled=false
  const m=new Matrix4()
  for(let i=0;i<mesh.count;i++) {
    const near=i%3===0
    const z=(rand()-.5)*(near?420:3450)
    const r=(.45+rand()**2)*(near?9:27)
    mesh.setMatrixAt(i,m.makeScale(r,r,r).setPosition(rand(),rand(),z))
  }
  const factory:MaterialFactory=({uniforms})=>{
    uniforms.metres=uniforms.uWesternDepth
    return {
      vertex,side:FrontSide,
      discard:`
        uniform sampler2D uNoise;
        uniform vec2 uResolution;
        in vec2 seed;
        in float power;
        float foam;
        vec4 soft(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(uNoise,(i+f+.5)/128.,0.); }
        bool clipped(){
          vec2 q=vUv-.5;
          vec4 n=soft(vUv*vec2(3.1,2.2)+seed*128.), b=soft(vUv*vec2(9.,6.)+2.*n.xy+seed.yx*128.), c=soft(vUv*vec2(31.,17.)+2.*b.xy);
          float body=1.-smoothstep(.05,.5,length(q)+.22*(n.g-.5));
          foam=body*smoothstep(.36,.78,.44*n.b+.34*b.r+.22*c.g+.18*body)*power;
          return foam<.04;
        }`,
      surface:`
        uniform sampler2D metres;
        vec3 surface(){
          float z=texture(metres,gl_FragCoord.xy/uResolution).r;
          if(z>0.) foam*=smoothstep(0.,min(18.,-.18*vView.z),z+vView.z);
          return vec3(.55,.69,.85)*(.34+.42*foam);
        }`,
      alpha:'foam*.62',
    }
  }
  return {mesh,factory}
}
