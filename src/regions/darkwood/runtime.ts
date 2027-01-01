import { effect,live,watch } from '../_kit-middle/live.ts'
import { plain, type MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { trails } from './site.ts'

// The next stone of the way stands in black water, and rings run out from it although nothing fell.
const puddle:MaterialFactory=ctx=>({...plain(ctx),alpha:'cover',
  vertex:'out vec2 pool; void deform(inout vec3 p,inout vec3 n,inout vec3 t){ pool=p.xz; }',
  surface:realmGLSL+`
    uniform float uTime;
    in vec2 pool;
    float cover;
    vec3 surface() {
      float r=length(pool*vec2(.80,1.12)), edge=1.12+.34*(fleck(pool*.55+3.)-.5)+.16*(fleck(pool*1.9)-.5);
      cover=1.-smoothstep(edge-.13,edge,r);
      vec2 out_=pool/max(.05,length(pool));
      float run=r*21.-uTime*.11, tall=exp(-1.5*r)*smoothstep(.18,.40,r);
      vec3 d=normalize(vView*mat3(viewMatrix));
      vec3 n=normalize(vec3(out_*cos(run)*.34*tall+.05*(vec2(fleck(pool*1.3+uTime*.002),fleck(pool*1.3-uTime*.002+7.))-.5),1.).xzy);
      vec3 back=reflect(d,n);
      float mirror=.10+.90*pow(1.-max(0.,dot(-d,n)),3.);
      vec3 sky=mix(vec3(.20,.17,.30),vec3(.55,.58,.70),smoothstep(.15,.75,fleck(back.xz/max(.15,back.y)*.33+uTime*.0004)))*(.12+.50*uAmbient);
      vec3 c=mix(vec3(.010,.008,.018),sky,mirror);
      // The pale stone lights the crests that leave it.
      c+=vec3(.46,.44,.62)*smoothstep(.72,1.,sin(run))*tall*.42;
      return c;
    }`})

export const attach=live([],async rt=>{
  const wet=await effect(rt,'water',puddle)
  const stones=trails.flat()
  let dx=0,dz=-1
  const off=watch(rt,(x,_,z)=>{
    const v=window.dreamlands?.game?.sim.velocity
    if(v&&v.lengthSq()>.49) {
      const s=Math.hypot(v.x,v.z)
      if(s>.7) {dx=v.x/s;dz=v.z/s}
    }
    let d=64
    for(const [u,t] of stones) {
      const r=(u-x-dx*4.81)**2+(t-z-dz*4.81)**2
      if(r<d) {
        d=r
        wet.position.set(u,0,t)
      }
    }
    wet.visible=d<49
  })
  return ()=>{off();wet.removeFromParent()}
})
