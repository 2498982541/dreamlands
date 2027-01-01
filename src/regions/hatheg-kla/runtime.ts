import { DoubleSide, FrontSide, MathUtils } from 'three'
import type { Attach } from '../../core/site.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { backdrop, reach } from './display.ts'

const mist=(sea:boolean):MaterialFactory=>ctx=>({
  ...plain(ctx),side:sea?FrontSide:DoubleSide,alpha:'density',
  vertex:`out vec3 local;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){local=p;}`,
  discard:`
    in vec3 local;
    uniform float uTime;
    uniform highp sampler2D uNoise;
    float density,grain;
    bool clipped(){
      vec2 q=${sea?'local.xz*3.8':'vUv*vec2(9.,2.7)'};
      q.x+=mod(uTime*.002,128.);
      vec4 wind=texture(uNoise,q/128.);
      vec4 fold=texture(uNoise,(q*3.+wind.rg*.91)/128.);
      vec4 wisp=texture(uNoise,(q*vec2(7.,21.)+fold.ba*2.8)/128.);
      float n=.42*wind.r+.31*fold.b+.17*wisp.a+.1*wisp.g;
      ${sea?`
        float r=length(local.xz);
        density=smoothstep(.64,1.,r+.18*wind.a)*(1.-smoothstep(28.,54.,r));
        density*=smoothstep(.16,.47,n);
      `:`
        float f=sin(vUv.x*3.14159)*sin(vUv.y*3.14159);
        density=smoothstep(.19,.88,n+.64*f-.3)*smoothstep(.0,.51,f)*.86;
      `}
      grain=n;
      density*=smoothstep(3.,13.,length(vView));
      return density<.035;
    }`,
  surface:`
    uniform vec3 uDay,uAmbient,uDirect;
    vec3 surface(){
      vec3 paint=mix(vec3(.16,.29,.56),vec3(1.,.94,.87),smoothstep(.23,.72,grain));
      return paint*(vec3(.19,.26,.42)+.61*uAmbient+.55*uDirect+vec3(.11)*uDay.y);
    }`,
})

