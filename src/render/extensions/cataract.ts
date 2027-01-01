import {
  CustomBlending, GLSL3, Matrix4, OneFactor, OneMinusSrcAlphaFactor, RawShaderMaterial,
  type Texture, SrcAlphaFactor, ZeroFactor,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { stableId } from '../../core/random.ts'
import { turnBack } from '../../regions/basalt-pillars/current.ts'
import { origin } from '../../regions/basalt-pillars/range.ts'
import { heavens, torrent } from '../../regions/basalt-pillars/storm.ts'
import { brink } from '../../terrain/field.ts'
import type { RenderExtension } from '../graph.ts'
import type { Resources } from '../resources.ts'
import { screenVertex } from '../shaders.ts'
import { edge } from './water.ts'

const mistStart=5890
const fragment=`
  uniform highp usampler2D objects;
  uniform sampler2D metres,uNoise;
  uniform mat4 cameraWorld;
  uniform vec3 uWorldEye;
  uniform float uTime,uWaveTime;
  uniform bool space;
  in vec2 vUv;
  out vec4 frag;
  ${edge}
  ${heavens}
  ${torrent}

  // Seen from a height the brink bends and is bitten into, deep bays and small notches.
  // The water keeps its mesh, only the picture of its edge moves inland.
  float notch(float z){
    float away=smoothstep(500.,1700.,abs(z-${origin[2]}));
    vec2 q=vec2(z,3.7);
    float bays=pow(calm(q/1630.+.31).r,1.6), bites=calm(q/470.).g, nicks=calm(q/128.).b, teeth=calm(q/41.).r;
    return (560.*bays*away+150.*bites*bites*(.25+.75*away)+46.*nicks*nicks+13.*teeth);
  }

  void main(){
    uint id=texture(objects,vUv).r;
    bool port=id==${stableId('traveller/grey-port')}u;
    bool sky=id==0u || id==${stableId('traveller/firmament')}u || port;
    vec3 v=fromDepth(vUv,.5);
    vec3 ray=mat3(cameraWorld)*normalize(v);
    if(space){
      if(!sky) discard;
      frag=vec4(aether(ray),port?smoothstep(-3610.,-3080.,uWorldEye.x):1.);
      return;
    }
    float d=sky ? 60000. : texture(metres,vUv).r*length(v)/-v.z;
    vec3 p=uWorldEye+ray*d;
    float coast=uWorldEye.x-brink(uWorldEye.z);
    if(coast>${mistStart}. && (ray.x>-.05 || ray.y>0.)) discard;
    float west=1.-smoothstep(5150.,${mistStart}.,coast);
    float altitude=smoothstep(750.,3150.,uWorldEye.y);
    float vista=1.-smoothstep(3.,4.,coast/max(1.,uWorldEye.y));
    float nearBank=1.-smoothstep(1450.,2440.,abs(uWorldEye.z-${origin[2]}));
    float fog=nearBank*smoothstep(118.,1430.,coast)*west*(1.-altitude);
    float t=uWaveTime;
    vec4 paint=vec4(0.);
    bool sheet=id==${stableId('world/brink')}u;
    bool water=id==${stableId('world/ocean')}u;
    // The plane of the sea under this pixel, and how far beyond the bitten edge it lies.
    float height=smoothstep(420.,1900.,uWorldEye.y);
    vec2 plain=height>0. && ray.y<-.02 ? uWorldEye.xz-ray.xz*(uWorldEye.y/ray.y) : p.xz;
    float bite=height>0. ? notch(plain.y)*height : 0.;
    if(sky) {
      float beyond=1.-smoothstep(2330.,4920.,coast);
      float abyss=altitude*vista*(1.-.89*smoothstep(4400.,15000.,coast))*smoothstep(.0,.32,-ray.y)*smoothstep(.05,.46,-ray.x);
      paint=vec4(aether(ray),max(beyond,abyss));
    } else if(water || sheet) {
      float run=brink(p.z)-p.x+bite;
      if(run< -97. && d<1540. && nearBank>0.){
        float foam=race(p.xz-vec2(${origin[0]}.,${origin[2]}),t,d);
        vec3 colour=mix(vec3(.002,.005,.011),vec3(.78,.86,.93),foam);
        paint=vec4(colour,.44*nearBank*west*(1.-smoothstep(1120.,1540.,d)));
      }
      if(sheet || run> -410.) {
        // The A2 grid shares the last displaced sea row with the first
        // row of the fall. Keep the underlying wave crests up to the curl.
        float deep=height>0. ? 3900.*pow(max(0.,run)/650.,2.)*height : 0.;
        vec3 flow=pour(run,p.z,t,max(deep,sheet?max(0.,-p.y):0.),ray);
        float film=smoothstep(-410.,-97.,run)*(1.-smoothstep(11800.,27700.,d));
        paint=mix(paint,vec4(flow,1.),film);
      }
    }
    if(abs(uWorldEye.z-${origin[2]})<6700. && coast<6200.) {
      vec4 m=banksOfMist(ray,d,p.y,fog,t,!sky && !water && !sheet);
      m.a*=max(west,altitude*(1.-smoothstep(4930.,6200.,coast)));
      paint.rgb=paint.rgb*paint.a*(1.-m.a)+m.rgb*m.a;
      paint.a=m.a+(1.-m.a)*paint.a;
      paint.rgb/=max(.00001,paint.a);
    }
    // Spray climbs out of the gulf along the whole edge, thin, and the stars are in it.
    if(height>0. && ray.y<-.02) {
      float out0=brink(plain.y)-plain.x+bite;
      if(out0>-420. && out0<1500.) {
        vec2 q=vec2(plain.y,out0*.42-t*11.);
        vec4 slow=calm(q/390.), quick=calm(q/vec2(150.,190.)+1.3*slow.rg), fine=calm(q/vec2(52.,97.)+quick.ba);
        float thin=.46*slow.b+.33*quick.r+.21*fine.g;
        float rise=smoothstep(-420.*slow.g-60.,30.,out0)*exp(-max(0.,out0-20.)/(170.+420.*slow.r*slow.r));
        float veil=height*rise*smoothstep(.34,.70,thin)*.62*(1.-smoothstep(9000.,21000.,length(plain-uWorldEye.xz)));
        vec3 lit=vec3(.34,.44,.60)*(.35+.9*thin*fine.r+.35*quick.a);
        paint.rgb=paint.rgb*paint.a*(1.-veil)+lit*veil;
        paint.a=veil+paint.a*(1.-veil);
        paint.rgb/=max(.00001,paint.a);
      }
    }
    if(coast<1580. && coast> -445.) {
      vec2 uv=vec2(ray.z-.5*ray.x,ray.y)*vec2(7.,5.)+uWorldEye.zy*.008;
      uv.y-=t*.25;
      float spray=storm(uv+noise4(uv*1.8).xy);
      float cloud=storm(uv*4.1+noise4(uv).br);
      float lift=max(0.,uWorldEye.y-19.);
      float curtain=exp(-abs(coast)*.011-lift*.026-max(0.,-uWorldEye.y)*.018);
      float farBank=exp(-abs(ray.y)*7.)*smoothstep(.1,.84,-ray.x)*smoothstep(0.,170.,coast);
      float white=curtain*(.76+1.07*spray)+farBank*west*.67;
      white*=smoothstep(6.,112.,d)*smoothstep(-440.,-172.,coast)*(1.-smoothstep(650.,1580.,coast));
      white=clamp(white*mix(.32,1.,smoothstep(.31,.61,cloud)),0.,1.);
      vec3 plume=vec3(.53,.66,.79)*(.064+.83*spray*cloud);
      paint.rgb=paint.rgb*paint.a*(1.-white)+plume*white;
      paint.a=white+paint.a*(1.-white);
      paint.rgb/=max(.00001,paint.a);
    }
    if(paint.a<=.001) discard;
    frag=paint;
  }`

// One depth-aware glaze over the resolved water, preserving the transparent
// coverage channel used by the engraving pass. No second full-size target.
export default function install(gpu:Resources):RenderExtension {
  const quad=new FullScreenQuad()
  const space={value:false},cameraWorld={value:new Matrix4()}
  const release=gpu.queue.reserve('geometry',60)
  const uWesternDepth={value:null as Texture|null}
  Object.assign(gpu.frame,{uWesternDepth})
  const objects={value:null as Texture|null}
  const material=new RawShaderMaterial({
    glslVersion:GLSL3,vertexShader:screenVertex,depthTest:false,depthWrite:false,
    transparent:true,blending:CustomBlending,blendSrc:SrcAlphaFactor,blendDst:OneMinusSrcAlphaFactor,
    blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor,
    uniforms:{...gpu.frame,objects,metres:gpu.frame.uSeen,cameraWorld,space},
    fragmentShader:'precision highp float; precision highp int;'+gpu.depth+fragment,
  })
  quad.material=material
  let off:(()=>void)|undefined
  return {passes:[{
    stage:'shadow',setSize(){},dispose(){},
    render({targets}){
      const game=window.dreamlands?.game
      if(game && !off) off=game.sim.world.events.on('tick',({seconds})=>{ if(seconds) turnBack(game.sim) })
      uWesternDepth.value=targets.distance
    },
  },{
    stage:'clouds',setSize(){},screens:()=>[material],
    render({frame,eye,targets,camera,renderer,uniforms,site}){
      if(!uniforms.uLayer.value && site.id!=='basalt-pillars' && site.id!=='outer-void') return
      space.value=frame==='void'
      const coast=eye[0]-brink(eye[2])
      const high=coast<4*eye[1] && camera.matrixWorld.elements[8]>-.79
      const active=space.value || frame==='surface' && eye[2]>-9200 && (coast<mistStart || high)
      if(!active) return
      objects.value=targets.id
      cameraWorld.value.copy(camera.matrixWorld)
      quad.render(renderer)
    },
    dispose(){
      off?.()
      material.dispose()
      quad.dispose()
      release()
    },
  }]}
}
