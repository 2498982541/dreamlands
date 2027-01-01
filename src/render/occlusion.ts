import { GLSL3, HalfFloatType, NearestFilter, RawShaderMaterial, RGFormat, type Texture, WebGLRenderTarget } from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import type { RenderPass } from './graph.ts'
import { ambientRadius, aoDirections, aoFilter, aoReach, aoScale, aoSteps, contactRadius } from './light.ts'
import type { Resources } from './resources.ts'
import { octGLSL, screenVertex } from './shaders.ts'

const header = `
precision highp float;
precision highp int;
uniform highp sampler2D metres;
uniform mat4 uInvProjection;
const int scale=${aoScale};
`

// Integrate the highest obstruction in each sector twice. Sharing the rays
// lets a stair lip and the vault above it both contribute to the hemisphere.
const horizon = header + octGLSL + `
uniform highp sampler2D vectors, motion;
out vec4 result;
void main() {
  ivec2 pixel=ivec2(gl_FragCoord.xy)*scale;
  float z=texelFetch(metres,pixel,0).r;
  result=vec4(0.,0.,1.,z);
  if(z<=0. || z>125.) return;
  ivec2 extent=textureSize(metres,0);
  vec2 size=vec2(extent);
  vec2 stepUV=2.*vec2(uInvProjection[0].x,uInvProjection[1].y)/size;
  vec3 ray=(uInvProjection*vec4((vec2(pixel)+.5)*2./size-1.,.5,1.)).xyz;
  ray/=-ray.z;
  vec3 n=octDecode(texelFetch(vectors,pixel,0).xy);
  n=faceforward(n,ray,n);
  float footprint=stepUV.y*z;
  float wide=${ambientRadius};
  float tight=max(${contactRadius},3.*footprint);
  vec2 falloff=1./vec2(tight*tight,wide*wide);
  // An interleaved pattern stays fixed through pauses and is averaged
  // over the reconstruction footprint. No frame-dependent random seed.
  ivec2 cell=ivec2(gl_FragCoord.xy);
  float phase=float((cell.x+2*cell.y)&3)*.25;
  float angle=6.2831853*phase/${aoDirections}.;
  vec2 dir=vec2(cos(angle),sin(angle));
  const float turn=6.2831853/${aoDirections}.;
  const mat2 rotate=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
  vec2 total=vec2(0.);
  float strongest=0.;
  ivec2 neighbour=pixel;
  for(int i=0;i<${aoDirections};i++) {
    vec2 horizon=vec2(0.);
    for(int j=0;j<${aoSteps};j++) {
      float t=(float(j)+.53+.34*phase)/${aoSteps}.;
      float radius=max(float(j+1),min(${aoReach}.,wide/footprint)*t*t*t);
      ivec2 at=clamp(pixel+ivec2(round(dir*radius)),ivec2(0),extent-1);
      ivec2 offset=at-pixel;
      float d=texelFetch(metres,at,0).r;
      vec3 delta=ray*(d-z)+vec3(vec2(offset)*stepUV*d,0.);
      float r2=dot(delta,delta);
      float inv=inversesqrt(max(1.e-8,r2));
      // A thin foreground silhouette cannot close the whole sector behind it.
      float thickness=d>0. ? min(1.,(radius*footprint*2.2+.045)*inv) : 0.;
      float sine=max(0.,(dot(n,delta)-.003)*inv-.055)*thickness;
      vec2 value=sine*max(vec2(0.),1.-r2*falloff);
      horizon=max(horizon,value);
      if(value.y>strongest) { strongest=value.y; neighbour=at; }
    }
    total+=horizon;
    dir=rotate*dir;
  }
  float shade=dot(total,vec2(.88,1.22))/${aoDirections}.;
  float tint=texelFetch(motion,neighbour,0).a;
  result=vec4(shade,shade*tint,abs(dot(normalize(ray),n)),z);
}`

const reconstruct = header + `
uniform highp sampler2D raw;
out vec2 share;
void main() {
  float z=texelFetch(metres,ivec2(gl_FragCoord.xy),0).r;
  share=vec2(1.,.5);
  if(z<=0. || z>125.) return;
  vec2 p=(gl_FragCoord.xy-.5)/float(scale);
  ivec2 base=ivec2(round(p));
  vec2 sum=vec2(0.);
  float weight=0.;
  float inv=1./(.012+z*.0027);
  const int radius=${aoFilter};
  for(int j=-radius;j<=radius;j++) for(int i=-radius;i<=radius;i++) {
    ivec2 ij=base+ivec2(i,j);
    vec4 v=texelFetch(raw,clamp(ij,ivec2(0),textureSize(raw,0)-1),0);
    vec2 dv=vec2(ij)-p;
    float error=(v.w-z)*inv*max(.16,v.z);
    float w=max(0.,2.6-dot(dv,dv))/(1.+error*error);
    sum+=w*v.xy;
    weight+=w;
  }
  sum/=max(.18,weight);
  share=vec2(exp2(-1.9*sum.x*(1.-smoothstep(63.,125.,z))),.5+.5*sum.y/max(.06,sum.x));
}`

export function occlusionPass(gpu: Resources): RenderPass {
  const raw=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false,minFilter:NearestFilter,magFilter:NearestFilter})
  const filtered=new WebGLRenderTarget(1,1,{format:RGFormat,depthBuffer:false})
  const uniforms={
    uInvProjection:gpu.frame.uInvProjection,raw:{value:raw.texture},
    metres:{value:null as Texture|null},vectors:{value:null as Texture|null},motion:{value:null as Texture|null},
  }
  const [gather,upsample]=[horizon,reconstruct].map(fragmentShader=>new RawShaderMaterial({
    glslVersion:GLSL3,uniforms,vertexShader:screenVertex,fragmentShader,depthTest:false,depthWrite:false,
  }))
  const quad=new FullScreenQuad(gather)
  let release:()=>void
  return {
    stage:'occlusion',screens:()=>[gather,upsample],
    setSize(w,h) {
      release?.()
      raw.setSize(Math.ceil(w/aoScale),Math.ceil(h/aoScale))
      filtered.setSize(w,h)
      release=gpu.queue.reserve('targets',raw.width*raw.height*8+w*h*2)
    },
    render({renderer,targets}) {
      uniforms.metres.value=targets.distance
      uniforms.vectors.value=targets.surface
      uniforms.motion.value=targets.motion
      quad.material=gather
      renderer.setRenderTarget(raw)
      quad.render(renderer)
      quad.material=upsample
      renderer.setRenderTarget(filtered)
      quad.render(renderer)
      gpu.frame.uIndirect.value=filtered.texture
    },
    dispose() {
      release()
      raw.dispose()
      filtered.dispose()
      gather.dispose()
      upsample.dispose()
      quad.dispose()
    },
  }
}
