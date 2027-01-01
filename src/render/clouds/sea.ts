import {
  GLSL3, HalfFloatType, LinearFilter, RawShaderMaterial, Vector3, Vector4, WebGLRenderTarget, type IUniform,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { perches } from '../../regions/serannian/perches.ts'
import { cloud } from '../../terrain/decks.ts'
import type { RenderPass } from '../graph.ts'
import type { Resources } from '../resources.ts'
import { screenVertex } from '../shaders.ts'
import { weatherGLSL } from './weather.ts'

const low=-240, high=250, reach=9000
// Below it single heaps float all the way down to the height of the hills.
const foot=-6600

// The sea of cloud on which Serannian stands, in metres from its quay. field() is the
// depth under the surface of the cloud, negative in the open air.
const march=(depth:string)=>`
precision highp float;
precision highp int;
precision highp sampler3D;
in vec2 vUv;
out vec4 frag;
uniform highp sampler2D distances;
uniform sampler3D vapour;
uniform mat4 cameraWorld;
uniform vec3 eye,uSolar,uDay,uHorizon,uDirect,uAmbient;
uniform vec4 perches[${perches.length}];
uniform float uTime;
${weatherGLSL}
${depth}
const mat2 wind=mat2(.86,.51,-.51,.86);
float blob(vec2 d) { return exp(-dot(d,d)); }

float heap(vec3 p,float t,bool rough) {
  vec3 v=p.xzy*vec3(1.,1.,1.45)+vec3(uTime*.03,0.,0.);
  v.xy=mat2(.8,.6,-.6,.8)*v.xy;
  v.yz=mat2(.94,.34,-.34,.94)*v.yz;
  float share=airNoise(p.xz/2300.+17.).g;
  float d=360.*(texture(vapour,v/2150.).r-1.21+.36*share)+70.*(texture(vapour,v/690.+.3).g-.5);
  d-=400.*(smoothstep(-1500.,-700.,p.y)+smoothstep(${foot+700}.,${foot}.,p.y));
  if(rough && t<4000. && d>-50.) d+=(1.-smoothstep(1500.,4000.,t))*34.*(texture(vapour,v/205.).g-.5)+(1.-smoothstep(500.,1800.,t))*11.*(texture(vapour,v/63.+.2).g-.5);
  return d;
}
float field(vec3 p,float t,bool rough) {
  if(p.y<${low-40}.) return heap(p,t,rough);
  vec2 s=p.xz, w=wind*s+vec2(uTime*.02,0.);
  float away=length(vec2(s.x,s.y+110.));
  float city=1.-smoothstep(140.,430.,away);
  vec4 wide=airNoise(w/vec2(1150.,560.)+3.), mid=airNoise(w/vec2(330.,190.)+wide.gb*1.3);
  // Long folds across the wind, high ones far out.
  float ridge=1.-abs(2.*wide.r-1.);
  float top=mix(-88.+190.*wide.r*ridge*smoothstep(260.,900.,away)+64.*(mid.g-.35),14.*(mid.g-.5),city);
  // A few heads of cloud stand up behind the city and beside it.
  top+=205.*blob((s-vec2(-300.,-520.))/vec2(150.,115.))+165.*blob((s-vec2(-95.,-640.))/vec2(130.,100.))+
    225.*blob((s-vec2(215.,-600.))/vec2(165.,120.))+150.*blob((s-vec2(395.,-330.))/vec2(120.,140.))+130.*blob((s-vec2(-455.,-300.))/vec2(110.,130.));
  // The sea is torn open to the west, and here and there farther out.
  vec2 g=(s-vec2(-285.,-10.))/vec2(250.,345.);
  float rent=1.-smoothstep(.45,1.15,length(g)+.95*(mid.r-.5));
  // Before the quays it thins out, and there is the blue and the land under it.
  g=(s-vec2(95.,198.))/vec2(290.,125.);
  rent=max(rent,1.-smoothstep(.45,1.15,length(g)+.8*(mid.b-.5)));
  // The ships come up through a rent of their own.
  g=(s-vec2(-215.,540.))/vec2(255.,330.);
  rent=max(rent,1.-smoothstep(.45,1.15,length(g)+.7*(mid.g-.5)));
  rent=max(rent,smoothstep(.60,.80,airNoise(w/1500.+9.4).a)*smoothstep(350.,800.,away));
  top-=70.*rent;
  float d=min(top-p.y,.55*(p.y-top+mix(150.,62.,city)*(.6+.8*mid.b)));
  vec3 v=p+vec3(uTime*.02,0.,uTime*.008);
  float small=texture(vapour,v/vec3(210.,170.,210.)+.37).g-.5;
  d+=mix(1.,.70,city)*(58.*(texture(vapour,v/vec3(560.,430.,560.)).r-.52)+20.*small)-125.*rent*rent;
  // Nobody wades in it: where people walk it ends at the edge of the pavement.
  float walked=(1.-smoothstep(150.,185.,abs(s.x)))*smoothstep(-205.,-172.,s.y);
  d-=walked*3.4*max(0.,p.y+5.);
  if(p.y>-24. && abs(s.x)<175. && s.y<-70. && s.y>-265.) for(int i=0;i<${perches.length};i++) {
    vec3 a=p-perches[i].xyz;
    float r=perches[i].w;
    // Flat above, trailing off below and with the wind.
    a.x-=a.y*.25;
    a.y=a.y>0. ? a.y*2.1 : a.y*.62;
    d=max(d,(r-length(a+vec3(0.,.3*r,0.)))*.9+9.*small);
  }
  if(rough && t<4200.) {
    float near=1.-smoothstep(300.,1500.,t);
    d+=(1.-smoothstep(1400.,4200.,t))*8.5*(texture(vapour,v/vec3(83.,57.,83.)).g-.5)+near*3.6*(texture(vapour,v/vec3(27.,17.,27.)+.2).g-.5);
  }
  return d;
}

void main() {
  frag=vec4(0.);
  ivec2 at=2*ivec2(gl_FragCoord.xy);
  vec3 ray=fromDepth(vUv,.5);
  float z=texelFetch(distances,at,0).r;
  vec3 d=mat3(cameraWorld)*normalize(ray);
  float here=smoothstep(-300.,-500.,eye.y);
  // From the parapets the land lies open below the sea, so the heaps are left out.
  float a=((here>0. ? ${foot}. : ${low}.)-eye.y)/d.y, b=(${high}.-eye.y)/d.y;
  float from=max(0.,min(a,b)), to=min(max(a,b),${reach}.);
  if(z>0.) to=min(to,z*length(ray)/-ray.z);
  if(here>0.) to=min(to,6200.);
  if(to<=from) return;
  // The sun is held low over the cloud, or a noon would leave no fold in it.
  vec3 L=normalize(vec3(uSolar.x,clamp(uSolar.y*.5,.12,.34),uSolar.z));
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float t=from+jitter*(.8+from*.006), clear=1., toSun=max(0.,dot(d,L));
  vec3 sum=vec3(0.);
  float day=smoothstep(0.,.5,uDay.x);
  vec3 dusk=mix(vec3(.05,.06,.14),vec3(.15,.18,.45),day), rose=mix(vec3(.05,.05,.1),vec3(.52,.27,.40),day), cream=mix(vec3(.09,.1,.17),vec3(.86,.59,.44),day);
  vec3 rim=mix(vec3(.02,.03,.08),uHorizon*vec3(.93,.98,1.06),day);
  for(int i=0;i<80 && t<to && clear>.04;i++) {
    vec3 p=eye+d*t;
    float f=field(p,t,true);
    float least=p.y>${low-160}. && here>0. ? 24. : .45+.012*t+here*(8.+.014*t), soft=min(2.4+.012*t,26.)+7.*(1.-exp(-max(0.,-p.y-28.)*.03));
    if(f<-soft) {
      float leap=max(least,-(p.y<${low-40}. ? .8 : .36)*(f+soft));
      // The heaps know nothing of the sea above them, so no leap goes past its lower side.
      if(p.y<${low-40}. && d.y>0.) leap=min(leap,(${low-40}.-p.y)/d.y+1.);
      t+=leap;
      continue;
    }
    float thick=smoothstep(-soft,soft*1.6,f);
    // Which way the surface leans, and how much cloud the sun crosses on its way here.
    // One look towards the sun is enough far off and in the heaps, where a step is as wide as the fold.
    float light, sky=.62;
    if(t>1300. || p.y<${low-40}.) {
      float s1=field(p+L*40.,t,false);
      light=clamp(.5+.5*(f-s1)/40.,0.,1.)*exp(-.034*max(0.,s1));
    } else {
      float s0=field(p+L*7.,t,true), s1=field(p+L*30.,t,false), s2=field(p+L*85.,t,false);
      light=clamp(.5+.5*(f-s0)/7.,0.,1.)*exp(-.030*max(0.,s1+4.)-.016*max(0.,s2+8.));
      sky=clamp(.62+.38*(f-field(p+vec3(0.,11.,0.),t,true))/11.,0.,1.);
    }
    // The knife has laid every tone on in strokes.
    float stroke=texture(vapour,vec3(p.xz*wind,p.y).xzy/vec3(95.,11.,24.)).g-.5;
    float tone=clamp(.03+.72*light+.30*sky*sky+.16*stroke*exp(-t/900.),0.,1.);
    vec3 c=mix(dusk,rose,smoothstep(.12,.70,tone));
    c=mix(c,cream,smoothstep(.60,1.10,tone));
    // Thin rims let the light through.
    c+=(1.-thick)*light*mix(vec3(.12,.07,.05),vec3(.75,.50,.28),pow(toSun,3.))*day;
    c=mix(rim,c,exp(-t/7000.)*mix(1.,.72,smoothstep(-40.,-170.,p.y)*smoothstep(-420.,-240.,p.y)));
    // A bank that closes round the ship lets her be seen.
    if(here>0.) thick*=smoothstep(12.,110.,t)*smoothstep(-.4*soft,soft,f)*(1.-smoothstep(3800.,6200.,t));
    thick*=1.-smoothstep(${(reach*.5).toFixed(1)},${(reach*.97).toFixed(1)},t);
    float dt=min(least,to-t), part=1.-exp(-thick*dt*(.16+.5/(1.+.02*t)));
    sum+=clear*part*c;
    clear*=1.-part;
    t+=least;
  }
  frag=vec4(sum,1.-clear)*smoothstep(1200.,1900.,eye.y+${cloud[1]}.);
}`

// Lay the half-size picture over the full one. A texel from behind the masonry must not
// bleed over its edge, so the four nearest are weighed by their distance as well.
const lay=`
precision highp float;
precision highp int;
in vec2 vUv;
out vec4 frag;
uniform highp sampler2D image,distances;
uniform sampler2D sea;
float metres(ivec2 p) { float z=texelFetch(distances,p,0).r; return z>0. ? z : 60000.; }
void main() {
  ivec2 at=ivec2(gl_FragCoord.xy), last=textureSize(sea,0)-1;
  vec4 c=texelFetch(image,at,0);
  float z=metres(at);
  vec2 q=(gl_FragCoord.xy-.5)*.5, f=fract(q);
  ivec2 k=ivec2(q);
  vec4 sum=vec4(0.);
  float all=0.;
  for(int i=0;i<4;i++) {
    ivec2 o=ivec2(i&1,i>>1), j=min(k+o,last);
    vec2 w=mix(1.-f,f,vec2(o));
    float g=(w.x*w.y+.02)/(.02+abs(metres(2*j)-z)/z);
    sum+=g*texelFetch(sea,j,0);
    all+=g;
  }
  sum/=all;
  frag=vec4(c.rgb*(1.-sum.a)+sum.rgb,max(c.a,sum.a));
}`

export function cloudSea(gpu:Resources,shared:Record<string,IUniform>):RenderPass & {name:string} {
  const half=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false,minFilter:LinearFilter})
  const whole=new WebGLRenderTarget(1,1,{type:HalfFloatType,depthBuffer:false})
  const quad=new FullScreenQuad(), eye=new Vector3()
  const cameraWorld:IUniform={value:null}, image:IUniform={value:null}
  const own={...gpu.frame,...shared,distances:gpu.frame.uSeen}
  const material=(fragmentShader:string,uniforms:Record<string,IUniform>)=>new RawShaderMaterial({
    glslVersion:GLSL3,vertexShader:screenVertex,fragmentShader,depthTest:false,depthWrite:false,uniforms:{...own,...uniforms}})
  const paint=material(march(gpu.depth),{cameraWorld,eye:{value:eye},perches:{value:perches.map(p=>new Vector4(...p))}})
  const cover=material(lay,{image,sea:{value:half.texture}})
  let release:(()=>void)|undefined
  return {
    name:'rose-clouds',stage:'clouds',screens:()=>[paint,cover],
    setSize(w,h) {
      release?.()
      release=undefined
      half.setSize(w>>1,h>>1)
      whole.setSize(w,h)
    },
    render(f) {
      if(f.frame!=='surface' || f.eye[1]<1200 || !shared.vapour.value) return
      eye.set(f.eye[0]-cloud[0],f.eye[1]-cloud[1],f.eye[2]-cloud[2])
      if(Math.hypot(eye.x,eye.z)>6500) return
      release??=gpu.queue.reserve('targets',half.width*half.height*8+whole.width*whole.height*8)
      cameraWorld.value=f.camera.matrixWorld
      image.value=f.input
      quad.material=paint
      f.renderer.setRenderTarget(half)
      quad.render(f.renderer)
      quad.material=cover
      f.renderer.setRenderTarget(whole)
      quad.render(f.renderer)
      return whole.texture
    },
    dispose() {
      release?.()
      half.dispose()
      whole.dispose()
      paint.dispose()
      cover.dispose()
      quad.dispose()
    },
  }
}
