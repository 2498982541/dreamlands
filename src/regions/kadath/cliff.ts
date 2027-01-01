import { FrontSide } from 'three'
import { rockGLSL } from '../../render/look.ts'
import { materials } from '../../render/material-layout.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

// Black rock at every distance, not one picture drawn out over seven kilometres. The
// ribs were carved into the tone, the beds and splits come from the world itself.
export const cliff:MaterialFactory=()=>({
  vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){}',
  side:FrontSide,discard:'bool clipped(){return false;}',
  surface:`${realmGLSL}
    ${rockGLSL}
    vec3 surface() {
      settle();
      vec3 g=normalize(vNormal), N=g*mat3(viewMatrix), near=vView*mat3(viewMatrix), p=uHere+near, lean;
      px=dFdx(near); py=dFdy(near);
      float fold=fleck(vec2(p.x+.7*p.z,p.y*.6)*.0061), broad=fleck(vec2(p.x-p.z,p.y*1.4)*.021+7.);
      // The beds stand nearly upright and run up the ribs.
      vec3 q=vec3(p.x+.31*p.y,p.y*.55+.2*p.x+26.*fold,p.z-.24*p.y);
      Matter m=cragAt(${materials.strata.layer},${materials.granite.layer},q,N,.85*smoothstep(.42,.66,broad),lean);
      m.colour=mix(vec3(grey(m.colour)),m.colour,.35)*vec3(.62,.64,.70)*(.45+.75*vTone)*(.7+.6*fold);
      m.cavity*=mix(.35,1.,vTone);
      vec3 n=normalize(g+mat3(viewMatrix)*lean*1.35);
      // What little light there is runs along the arrises of the ribs.
      float edge=smoothstep(.05,.55,vCurvature)*(.45+.55*broad)*vTone;
      lampLight+=vec3(.40,.46,.62)*edge*.30;
      return aired(lightUp(m,n,g,normalize(vFlow),vec2(p.x-.6*p.z,p.y)));
    }`,
})
