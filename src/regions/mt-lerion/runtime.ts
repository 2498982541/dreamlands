import { DoubleSide } from 'three'
import type { Attach } from '../../core/site.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { backdrop, reach } from '../hatheg-kla/display.ts'
import { random } from '../../core/random.ts'
import type { Vec3 } from '../../core/frames.ts'
import { light } from '../pnath/flames.ts'
import { jet } from '../_kit-oukranos/jet.ts'

export const attach:Attach=async rt=>{
  const {root}=rt
  const [ground,brook,wind,cords]=await Promise.all([
    backdrop(rt,326,0x73774b),
    rt.use('springs',ctx=>({...plain(ctx),side:DoubleSide,alpha:'cover',
      // Far off the hillside is drawn coarser than the brook. The skin rises over it.
      vertex:`uniform vec3 uWorldEye;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          p.y+=.5*max(0.,distance(p*2.,uWorldEye-vec3(${rt.site.origin.join(',')}))-60.)*.014;
        }`,
      surface:realmGLSL+`
        uniform float uTime;
        float cover;
        vec3 surface(){
          vec2 q=vec2(vUv.x*150.,vUv.y*7.);
          float run=uTime*.10;
          float a=fleck(q*vec2(.55,1.4)-vec2(run,0.)),b=fleck(q*vec2(1.9,3.7)-vec2(run*1.7,a));
          vec3 n=normalize(vNormal);
          if(dot(n,vView)>0.) n=-n;
          float fall=smoothstep(.10,.55,1.-abs(dot(viewMatrix[1].xyz,n)));
          float foam=smoothstep(.62-.34*fall,1.02-.30*fall,a*.7+b*.5);
          float rim=smoothstep(0.,.012,vUv.x)*smoothstep(1.,.978,vUv.x+.012*(b-.5))*smoothstep(0.,.22,vUv.y+.13*(b-.5))*smoothstep(0.,.22,1.-vUv.y+.13*(a-.5));
          // Beyond some hundred metres it is thinner than the hill is coarse.
          cover=rim*mix(.72,.96,foam)*(1.-smoothstep(260.,620.,length(vView)));
          vec3 light=uDirect*(.35+.65*max(0.,dot(n,mat3(viewMatrix)*uSun))*sunlit(vView,n))+uAmbient*.8;
          vec3 deep=vec3(.030,.085,.090), white=vec3(.74,.82,.84);
          float d=length(vView);
          foam=mix(foam,.45+.4*fall,smoothstep(80.,400.,d));
          vec3 ray=normalize(vView), up=viewMatrix[1].xyz;
          float glance=pow(1.-abs(dot(ray,n)),4.);
          vec3 c=mix(deep*light+uHorizon*.35*glance,white*light,foam);
          return aired(c);
        }`})),
    rt.use('gust',ctx=>({...plain(ctx),side:DoubleSide,
      vertex:`uniform float uTime;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){
          float motion=uTime*.12;
          float age=fract((motion+floor(float(gl_VertexID)/3.)*13.7)/42.);
          p.x+=age*42.-21.;
          p.y+=.39*sin(motion+p.z)+.06*p.x;
          vTone=sin(3.14159*age);
        }`,
      alpha:'vTone*.86',surface:`uniform vec3 uDay;
        vec3 surface(){return vColour*(.24+uDay.x);}`})),
    rt.use('cords',jet),
  ])
  brook.scale.setScalar(2)
  // Spray where each spring strikes the pool.
  const rng=random('spray of the springs')
  const at=(j:number,y:number,spread:number):Vec3=>[-46.4+(rng()-.5)*spread,y,15.5+j*1.24+(rng()-.5)*spread]
  const spray=await light(rt,{
    mist:Array.from({length:22},(_,i)=>{ const w=.6+.8*rng(); return {at:at(i%9,460.25+.5*rng(),1.1),w,h:w,ink:[.82,.9,.93] as const} }),
    drop:Array.from({length:150},(_,i)=>({at:at(i%9,460.2,.8),w:.028,h:.3+.8*rng(),ink:[.82,.9,.93] as const})),
  })
  wind.position.y=507
  root.add(brook,wind,cords)
  attachGarden(rt)
  reach(rt,{'crag-pebble':34,'crag-stone':110,'crag-slab':260,'crag-':620})
  return ()=>{ground();spray.put();root.remove(brook,wind,cords)}
}
