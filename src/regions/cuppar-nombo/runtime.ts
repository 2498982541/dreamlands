import { live,shade } from '../_kit-west/live.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { plain } from '../../render/material.ts'
export const attach=live([],rt=>shade(rt,'brine',ctx=>({...plain(ctx),
  surface:realmGLSL+`uniform vec3 uDay;
    uniform float uTime;
    vec3 surface(){
      vec2 p=(vView*mat3(viewMatrix)+uCameraMod).xz;
      float weeds=fleck(.19*p)+.45*fleck(p*.06);
      vec2 q=p*vec2(.57,2.1)+vec2(.006*uTime,0.);
      float wave=fleck(q+fleck(.27*p));
      float r=sin(.2*uTime+4.7*q.y+5.*wave)*bandwidth(q);
      vec3 mud=mix(vec3(.058,.124,.12),vec3(.18,.42,.38),smoothstep(.35,.89,weeds));
      mud+=.058*r+.24*smoothstep(.76,.92,wave);

      float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vView))),3.);
      return mix(mud*(.1+uDay.x),uHorizon,.13+rim*(.23+.38*wave));
    }`,
})))
