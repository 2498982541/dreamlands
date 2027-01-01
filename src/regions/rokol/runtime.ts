import { glowing,live,shade } from '../_kit-west/live.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

export const attach=live([],async rt=>{
  const wick=await shade(rt,'wick',glowing)
  const cloth=await shade(rt,'canvas',ctx=>({...plain(ctx),
    vertex:`uniform float uTime;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        float fold=sin(1.47*p.y+.29*uTime+1.8*p.z)+.4*sin(4.*p.x-.19*uTime);
        p.x+=.097*fold*smoothstep(0.,1.,p.y)*(1.-smoothstep(3.2,3.9,p.y));
      }`,
    surface:realmGLSL+`
      uniform vec3 uDay;
      uniform float uTime;
      vec3 surface(){
        vec3 cloth=impasto(normalize(vNormal),normalize(vFlow),vChart,1.,vColour,1.);
        float flicker=.62+.074*sin(.31*uTime)+.058*cos(.57*uTime);
        return cloth+vColour*vec3(1.,.44,.12)*flicker*(1.-uDay.x);
      }`,
  }))
  return ()=>{wick();cloth()}
})
