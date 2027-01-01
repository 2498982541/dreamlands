import { HalfFloatType, RawShaderMaterial, GLSL3, Vector3, WebGLRenderTarget } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { end, join, origin } from '../../regions/onyx-path/track.ts'
import type { RenderExtension } from '../graph.ts'
import type { Resources } from '../resources.ts'
import { screenVertex } from '../shaders.ts'

// Slow banks in the depth of the giants' quarry. A ray is followed until the
// stone or the mist ends it, so there is no floor to be found from anywhere.
const banks=(depth:string)=>`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 frag;
uniform highp sampler2D image,distances;
uniform sampler2D uNoise;
uniform mat4 cameraWorld;
uniform vec3 eye;
uniform float uTime;
${depth}
const vec3 lo=vec3(-915.,-1500.,${(end-6).toFixed(1)}), hi=vec3(6.,-62.,${(join+4).toFixed(1)});
vec4 field(vec2 p) { return textureLod(uNoise,p/128.,0.); }
void main() {
  vec4 c=texelFetch(image,ivec2(gl_FragCoord.xy),0);
  frag=c;
  vec3 ray=fromDepth(vUv,.5);
  float z=texelFetch(distances,ivec2(gl_FragCoord.xy),0).r, slant=length(ray)/-ray.z;
  vec3 d=mat3(cameraWorld)*normalize(ray);
  vec3 a=(lo-eye)/d, b=(hi-eye)/d, near=min(a,b), far=max(a,b);
  float from=max(0.,max(near.x,max(near.y,near.z))), to=min(far.x,min(far.y,far.z));
  if(z>0.) to=min(to,z*slant);
  if(to<=from) return;
  float t=uTime/30.;
  // Nothing is seen beyond 260 m of the thick of it.
  to=min(to,max(from,(-330.-eye.y)/d.y*step(1.e-3,-d.y))+300.+step(-1.e-3,d.y)*900.);
  const int steps=14;
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float clear=1.;
  vec3 light=vec3(0.);
  float last=from;
  for(int i=0;i<steps;i++) {
    // Most of the way to the deep is empty. Sample it thinly.
    float s=(float(i)+.25+.5*jitter)/float(steps), end=mix(from,to,(float(i)+1.)/float(steps));
    vec3 p=eye+d*mix(from,to,s);
    float deep=-p.y;
    vec4 slow=field(p.xz*.0072+vec2(.021*t,-.013*t)+p.y*.004);
    vec4 quick=field(p.xz*.021+slow.rg*1.4+vec2(-.034*t,.027*t)-p.y*.011);
    float bank=.64*slow.b+.36*quick.a;
    // The top of the mist rises and sinks like a chest.
    float line=212.+13.*sin(t*.314)+84.*(slow.a-.5)+46.*(quick.g-.5);
    float body=smoothstep(0.,150.,deep-line);
    float thick=.0021*smoothstep(62.,230.,deep)*(.5+bank)+.021*body*smoothstep(.36,.66,bank)+.018*smoothstep(330.,470.,deep);
    float part=1.-exp(-thick*(end-last));
    // Something below brightens and fades, never all of it at once.
    float beat=.5+.5*sin(t*.317+6.2*slow.r+.004*p.x);
    float glow=.12+.88*beat*beat*smoothstep(.3,.68,slow.g);
    float under=smoothstep(120.,390.,deep)*(1.-.55*smoothstep(400.,640.,deep));
    vec3 violet=mix(vec3(.026,.019,.046),vec3(.185,.1,.33),glow*under);
    violet*=.3+2.1*pow(smoothstep(.3,.72,.62*slow.b+.38*quick.b),1.5);
    light+=clear*part*violet*(.25+.75*under);
    clear*=1.-part;
    last=end;
  }
  float cover=1.-clear;
  frag=vec4(c.rgb*clear+light,max(c.a,cover));
}`

export default function install(gpu:Resources):RenderExtension {
  const target=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false})
  const quad=new FullScreenQuad()
  const eye=new Vector3()
  let release:(()=>void)|undefined
  const material=new RawShaderMaterial({
    glslVersion:GLSL3,vertexShader:screenVertex,fragmentShader:banks(gpu.depth),depthTest:false,depthWrite:false,
    uniforms:{...gpu.frame,image:{value:null},distances:gpu.frame.uSeen,cameraWorld:{value:null},eye:{value:eye}},
  })
  quad.material=material
  return {passes:[{
    stage:'clouds',screens:()=>[material],
    setSize(w,h) {
      release?.()
      release=undefined
      target.setSize(w,h)
    },
    render(f) {
      if(f.frame!=='surface') return
      eye.set(f.eye[0]-origin[0],f.eye[1]-origin[1],f.eye[2]-origin[2])
      if(Math.hypot(eye.x+450,eye.y,eye.z+430)>3600) return
      release??=gpu.queue.reserve('targets',target.width*target.height*8)
      material.uniforms.image.value=f.input
      material.uniforms.cameraWorld.value=f.camera.matrixWorld
      f.renderer.setRenderTarget(target)
      quad.render(f.renderer)
      return target.texture
    },
    dispose() {
      release?.()
      target.dispose()
      material.dispose()
      quad.dispose()
    },
  }]}
}
