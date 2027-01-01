import { effect,light,live,watch } from '../_kit-middle/live.ts'
import { DoubleSide } from 'three'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { smooth } from '../_kit-middle/plan.ts'
import { murmur } from '../../audio/scene.ts'

export const attach=live([
  {kind:'sailor',action:'stand',path:[[-4.96,0,1]],yaw:-1.41},
  {kind:'woman-with-jar',action:'carry',path:[[9,0,-3],[10,0,7],[-8,0,9],[8,0,6]]},
  {kind:'gull',action:'glide',path:[[18,11,4],[2,7,21],[-33,10,6],[-14,13,-9]],count:4},
],async rt=>{
  const moon={value:0}
  const surf=await Promise.all([0,1,2].map(i=>effect(rt,'roller-'+i,ctx=>{
    ctx.uniforms.moon=moon
    return {...plain(ctx),side:DoubleSide,
      vertex:`uniform float uTime; out vec2 sand; void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        p.y+=.05*sin(p.x*.43+uTime*.07); sand=p.xz; }`,
      surface:realmGLSL+`
        uniform float moon,uTime;
        in vec2 sand;
        float veil;
        vec3 surface(){
          vec2 k=pow(vColour.rg,vec2(.4545)); float breaks=k.x, lip=k.y;
          vec2 q=sand*vec2(.9,1.)+vec2(.3*uTime*.02,0.);
          float a=fleck(q*.31+5.), b=fleck(mat2(.8,.6,-.6,.8)*q*1.1+2.*a), c=fleck(mat2(.6,-.8,.8,.6)*q*3.7+3.*b);
          float lace=.34*a+.38*b+.28*c;
          // White at the lip, a torn net of foam behind it, clear water further out.
          float foam=smoothstep(.54,.92,lace+.26*smoothstep(.55,.95,lip)-.62*(1.-breaks));
          // A few long threads trail behind the crest.
          foam=max(foam,.42*smoothstep(.56,.90,fleck(vec2(q.x*.21+3.*a,q.y*2.6)+9.)+.2*(b-.5)-.4*(1.-breaks)));
          foam*=smoothstep(.12,.55,lip)*(1.-smoothstep(.93,1.,lip+.22*(c-.5)));
          vec3 light=uAmbient*.62+uDirect*.62*sunlit(vView,normalize(vNormal));
          vec3 water=vec3(.05,.40,.40)*light, white=vec3(.90,.95,.94)*light;
          vec3 night=mix(vec3(.02,.03,.055),${i?'vec3(.05,.07,.13)':'vec3(.21,.99,1.55)'},foam);
          veil=clamp(max(.78*foam,.16*breaks*smoothstep(0.,.35,lip)*(1.-smoothstep(.75,1.,lip))),0.,1.);
          return aired(mix(mix(water,white,foam),night,moon));
        }`,
      alpha:'veil'}
  })))
  const under=await effect(rt,'deep',light(.47))
  let t=0
  const off=watch(rt,(x,_,z,h,dt)=>{
    t+=dt
    moon.value=smooth((Math.abs(12-h)-5.4)/1.1)
    for(const [i,s] of surf.entries()) {
      const phase=(t*.113+i*.33)%1
      s.position.z=6-11*phase
      s.scale.y=.11+1.02*Math.sin(Math.PI*phase)
      s.position.y=-.27*(1-s.scale.y)
    }
    under.visible=moon.value>.5&&Math.abs(x)<88&&z<48
    under.position.set(x+2.47*Math.sin(.68*t),-1.5-2.74*smooth((.51-surf[0].scale.y)/.38),34+surf[0].position.z+1.29*Math.sin(.15*x)-.26)
  })
  const stop=await murmur(rt,'sea-air',(_,z)=>smooth((z+12)/42)*(.26+.16*Math.sin(t*.71)))
  return ()=>{off();stop();for(const g of [...surf,under]) g.removeFromParent()}
})
