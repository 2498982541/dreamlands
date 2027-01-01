import { cliffs } from '../_kit-rock/cliff.ts'
import { live,shade } from '../_kit-west/live.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { plain } from '../../render/material.ts'

export const attach=live([],async rt=>{
  const rock=await cliffs(rt,'summits',8,'p.x+=sign(p.x)*max(0.,rock.y-68.)*.016*(1.-uDay.x);')
  const light=await shade(rt,'noon',ctx=>({...plain(ctx),
    vertex:'out float across; void deform(inout vec3 p,inout vec3 n,inout vec3 t){across=p.x;}',
    surface:realmGLSL+`
      in float across;
      uniform float uTime;
      vec3 surface(){
        float noon=1.-smoothstep(.47,.50,abs(mod(uTime/3600.,24.)-12.));
        float shaft=noon*(1.-smoothstep(5.,8.5,abs(across-uSun.x*69.)));
        return impasto(normalize(vNormal),normalize(vFlow),vChart,1.,vColour,1.)*(.26+(.84+.44*fleck(vChart*.54))*shaft);
      }`}))
  return ()=>{rock();light()}
})
