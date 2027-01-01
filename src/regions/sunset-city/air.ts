import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { eveningGLSL } from './paint.ts'
import type { P } from './plan.ts'

// Cards that turn to the eye. Each has a foot, a corner and two numbers of its own.
function cards(name:string,list:{at:P;count:number}[]) {
  const position:number[]=[],uv:number[]=[],seed:number[]=[],index:number[]=[],rng=random(name)
  for(const {at,count} of list) for(let i=0;i<count;i++) {
    const first=position.length/3,a=(i+.5)/count,b=rng()
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { position.push(...at); uv.push(u,v); seed.push(a,b) }
    index.push(first,first+1,first+2,first,first+2,first+3)
  }
  const g=new BufferGeometry().setIndex(index)
  g.setAttribute('position',new Float32BufferAttribute(position,3))
  g.setAttribute('normal',new Float32BufferAttribute(position.map((_,i)=>i%3===1?1:0),3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('seed',new Float32BufferAttribute(seed,2))
  const mesh=new Mesh(g,new MeshBasicMaterial())
  mesh.name=name
  mesh.frustumCulled=false
  return mesh
}
async function show(rt:SiteRuntime,mesh:Mesh<BufferGeometry,MeshBasicMaterial>,factory:MaterialFactory) {
  await rt.gpu.mesh(mesh,{site:rt.site,factory})
  rt.root.add(mesh)
  return ()=>{ mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose() }
}
const turned=`
  vec3 right=vec3(modelViewMatrix[0].x,modelViewMatrix[1].x,modelViewMatrix[2].x);
  vec3 up=vec3(modelViewMatrix[0].y,modelViewMatrix[1].y,modelViewMatrix[2].y);`

// Water thrown up from the silver bowl and again from its rim. Where the low sun
// stands behind the drops they break it into its colours.
export function spray(rt:SiteRuntime,jets:P[]) {
  return show(rt,cards('spray',jets.map(at=>({at,count:240}))),()=>({
    side:DoubleSide,discard:'in float vBow,vThin; bool clipped(){return false;}',
    vertex:`
      in vec2 seed;
      uniform float uTime;
      out float vBow,vThin;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        float mist=step(.62,seed.x), rim=step(.40,seed.x)*(1.-mist);
        float life=mix(mix(1.55,.72,rim),2.6,mist), age=fract(uTime/30./life+seed.y*7.31);
        float s=age*life, a=seed.x*911.3;
        vec2 way=vec2(sin(a),cos(a));
        float out0=mix(.10,1.9,rim), speed=mix(.75+.9*fract(seed.y*31.),.75,rim);
        p.xz+=way*(out0+speed*s)*(1.-mist)+way*(1.2+2.2*fract(seed.y*17.))*mist;
        float high=mix(mix(4.1,2.7,rim),1.6+3.2*fract(seed.y*53.),mist);
        p.y+=high+mix(mix(5.6-1.1*fract(seed.y*13.),.9,rim)*s-4.9*s*s*mix(.72,1.,rim),.35*s,mist);
        ${turned}
        float reach=length((modelViewMatrix*vec4(p,1.)).xyz);
        // Drops, never smaller than the eye can follow.
        float size=mix(max(.018+.03*age,.0011*reach),.95+.6*age,mist);
        p+=(right*uv.x+up*uv.y*mix(2.6,1.,mist))*size;
        vThin=mix(mix(.85,.9,rim)*smoothstep(0.,.05,age)*(1.-smoothstep(.72,1.,age)),.055*sin(3.1416*age),mist);
        vBow=mist*2.+age;
      }`,
    alpha:'veil()',
    surface:`
      uniform vec3 uSolar,uDirect,uAmbient,uHorizon;
      uniform mat4 viewMatrix;
      float veil() { return vThin*smoothstep(1.,.1,length(vUv))*smoothstep(170.,90.,length(vView)); }
      vec3 surface() {
        vec3 d=normalize(vView)*mat3(viewMatrix);
        float c=dot(d,uSolar), angle=acos(clamp(c,-1.,1.));
        vec3 white=uDirect*(1.15+1.5*pow(max(0.,c),6.))+uAmbient*.35;
        // The bow opposite the sun, and a fainter corona round it.
        float w=fract(angle*4.2+.13*sin(vUv.x*2.));
        vec3 hue=clamp(vec3(abs(w*6.-3.)-1.,2.-abs(w*6.-2.),2.-abs(w*6.-4.)),0.,1.);
        return mix(white,(.55+.6*hue)*uDirect,step(1.5,vBow)*.32);
      }`,
  }))
}
// Low sun in the haze of the valley, veil behind veil.
export function veils(rt:SiteRuntime,banks:{at:P;size:number}[]) {
  const mesh=cards('veils',banks.map(({at})=>({at,count:1})))
  const size=banks.flatMap(b=>[b.size,b.size,b.size,b.size])
  mesh.geometry.setAttribute('reach',new Float32BufferAttribute(size,1))
  return show(rt,mesh,()=>({
    side:DoubleSide,discard:'in float vSeed; bool clipped(){return false;}',
    vertex:`
      in vec2 seed; in float reach;
      uniform float uTime;
      out float vSeed;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        vSeed=seed.y*31.;
        ${turned}
        p.x+=reach*.12*sin(uTime*.0012+vSeed);
        p+=right*uv.x*reach+vec3(0.,1.,0.)*uv.y*reach*.24;
      }`,
    alpha:'veil()',
    surface:`
      uniform vec3 uSolar,uDirect,uHorizon;
      uniform mat4 viewMatrix;
      uniform highp sampler2D uNoise;
      uniform float uTime;
      float veil() {
        vec2 q=vUv*vec2(1.6,.5)+vSeed;
        float w=.6*texture(uNoise,(q*3.+uTime*.0004)/128.).r+.4*texture(uNoise,(q*8.-uTime*.0006)/128.).g;
        float r=length(vUv*vec2(1.,1.15));
        return .42*smoothstep(1.,.2,r+.9*(w-.5))*smoothstep(40.,190.,length(vView));
      }
      vec3 surface() {
        vec3 d=normalize(vView)*mat3(viewMatrix);
        float s=pow(max(0.,dot(d,uSolar)),5.);
        return uHorizon*mix(vec3(.62,.50,.62),vec3(1.05,.86,.62),.3+.7*s)+vec3(.55,.25,.05)*s;
      }`,
  }))
}
// Smoke of supper fires. It stands up from the roofs, leans and thins out.
export function smoke(rt:SiteRuntime,hearths:P[]) {
  return show(rt,cards('smoke',hearths.map(at=>({at,count:7}))),()=>({
    side:DoubleSide,discard:'in float vAge,vSeed; bool clipped(){return false;}',
    vertex:`
      in vec2 seed;
      uniform float uTime;
      out float vAge,vSeed;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t) {
        float age=fract(seed.x+uTime/30./46.);
        vAge=age;
        vSeed=seed.y*37.;
        ${turned}
        p+=vec3(26.*age*age+3.*sin(age*7.+vSeed),46.*age,9.*age);
        p+=(right*uv.x*(1.8+11.*age)+up*uv.y*(4.5+9.*age));
      }`,
    alpha:'veil()',
    surface:`
      uniform vec3 uSolar,uDirect,uAmbient,uHorizon;
      uniform mat4 viewMatrix;
      uniform highp sampler2D uNoise;
      float veil() {
        float w=.6*texture(uNoise,(vUv*2.3+vSeed)/128.).r+.4*texture(uNoise,(vUv*6.1+vSeed)/128.).g;
        return .34*smoothstep(1.,.1,length(vUv)+.8*(w-.5))*smoothstep(0.,.10,vAge)*pow(1.-vAge,1.4)*smoothstep(20.,90.,length(vView));
      }
      vec3 surface() {
        vec3 d=normalize(vView)*mat3(viewMatrix);
        return uAmbient*.42+uHorizon*.30+uDirect*(.10+.5*pow(max(0.,dot(d,uSolar)),4.));
      }`,
  }))
}
// The river gives the sky back, broken small.
export const stream:MaterialFactory=()=>({
  side:DoubleSide,discard:'bool clipped(){return false;}',
  vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){ n=vec3(0.,1.,0.); t=vec3(1.,0.,0.); }',
  surface:`${realmGLSL}${eveningGLSL}
    uniform float uTime;
    vec3 surface() {
      vec3 p=worldAt(), d=normalize(vView)*mat3(viewMatrix);
      float w=uTime*.012, far=smoothstep(150.,1400.,length(vView));
      vec2 q=p.xz*vec2(.23,.31);
      vec2 a=vec2(fleck(q+w),fleck(q.yx*1.3-w))-.5, b=vec2(fleck(q*4.1-w*2.),fleck(q.yx*3.7+w*1.7))-.5;
      vec3 n=normalize(vec3(a.x*.10+b.x*.11,1.,a.y*.10+b.y*.11));
      vec3 r=reflect(d,n);
      r.y=abs(r.y)+.02;
      // Cat's-paws of wind lie dull between the bright reaches.
      float paws=smoothstep(.36,.68,.6*fleck(p.xz*vec2(.011,.017)+w*.1)+.4*fleck(p.xz*vec2(.037,.052)-w*.2));
      float f=(.10+.90*pow(1.-max(0.,dot(n,-d)),3.))*mix(1.,.52,paws);
      vec3 c=mix(vec3(.045,.05,.055),dusk(normalize(r)),f);
      // A long road of light under the sun.
      vec2 h=normalize(d.xz), s=normalize(uSolar.xz);
      // Only where the eye meets the water low does it meet the sun in it.
      float low=smoothstep(.50,.14,-d.y);
      float road=pow(max(0.,dot(h,s)),70.)*low*mix(smoothstep(.42,.75,.5+a.x+b.y),.46,smoothstep(260.,900.,length(vView)));
      c+=vec3(2.4,1.15,.36)*road*(.35+.65*far);
      return aired(c);
    }`,
})
