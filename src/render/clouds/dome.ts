import {
  Data3DTexture, GLSL3, LinearFilter, RawShaderMaterial, RepeatWrapping, RGFormat, Vector2, Vector3, WebGLRenderTarget, type IUniform, type Texture,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { loadBinary } from '../../stream/binary.ts'
import { offset } from '../../routes/threshold/way.ts'
import type { Frame, RenderPass } from '../graph.ts'
import type { Resources } from '../resources.ts'
import { screenVertex } from '../shaders.ts'
import { base, bend, drift, overcast, top, weatherGLSL } from './weather.ts'

export const domes={width:4096,height:1024,count:3}
const {width,height}=domes, strips=128
export const vapourSide=64

// Height over a gently curved earth, so that the banks go down behind the horizon.
const reachGLSL=`
float reach(float up,float h) { return ${bend.toFixed(1)}*(sqrt(max(0.,up*up+2.*h/${bend.toFixed(1)}))-up); }
`

export const domeGLSL=`
${weatherGLSL}
${reachGLSL}
uniform sampler2D uDome,uDomeLast;
uniform float uDomeTurn;
uniform vec3 uDomeFrom,uDomeLastFrom;
vec4 domeAt(sampler2D dome,vec3 at) {
  vec3 r=normalize(at);
  vec2 uv=vec2(atan(r.z,r.x)*.15915494,sqrt(max(0.,(r.y+.02)/1.02)));
  const vec2 px=vec2(${(.75/width).toFixed(8)},${(.75/height).toFixed(8)});
  return .25*(textureLod(dome,uv+px,0.)+textureLod(dome,uv-px,0.)+textureLod(dome,uv+vec2(px.x,-px.y),0.)+textureLod(dome,uv+vec2(-px.x,px.y),0.));
}
// Sunlight, height in the cloud, distance and cover. Each picture was taken from
// a place the traveller has left, so the ray is bent to meet the same cloud again.
vec4 cumulus(vec3 ray,vec3 eye) {
  vec3 at=eye+ray*reach(max(ray.y,-.01),${((base+top)*.42).toFixed(1)});
  return mix(domeAt(uDomeLast,at-uDomeLastFrom),domeAt(uDome,at-uDomeFrom),uDomeTurn);
}
`

const march=`
precision highp float;
precision highp sampler3D;
in vec2 vUv;
out vec4 frag;
uniform sampler3D vapour;
uniform vec3 from,uSolar;
${weatherGLSL}
${reachGLSL}
float body(vec3 p,float c) {
  float h=(p.y-${base}.)/mix(420.,${top-base}.,c*c);
  if(h<=0. || h>=1.) return 0.;
  // Flat below, domed above.
  float shape=c*smoothstep(0.,.10,h)*(1.-smoothstep(.35,1.,h)*.86);
  float n=texture(vapour,p/vec3(2048.,1500.,2048.)).r;
  return clamp((n-1.+shape)*2.6,0.,1.);
}
float thick(vec3 p,float c) {
  float d=body(p,c);
  if(d<=0.) return 0.;
  vec2 fine=vec2(texture(vapour,p/512.+.3).g,texture(vapour,p/170.67+.1).g);
  float torn=.66*fine.x+.34*fine.y;
  return clamp(d-.42*(1.-torn)*(1.-.55*d),0.,1.);
}
void main() {
  float y=vUv.y*vUv.y*1.02-.02, a=vUv.x*6.2831853;
  vec3 ray=vec3(vec2(cos(a),sin(a))*sqrt(1.-y*y),y);
  ray=ray.xzy;
  float lift=max(0.,from.y);
  float near=reach(y,max(60.,${base}.-lift)), far=reach(y,${top}.-min(lift,1300.));
  far=min(far,near+15000.);
  const int steps=72;
  float dt=(far-near)/float(steps);
  float t=near+dt*(.35+.3*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
  float clear=1.,sun=0.,sky=0.,way=0.;
  vec3 L=normalize(vec3(uSolar.x,max(uSolar.y,.02),uSolar.z));
  for(int i=0;i<steps && clear>.02;i++,t+=dt) {
    vec3 p=vec3(from.x+ray.x*t,lift+ray.y*t+t*t/${(2*bend).toFixed(1)},from.z+ray.z*t);
    // Whole ranges of cloud stand far off, wherever one is.
    float c=weather(p.xz);
    c=max(c,smoothstep(17000.,34000.,t)*smoothstep(.40,.62,airNoise(p.xz/8192.+9.).a)*.9);
    if(c<=.02) continue;
    float d=thick(p,c);
    if(d<=.005) continue;
    float tau=0., s=45.;
    for(int j=0;j<5;j++) {
      vec3 q=p+L*s*1.5;
      tau+=body(q,weather(q.xz))*s;
      s*=1.9;
    }
    float h=clamp((p.y-${base}.)/mix(420.,${top-base}.,c*c),0.,1.);
    float light=max(exp(-tau*.0105),.42*exp(-tau*.0026));
    // Sun that enters a thin edge comes out again, in the thick of it it is held.
    light*=mix(1.,.62+.38*(1.-exp(-d*5.)),.5);
    float part=1.-exp(-d*dt*.0125);
    sun+=clear*part*light;
    sky+=clear*part*h;
    way+=clear*part*t;
    clear*=1.-part;
  }
  float a1=1.-clear;
  frag=a1<.004 ? vec4(.9,.5,.5,0.) : vec4(sun/a1,sky/a1,sqrt(way/a1/60000.),smoothstep(.0,.96,a1));
}`

// The heap clouds are too dear for every pixel. A slow picture of the whole vault
// is painted in strips, and the sky blends from the last one to the next.
export function heavens(gpu:Resources) {
  const uniforms:Record<string,IUniform>={
    uDome:{value:null},uDomeLast:{value:null},uDomeTurn:{value:0},
    uDomeFrom:{value:new Vector3()},uDomeLastFrom:{value:new Vector3()},
    uSkyNoise:gpu.frame.uNoise,uDrift:{value:new Vector2()},uOvercast:{value:.5},
  }
  const ready=loadBinary('/flora/vapour.bin').then(async data=>{
    const image=new Data3DTexture(new Uint8Array(data),vapourSide,vapourSide,vapourSide)
    image.format=RGFormat
    image.minFilter=image.magFilter=LinearFilter
    image.wrapS=image.wrapT=image.wrapR=RepeatWrapping
    await gpu.texture(image as unknown as Texture,data.byteLength)
    return image
  })
  const vapour={value:null as Data3DTexture|null}
  void ready.then(image=>{ vapour.value=image })
  const material=new RawShaderMaterial({glslVersion:GLSL3,vertexShader:screenVertex,fragmentShader:march,depthTest:false,depthWrite:false,
    uniforms:{...uniforms,vapour,from:{value:new Vector3()},uSolar:gpu.frame.uSolar}}), quad=new FullScreenQuad(material)
  const paint=()=>{
    const t=new WebGLRenderTarget(width,height,{depthBuffer:false})
    t.texture.wrapS=RepeatWrapping
    t.scissorTest=true
    t.addEventListener('dispose',gpu.queue.reserve('targets',width*height*4))
    return {target:t,from:new Vector3()}
  }
  type Dome=ReturnType<typeof paint>
  let last:Dome|undefined, now:Dome, next:Dome, strip=0, seconds=0
  const from=new Vector3(), wind=new Vector2()
  function stripes(f:Frame,first:number,count:number) {
    const t=next.target
    material.uniforms.from.value.copy(next.from)
    t.scissor.set(first*width/strips,0,Math.ceil(count*width/strips),height)
    f.renderer.setRenderTarget(t)
    quad.render(f.renderer)
  }
  function turn() {
    const old=last!
    last=now
    now=next
    next=old
    uniforms.uDome.value=now.target.texture
    uniforms.uDomeLast.value=last.target.texture
    uniforms.uDomeFrom.value.copy(now.from)
    uniforms.uDomeLastFrom.value.copy(last.from)
    strip=0
  }
  const pass:RenderPass={
    stage:'shadow',setSize(){},screens:()=>[material],
    render(f) {
      const u=f.uniforms, time=u.uTime.value
      drift(time,wind)
      uniforms.uDrift.value.copy(wind)
      uniforms.uOvercast.value=overcast(f.eye,time/3600)
      // It is painted on where nobody sees it: under the wood, in the dark lands, on the stairs
      // below. Whoever steps out would otherwise wait for a whole vault in one frame.
      const below=f.frame==='threshold'
      if(f.frame!=='surface' && !below || !vapour.value || !uniforms.uSkyNoise.value) return
      if(!last) { last=paint(); now=paint(); next=paint() }
      from.set(f.eye[0]-wind.x,f.eye[1],f.eye[2]-wind.y)
      if(below) from.add(offset)
      const jump=!uniforms.uDome.value || Math.abs(time-seconds)>900 || from.distanceToSquared(now.from)>900**2
      if(jump) {
        next.from.copy(from)
        stripes(f,0,strips)
        turn()
        uniforms.uDomeLast.value=now.target.texture
        uniforms.uDomeLastFrom.value.copy(now.from)
      }
      if(!strip) next.from.copy(from)
      stripes(f,strip++,1)
      seconds=time
      uniforms.uDomeTurn.value=strip/strips
      if(strip===strips) {
        turn()
        uniforms.uDomeTurn.value=0
      }
    },
    dispose() {
      vapour.value?.dispose()
      if(last) for(const {target} of [last,now,next]) target.dispose()
      material.dispose()
      quad.dispose()
    },
  }
  return {pass,uniforms,vapour}
}
