import { live,shade } from '../_kit-west/live.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

import { gold, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'

// Lamps go down the twelve floors beside the stairs, to the pool that has another hour.
const lamps:Lamp[]=Array.from({length:12},(_,j)=>[-1,1].map((k):Lamp=>({at:[5.4*k,4*j+2.3,-(13+8*j)],foot:4*j,ink:gold,power:2.2,reach:8,size:1.2,late:(j+(k>0?1:0))%3===1?.6:0}))).flat()
for(const j of [2,5,8,11]) for(const k of [-1,1]) lamps.push({at:[k*(13+8*j),4*j+2.3,5.4],foot:4*j,ink:gold,power:2.2,reach:8,size:1.2})
const other:Ink=[.55,.95,1.7]
lamps.push({at:[0,2.6,0],as:'glow',ink:other,power:3,reach:17})

export const attach=live([
  {kind:'woman-with-jar',action:'stand',path:[[4,0,9.64]],yaw:-2.95},
  {kind:'merchant',action:'walk',path:[[2,48,109],[2,0,13]]},
],async rt=>{ const dark=night(rt,{lamps}), off=await shade(rt,'other-hour',ctx=>({...plain(ctx),
  vertex:'out vec2 pool; void deform(inout vec3 p,inout vec3 n,inout vec3 t){pool=p.xz;}',
  surface:realmGLSL+`
    in vec2 pool;
    uniform float uTime;
    vec3 surface(){
      float hour=uTime*.000072722+.7;
      vec2 p=pool/9.;
      vec2 q=vec2(pool.x+sin(pool.y),pool.y*10.+.06*uTime);
      float ripples=(fleck(q)-.5);
      p+=.06*vec2(ripples,.65*ripples);
      float dusk=.5+.5*cos(hour);
      vec3 sky=mix(vec3(.025,.035,.134),vec3(.09,.37,.61),dusk);
      sky+=mix(vec3(.64,.18,.084),vec3(.8,.57,.23),dusk)*smoothstep(-.64,.78,p.y);
      float cloud=abs(fleck(p*vec2(1.8,7.)+.003*uTime)+.28*fleck(q*.22)-.61);
      sky+=.43*cloud;
      float disc=length(p-vec2(.41*sin(hour),-.29+.34*cos(hour)));
      sky+=vec3(1.5,1.34,1.)*(1.-smoothstep(.12,.14,disc)+.53*exp(-6.*disc));
      sky+=pow(fleck(87.*p),22.)*4.*(1.-dusk);
      return sky*(1.+.25*ripples)*(.68-.43*smoothstep(.69,1.,length(p)));
    }`,
}))
  return ()=>{dark();off()} })