export const attach:Attach=async rt=>{
  const {root,events}=rt
  const veil={value:0},arrived={value:0}
  const [ground,ring,sea,surf,flutes,ship,dance]=await Promise.all([
    backdrop(rt,1300,0x706882),rt.use('aureole',mist(false)),rt.use('cloud-sea',mist(true)),
    rt.use('pale-vapours',mist(false)),
    rt.use('flutes',ctx=>({...plain(ctx),
      vertex:`out vec3 rock;
        void deform(inout vec3 p,inout vec3 n,inout vec3 t){rock=p*16.;}`,
      // From above, the solid core below the engraving hides the far buttresses.
      discard:`in vec3 rock;
        uniform vec3 uWorldEye;
        bool clipped(){
          vec3 eye=uWorldEye-vec3(${rt.site.origin.join(',')});
          if(eye.y<939.) return false;
          vec2 at=mix(eye.xz,rock.xz,(eye.y-936.)/(eye.y-rock.y));
          return dot(at,at)<22.*22.;
        }`,
      surface:realmGLSL+rockGLSL+`
        vec3 surface(){
          settle();
          vec3 g=normalize(vNormal), N=g*mat3(viewMatrix), lean;
          px=dFdx(rock); py=dFdy(rock);
          float fold=fleck(rock.xz*.021+rock.y*.013);
          vec3 bed=vec3(rock.x,rock.y+.17*rock.x-.11*rock.z+9.*fold,rock.z);
          Matter m=cragAt(${materials.strata.layer},${materials.granite.layer},bed,N,.9*smoothstep(.40,.62,fold),lean);
          m.colour=dyed(m.colour,meanOf(${materials.strata.layer}),mix(vec3(.30,.23,.17),vec3(.24,.24,.27),fold),.55);
          // Snow keeps to the shelves between the flutes.
          float lies=smoothstep(.10,.30,N.y-.20+.30*smoothstep(480.,800.,rock.y)-.45*m.height+.30*(fold-.5)+.25*(1.-m.cavity))*smoothstep(330.,470.,rock.y);
          if(lies>0.) {
            vec3 soft;
            Matter white=laid(${materials.snow.layer},1,rock,N,3.,soft);
            m=two(m,white,lies,lean,soft*.7);
          }
          vec3 n=normalize(g+mat3(viewMatrix)*lean*1.3);
          return aired(lightUp(m,n,g,normalize(vFlow),vec2(rock.x-.6*rock.z,rock.y)));
        }`})),
    rt.use('cloud-ship',ctx=>{
      ctx.uniforms.arrived=arrived
      return {...plain(ctx),side:DoubleSide,alpha:'arrived*.78',surface:realmGLSL+`
        uniform float arrived;
        vec3 surface(){
          vec3 n=normalize(vNormal);
          float satin=abs(dot(n,mat3(viewMatrix)*normalize(vec3(-.61,.4,.54))));
          float brush=fleck(vChart*vec2(.6,1.3))+.25*fleck(vChart*vec2(2.,7.));
          float rim=pow(1.-abs(dot(n,normalize(vView))),3.);
          return vColour*(vec3(.29,.42,.79)*(.49+brush*.81)+vec3(1.,.94,.74)*(.49*satin+.74*rim));
        }`}
    }),
    rt.use('revel',ctx=>{
      ctx.uniforms.veil=veil
      return {...plain(ctx),side:DoubleSide,alpha:'dim',
        vertex:`out vec3 figure;
          uniform float uTime;
          void deform(inout vec3 p,inout vec3 n,inout vec3 t){
            float dance=.014*uTime+.29*p.z;
            p.x+=.112*p.y*sin(dance+.31*p.y);
            p.y+=.47*cos(dance+.32*p.x);
            figure=p;
          }`,
        surface:realmGLSL+`
        uniform float veil,uTime;
        in vec3 figure;
        float dim;
        vec3 surface(){
          vec2 p=vec2(figure.x+figure.z,figure.y);
          float wisp=fleck(p*.67+uTime*.0011)+.42*fleck(p*2.41);
          dim=veil*(.07+.19*wisp)*smoothstep(-2.,5.,figure.y);
          return vec3(.053,.097,.191)*(.5+.81*wisp);
        }`}
    }),
  ])
  flutes.scale.setScalar(16)
  root.add(flutes)
  ring.scale.setScalar(8)
  sea.scale.setScalar(32)
  surf.scale.setScalar(4)
  dance.scale.setScalar(3)
  for(const g of [sea,surf,dance]) g.position.y=940
  for(const [i,g] of [sea,dance,ring,surf,ship].entries()){
    g.renderOrder=i+1
    root.add(g)
  }
  reach(rt,{scree:30,shale:67,erratics:270,chimneys:675,seracs:730})
  const params=new URLSearchParams(location.search)
  const tableau=params.get('shot')==='hatheg-kla' && Number(params.get('view'))===1
  let time=0,still=tableau?8:0
  const off=events.on('tick',({clock,seconds})=>{
    if(tableau) clock.hours=336
    const sim=window.dreamlands?.game?.sim
    const altitude=sim?sim.position.y:-root.parent!.position.y
    const onPeak=altitude>930 && sim && Math.hypot(sim.position.x-rt.site.origin[0],sim.position.z-rt.site.origin[2])<47
    sea.visible=altitude>931
    surf.visible=altitude>850
    const standing=onPeak && sim.mode==='walk' && sim.world.contact.grounded && sim.speed<.04
    still=standing||tableau ? still+seconds : 0
    time+=seconds
    const dark=Math.min(clock.hour,24-clock.hour)
    const bright=1-MathUtils.smoothstep(Math.abs(clock.phase-.5),.062,.18)
    const night=1-MathUtils.smoothstep(dark,3.7,5.75)
    arrived.value=bright*night
    ship.visible=arrived.value>0 && altitude>690
    ship.rotation.set(.02*Math.sin(time*.42),.64,.032*Math.cos(time*.32))
    ship.position.set(-33-28*(1-night),941.4+.6*Math.sin(time*.47),-31-98*(1-night))
    veil.value=night*MathUtils.smoothstep(still,1.6,5.4)
    dance.visible=veil.value>0
    dance.rotation.y=time*.023
    ring.rotation.y=time*.005
    surf.rotation.y=-time*.013
  })
  return ()=>{off();ground();root.remove(ring,sea,surf,flutes,ship,dance)}
}
